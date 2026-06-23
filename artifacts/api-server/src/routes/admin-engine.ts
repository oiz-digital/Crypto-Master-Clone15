/**
 * Admin: Engine Control Center
 * Emergency stop, resume-all, GTD flush, real-time stats, engine config.
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { exchangeSettingsTable, auditLogsTable, ordersTable } from "@workspace/db/schema";
import { eq, inArray } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";
import { marketRegistry } from "../engine/market-registry";
import { orderBookRegistry } from "../engine/order-book";
import { riskEngine } from "../engine/risk-engine";
import { matchingEngine } from "../engine/matching-engine";
import { marketEngine } from "../engine/market-engine";
import { eventBus } from "../engine/event-bus";
import { gtdExpiryScheduler } from "../engine/gtd-expiry-scheduler";
import { settingsCache } from "../lib/settings-cache";
import { wsGateway } from "../ws/ws-gateway";
import { logger } from "../lib/logger";

const router = Router();
router.use(requireAdmin as any);

async function logAudit(params: {
  userId?: string; action: string; entity: string; entityId?: string;
  before?: object; after?: object; meta?: object; ip?: string; ua?: string; severity?: string;
}) {
  try {
    await db.insert(auditLogsTable).values({
      userId: params.userId,
      action: params.action, entity: params.entity,
      entityId: params.entityId as any,
      before: params.before as any, after: params.after as any,
      meta: params.meta ? JSON.stringify(params.meta) : undefined,
      ipAddress: params.ip, userAgent: params.ua?.slice(0, 512),
      severity: params.severity ?? "info",
    });
  } catch { /* non-critical */ }
}

// ─── Engine Stats ─────────────────────────────────────────────────────────────

router.get("/stats", async (_req: AuthRequest, res: Response): Promise<void> => {
  const engineStats = matchingEngine.getStats();
  const wsStats = wsGateway.getStats();
  const bookStats = orderBookRegistry.allStats();
  const markets = marketRegistry.all();

  res.json({
    engine: {
      ...engineStats,
      activeMarkets: markets.length,
      openOrdersInBook: Object.values(bookStats).reduce((s, b) => s + (b.openOrders ?? 0), 0),
      wsConnections: wsStats.wsConnections,
    },
    markets: markets.map(m => ({
      symbol: m.symbol,
      status: m.status,
      isActive: m.isActive,
      isHalted: riskEngine.isHalted(m.symbol),
      ...bookStats[m.symbol],
    })),
    orderBook: bookStats,
    ws: wsStats,
  });
});

// ─── Emergency Stop ───────────────────────────────────────────────────────────

router.post("/emergency-stop", async (req: AuthRequest, res: Response): Promise<void> => {
  const { reason = "Emergency stop activated by admin" } = req.body;
  const markets = marketRegistry.all();

  for (const market of markets) {
    marketRegistry.setStatus(market.symbol, "halted");
    eventBus.emit("market:halted", { symbol: market.symbol, reason });
  }

  wsGateway.broadcastAdmin({
    type: "engine_event",
    data: {
      event: "emergency_stop",
      reason,
      affectedMarkets: markets.map(m => m.symbol),
      ts: Date.now(),
    },
  });

  await logAudit({
    userId: req.userId, action: "emergency_stop", entity: "engine",
    meta: { reason, affectedMarkets: markets.length }, ip: req.ip ?? undefined, severity: "critical",
  });

  logger.warn({ userId: req.userId, reason }, "EMERGENCY STOP activated");
  res.json({ message: "Emergency stop activated", affectedMarkets: markets.map(m => m.symbol) });
});

// ─── Resume All ───────────────────────────────────────────────────────────────

router.post("/resume-all", async (req: AuthRequest, res: Response): Promise<void> => {
  const markets = marketRegistry.all();
  const resumed: string[] = [];

  for (const market of markets) {
    if (market.status === "halted") {
      marketRegistry.setStatus(market.symbol, "trading");
      riskEngine.resumeMarket(market.symbol);
      eventBus.emit("market:resumed", { symbol: market.symbol });
      resumed.push(market.symbol);
    }
  }

  wsGateway.broadcastAdmin({
    type: "engine_event",
    data: { event: "resume_all", resumedMarkets: resumed, ts: Date.now() },
  });

  await logAudit({
    userId: req.userId, action: "resume_all_markets", entity: "engine",
    meta: { resumed }, ip: req.ip ?? undefined,
  });

  res.json({ message: "Markets resumed", resumed });
});

// ─── Halt / Resume Individual Market ─────────────────────────────────────────

router.post("/halt/:symbol", async (req: AuthRequest, res: Response): Promise<void> => {
  const symbol = req.params.symbol.toUpperCase();
  const { reason = "Admin halt" } = req.body;
  const market = marketRegistry.get(symbol);
  if (!market) { res.status(404).json({ error: `Market ${symbol} not found` }); return; }
  marketRegistry.setStatus(symbol, "halted");
  eventBus.emit("market:halted", { symbol, reason });
  wsGateway.broadcastAdmin({ type: "engine_event", data: { event: "market_halted", symbol, reason, ts: Date.now() } });
  await logAudit({ userId: req.userId, action: "market_halted", entity: "market", meta: { symbol, reason }, ip: req.ip ?? undefined, severity: "warning" });
  res.json({ symbol, status: "halted", reason });
});

