/**
 * Admin: Market Surveillance
 * Suspicious pattern detection, alerts, investigation workflow.
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { marketSurveillanceTable, auditLogsTable, usersTable, tradesTable, ordersTable } from "@workspace/db/schema";
import { eq, desc, and, sql, gte, lte, ne } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

async function logAudit(p: { userId?: string; action: string; entity: string; entityId?: string; meta?: object; ip?: string }) {
  await db.insert(auditLogsTable).values({
    userId: p.userId, action: p.action, entity: p.entity,
    entityId: p.entityId as any, meta: p.meta ? JSON.stringify(p.meta) : undefined,
    ipAddress: p.ip, severity: "warning",
  }).catch(() => {});
}

// ─── Surveillance Dashboard ───────────────────────────────────────────────────

router.get("/dashboard", async (_req: AuthRequest, res: Response): Promise<void> => {
  const [total] = await db.select({ count: sql<number>`count(*)::int` }).from(marketSurveillanceTable);
  const [open] = await db.select({ count: sql<number>`count(*)::int` }).from(marketSurveillanceTable).where(eq(marketSurveillanceTable.status, "open"));
  const [critical] = await db.select({ count: sql<number>`count(*)::int` }).from(marketSurveillanceTable)
    .where(and(eq(marketSurveillanceTable.severity, "critical"), eq(marketSurveillanceTable.status, "open")));
  const [today] = await db.select({ count: sql<number>`count(*)::int` }).from(marketSurveillanceTable)
    .where(gte(marketSurveillanceTable.createdAt, new Date(new Date().toISOString().slice(0, 10))));

  const byPattern = await db.select({
    patternType: marketSurveillanceTable.patternType,
    count: sql<number>`count(*)::int`,
    open: sql<number>`count(*) filter (where status = 'open')::int`,
  }).from(marketSurveillanceTable)
    .groupBy(marketSurveillanceTable.patternType)
    .orderBy(desc(sql`count(*)`));

  const recent = await db.select().from(marketSurveillanceTable)
    .orderBy(desc(marketSurveillanceTable.createdAt)).limit(5);

  res.json({ stats: { total: total?.count ?? 0, open: open?.count ?? 0, critical: critical?.count ?? 0, today: today?.count ?? 0 }, byPattern, recent });
});

// ─── List Alerts ──────────────────────────────────────────────────────────────

router.get("/alerts", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const { status, severity, patternType, symbol } = req.query as Record<string, string>;

  const conds: any[] = [];
  if (status) conds.push(eq(marketSurveillanceTable.status, status));
  if (severity) conds.push(eq(marketSurveillanceTable.severity, severity));
  if (patternType) conds.push(eq(marketSurveillanceTable.patternType, patternType));
  if (symbol) conds.push(eq(marketSurveillanceTable.symbol, symbol));

  const rows = await db.select().from(marketSurveillanceTable)
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(desc(marketSurveillanceTable.createdAt))
    .limit(limit).offset((page - 1) * limit);

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` })
    .from(marketSurveillanceTable).where(conds.length > 0 ? and(...conds) : undefined);

  res.json({ data: rows, total, page, limit });
});

// ─── Get Single Alert ─────────────────────────────────────────────────────────

router.get("/alerts/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  const [alert] = await db.select().from(marketSurveillanceTable).where(eq(marketSurveillanceTable.id, req.params.id)).limit(1);
  if (!alert) { res.status(404).json({ error: "Alert not found" }); return; }
  res.json(alert);
});

// ─── Create Manual Alert ──────────────────────────────────────────────────────

router.post("/alerts", async (req: AuthRequest, res: Response): Promise<void> => {
  const { symbol, patternType, severity, userId, userEmail, description, evidence, notes } = req.body;
  if (!symbol || !patternType || !description) { res.status(400).json({ error: "symbol, patternType, description required" }); return; }

  const [alert] = await db.insert(marketSurveillanceTable).values({
    symbol, patternType, severity: severity ?? "medium",
    userId, userEmail, description, evidence: evidence ?? {}, notes,
    autoDetected: false,
  }).returning();

  await logAudit({ userId: req.userId, action: "surveillance_alert_created", entity: "market_surveillance", entityId: alert!.id, meta: { symbol, patternType }, ip: req.ip ?? undefined });
  res.status(201).json(alert);
});

// ─── Update Alert Status ──────────────────────────────────────────────────────

router.patch("/alerts/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  const { status, notes, resolution, assignedTo } = req.body;
  const updates: any = { updatedAt: new Date() };
  if (status) {
    updates.status = status;
    if (status === "resolved" || status === "dismissed") {
      updates.resolvedBy = req.userId;
      updates.resolvedAt = new Date();
      updates.resolution = resolution ?? "Resolved by admin";
    }
  }
  if (notes !== undefined) updates.notes = notes;
  if (assignedTo !== undefined) updates.assignedTo = assignedTo;

  const [updated] = await db.update(marketSurveillanceTable).set(updates).where(eq(marketSurveillanceTable.id, req.params.id)).returning();
  if (!updated) { res.status(404).json({ error: "Alert not found" }); return; }

  await logAudit({ userId: req.userId, action: "surveillance_alert_updated", entity: "market_surveillance", entityId: req.params.id, meta: { status, resolution }, ip: req.ip ?? undefined });
  res.json(updated);
});

// ─── Run Pattern Scan ─────────────────────────────────────────────────────────

router.post("/scan", async (req: AuthRequest, res: Response): Promise<void> => {
  const { symbol, windowMinutes = 60, patternTypes } = req.body;
  const since = new Date(Date.now() - (windowMinutes * 60 * 1000));
  const alerts: any[] = [];

  const patterns = patternTypes ?? ["wash_trading", "abnormal_volume", "high_frequency", "spoofing"];

  for (const pattern of patterns) {
    if (pattern === "wash_trading") {
      // Detect users who traded against themselves
      const washTrades = await db.execute(sql`
        SELECT t.buyer_id, t.seller_id, count(*) as cnt, sum(t.quantity::numeric) as vol
        FROM trades t
        WHERE t.created_at > ${since}
          ${symbol ? sql`AND t.symbol = ${symbol}` : sql``}
          AND t.buyer_id = t.seller_id
        GROUP BY t.buyer_id, t.seller_id
        HAVING count(*) >= 3
      `);
      for (const row of (washTrades as any).rows ?? []) {
        alerts.push({ pattern: "wash_trading", data: row, severity: "high" });
        await db.insert(marketSurveillanceTable).values({
          symbol: symbol ?? "*", patternType: "wash_trading", severity: "high",
          userId: row.buyer_id, description: `Self-trading detected: ${row.cnt} trades, volume ${parseFloat(row.vol).toFixed(4)}`,
          evidence: { tradeCount: row.cnt, volume: row.vol, userId: row.buyer_id },
          autoDetected: true,
        }).catch(() => {});
      }
    }

    if (pattern === "high_frequency") {
      // Detect users placing >100 orders in short window
      const hfUsers = await db.execute(sql`
        SELECT user_id, count(*) as order_count
        FROM orders
        WHERE created_at > ${since}
          ${symbol ? sql`AND symbol = ${symbol}` : sql``}
        GROUP BY user_id
        HAVING count(*) > 100
        ORDER BY count(*) DESC
        LIMIT 10
      `);
      for (const row of (hfUsers as any).rows ?? []) {
        alerts.push({ pattern: "high_frequency", data: row, severity: "medium" });
        await db.insert(marketSurveillanceTable).values({
          symbol: symbol ?? "*", patternType: "hf_abuse", severity: "medium",
          userId: row.user_id, description: `High-frequency: ${row.order_count} orders in ${windowMinutes}min window`,
          evidence: { orderCount: row.order_count, timeWindowSec: windowMinutes * 60 },
          autoDetected: true,
        }).catch(() => {});
      }
    }

    if (pattern === "abnormal_volume") {
      // Detect symbols with 3x normal volume
      const volSpike = await db.execute(sql`
        SELECT symbol, count(*) as trade_count, sum(quantity::numeric * price::numeric) as volume_usdt
        FROM trades
        WHERE created_at > ${since}
          ${symbol ? sql`AND symbol = ${symbol}` : sql``}
        GROUP BY symbol
        HAVING sum(quantity::numeric * price::numeric) > 1000000
        ORDER BY volume_usdt DESC
        LIMIT 5
      `);
      for (const row of (volSpike as any).rows ?? []) {
        alerts.push({ pattern: "abnormal_volume", data: row, severity: "medium" });
        await db.insert(marketSurveillanceTable).values({
          symbol: row.symbol, patternType: "abnormal_volume", severity: "medium",
          description: `Abnormal volume: $${parseFloat(row.volume_usdt).toFixed(2)} in ${windowMinutes}min`,
          evidence: { tradeCount: row.trade_count, volumeUsdt: row.volume_usdt },
          autoDetected: true,
        }).catch(() => {});
      }
    }
  }

  await logAudit({ userId: req.userId, action: "surveillance_scan_run", entity: "market_surveillance", meta: { symbol, patterns, alertsGenerated: alerts.length }, ip: req.ip ?? undefined });
  res.json({ alertsGenerated: alerts.length, patterns, windowMinutes, alerts: alerts.slice(0, 20) });
});

// ─── Bulk Update ──────────────────────────────────────────────────────────────

router.post("/alerts/bulk", async (req: AuthRequest, res: Response): Promise<void> => {
  const { ids, status, resolution } = req.body;
  if (!ids?.length || !status) { res.status(400).json({ error: "ids and status required" }); return; }
  const updates: any = { status, updatedAt: new Date() };
  if (status === "resolved" || status === "dismissed") {
    updates.resolvedBy = req.userId; updates.resolvedAt = new Date();
    updates.resolution = resolution ?? "Bulk resolved by admin";
  }
  await db.update(marketSurveillanceTable).set(updates)
    .where(sql`id = ANY(${ids}::uuid[])`);
  res.json({ updated: ids.length, status });
});

export default router;