router.post("/resume/:symbol", async (req: AuthRequest, res: Response): Promise<void> => {
  const symbol = req.params.symbol.toUpperCase();
  const market = marketRegistry.get(symbol);
  if (!market) { res.status(404).json({ error: `Market ${symbol} not found` }); return; }
  marketRegistry.setStatus(symbol, "trading");
  riskEngine.resumeMarket(symbol);
  eventBus.emit("market:resumed", { symbol });
  wsGateway.broadcastAdmin({ type: "engine_event", data: { event: "market_resumed", symbol, ts: Date.now() } });
  await logAudit({ userId: req.userId, action: "market_resumed", entity: "market", meta: { symbol }, ip: req.ip ?? undefined });
  res.json({ symbol, status: "trading" });
});

// ─── GTD Flush ────────────────────────────────────────────────────────────────

router.post("/gtd-flush", async (req: AuthRequest, res: Response): Promise<void> => {
  const count = await gtdExpiryScheduler.expireGtdOrders();
  await logAudit({ userId: req.userId, action: "gtd_flush", entity: "engine", meta: { expired: count }, ip: req.ip ?? undefined });
  res.json({ message: `GTD flush complete`, expired: count });
});

// ─── Cancel All Open Orders for Symbol ───────────────────────────────────────

router.post("/cancel-all/:symbol", async (req: AuthRequest, res: Response): Promise<void> => {
  const symbol = req.params.symbol.toUpperCase();
  const { reason = "Admin: cancel all orders" } = req.body;

  const openOrders = await db.select({ id: ordersTable.id, userId: ordersTable.userId })
    .from(ordersTable)
    .where(eq(ordersTable.symbol, symbol));

  const openIds = openOrders.filter(o => true).map(o => o.id);

  if (openIds.length > 0) {
    await db.update(ordersTable)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(inArray(ordersTable.id, openIds));

    const book = orderBookRegistry.get(symbol);
    if (book) book.clear();

    for (const o of openOrders) {
      eventBus.emit("order:cancelled", { orderId: o.id, userId: o.userId, symbol, reason });
    }
  }

  await logAudit({
    userId: req.userId, action: "cancel_all_orders", entity: "market",
    meta: { symbol, reason, count: openIds.length }, ip: req.ip ?? undefined, severity: "warning",
  });

  res.json({ message: `Cancelled ${openIds.length} orders for ${symbol}`, count: openIds.length });
});

// ─── Engine Config ────────────────────────────────────────────────────────────

router.get("/config", async (_req: AuthRequest, res: Response): Promise<void> => {
  const s = await settingsCache.get();
  res.json({
    matchingConfig: s.matchingConfig,
    wsConfig: s.wsConfig,
    apiConfig: s.apiConfig,
    riskConfig: s.riskConfig,
    rateLimitConfig: s.rateLimitConfig,
    sessionConfig: s.sessionConfig,
  });
});

router.patch("/config", async (req: AuthRequest, res: Response): Promise<void> => {
  const [existing] = await db.select().from(exchangeSettingsTable).limit(1);
  if (!existing) { res.status(500).json({ error: "Settings not initialized" }); return; }

  const { section, values } = req.body;
  const allowedSections = ["matchingConfig", "wsConfig", "apiConfig", "riskConfig", "rateLimitConfig", "sessionConfig"];
  if (!section || !allowedSections.includes(section)) {
    res.status(400).json({ error: `section must be one of: ${allowedSections.join(", ")}` });
    return;
  }

  const current = (existing as any)[section] ?? {};
  const updated = { ...current, ...values };

  await db.update(exchangeSettingsTable)
    .set({ [section]: updated, updatedAt: new Date() })
    .where(eq(exchangeSettingsTable.id, existing.id));

  settingsCache.invalidate();

  wsGateway.broadcastAdmin({
    type: "engine_event",
    data: { event: "config_updated", section, ts: Date.now() },
  });

  await logAudit({
    userId: req.userId, action: "engine_config_updated", entity: "exchange_settings",
    before: { [section]: current }, after: { [section]: updated }, ip: req.ip ?? undefined,
  });

  res.json({ message: "Config updated", section, config: updated });
});

// ─── Reload Market Registry ───────────────────────────────────────────────────

router.post("/reload-markets", async (req: AuthRequest, res: Response): Promise<void> => {
  await marketRegistry.load();
  const markets = marketRegistry.all();
  for (const m of markets) orderBookRegistry.getOrCreate(m.symbol);
  await logAudit({ userId: req.userId, action: "market_registry_reloaded", entity: "engine", meta: { count: markets.length }, ip: req.ip ?? undefined });
  res.json({ message: "Market registry reloaded", markets: markets.length });
});

// ─── Circuit Breaker Thresholds ───────────────────────────────────────────────

router.get("/circuit-breaker", async (_req: AuthRequest, res: Response): Promise<void> => {
  const s = await settingsCache.get();
  const mc = s.matchingConfig as any ?? {};
  res.json({
    circuitBreakerPercent: mc.circuitBreakerPercent ?? 25,
    priceProtectionPercent: mc.priceProtectionPercent ?? 10,
    markets: marketRegistry.all().map(m => ({
      symbol: m.symbol, isHalted: riskEngine.isHalted(m.symbol),
      status: m.status, maxPriceChangePercent: m.maxPriceChangePercent,
    })),
  });
});

export default router;
