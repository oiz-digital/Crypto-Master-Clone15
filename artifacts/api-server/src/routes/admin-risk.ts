/**
 * Admin: Risk Engine Configuration & Risk Dashboard
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  exchangeSettingsTable, riskLogsTable, usersTable, auditLogsTable, userFeeOverridesTable,
} from "@workspace/db/schema";
import { eq, desc, and, sql, gte, lte, count } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";
import { settingsCache } from "../lib/settings-cache";
import { riskEngine } from "../engine/risk-engine";

const router = Router();
router.use(requireAdmin as any);

async function logAudit(p: { userId?: string; action: string; entity: string; before?: object; after?: object; ip?: string }) {
  await db.insert(auditLogsTable).values({
    userId: p.userId, action: p.action, entity: p.entity,
    before: p.before as any, after: p.after as any,
    ipAddress: p.ip, severity: "warning",
  }).catch(() => {});
}

// ─── Risk Dashboard ───────────────────────────────────────────────────────────

router.get("/dashboard", async (_req: AuthRequest, res: Response): Promise<void> => {
  const s = await settingsCache.get();
  const [failedChecks] = await db.select({ count: sql<number>`count(*)::int` })
    .from(riskLogsTable).where(eq(riskLogsTable.result, "failed"));
  const [todayFailed] = await db.select({ count: sql<number>`count(*)::int` })
    .from(riskLogsTable)
    .where(and(eq(riskLogsTable.result, "failed"), gte(riskLogsTable.createdAt, new Date(new Date().toISOString().slice(0, 10)))));

  const byCheckType = await db.select({
    checkType: riskLogsTable.checkType,
    failed: sql<number>`count(*) filter (where result = 'failed')::int`,
    total: sql<number>`count(*)::int`,
  }).from(riskLogsTable)
    .where(gte(riskLogsTable.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)))
    .groupBy(riskLogsTable.checkType)
    .orderBy(desc(sql`count(*) filter (where result = 'failed')`));

  res.json({
    riskConfig: s.riskConfig,
    stats: { totalFailed: failedChecks?.count ?? 0, todayFailed: todayFailed?.count ?? 0 },
    byCheckType,
    circuitBreakerStatus: riskEngine.getHaltedMarkets(),
  });
});

// ─── Risk Config (read/write) ─────────────────────────────────────────────────

router.get("/config", async (_req: AuthRequest, res: Response): Promise<void> => {
  const s = await settingsCache.get();
  res.json({ riskConfig: s.riskConfig, feeConfig: s.feeConfig });
});

router.patch("/config", async (req: AuthRequest, res: Response): Promise<void> => {
  const [existing] = await db.select().from(exchangeSettingsTable).limit(1);
  if (!existing) { res.status(500).json({ error: "Settings not found" }); return; }
  const before = existing.riskConfig;
  const updated = { ...(existing.riskConfig ?? {}), ...req.body.riskConfig };
  await db.update(exchangeSettingsTable).set({ riskConfig: updated, updatedAt: new Date() }).where(eq(exchangeSettingsTable.id, existing.id));
  settingsCache.invalidate();
  await logAudit({ userId: req.userId, action: "risk_config_updated", entity: "exchange_settings", before: before as any, after: updated as any, ip: req.ip ?? undefined });
  res.json({ riskConfig: updated });
});

// ─── Risk Event Logs ──────────────────────────────────────────────────────────

router.get("/events", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
  const { checkType, result, userId, from, to } = req.query as Record<string, string>;

  const conds: any[] = [];
  if (checkType) conds.push(eq(riskLogsTable.checkType, checkType));
  if (result) conds.push(eq(riskLogsTable.result, result as any));
  if (userId) conds.push(eq(riskLogsTable.userId, userId));
  if (from) conds.push(gte(riskLogsTable.createdAt, new Date(from)));
  if (to) conds.push(lte(riskLogsTable.createdAt, new Date(to)));

  const rows = await db.select({
    log: riskLogsTable,
    email: usersTable.email,
  }).from(riskLogsTable)
    .leftJoin(usersTable, eq(riskLogsTable.userId, usersTable.id))
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(desc(riskLogsTable.createdAt))
    .limit(limit).offset((page - 1) * limit);

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` })
    .from(riskLogsTable).where(conds.length > 0 ? and(...conds) : undefined);

  res.json({ data: rows, total, page, limit });
});

// ─── Per-user Risk Assessment ─────────────────────────────────────────────────

router.get("/users/:userId/risk", async (req: AuthRequest, res: Response): Promise<void> => {
  const uid = req.params.userId;
  const [user] = await db.select({ id: usersTable.id, email: usersTable.email, status: usersTable.status, kycStatus: usersTable.kycStatus })
    .from(usersTable).where(eq(usersTable.id, uid)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  const [feeOverride] = await db.select().from(userFeeOverridesTable).where(eq(userFeeOverridesTable.userId, uid)).limit(1);
  const [{ failedCount }] = await db.select({ failedCount: sql<number>`count(*)::int` })
    .from(riskLogsTable).where(and(eq(riskLogsTable.userId, uid), eq(riskLogsTable.result, "failed")));
  const recentEvents = await db.select().from(riskLogsTable)
    .where(eq(riskLogsTable.userId, uid)).orderBy(desc(riskLogsTable.createdAt)).limit(10);

  res.json({ user, feeOverride, riskStats: { failedOrderChecks: failedCount }, recentEvents });
});

// ─── Circuit Breaker Controls ─────────────────────────────────────────────────

router.get("/circuit-breakers", async (_req: AuthRequest, res: Response): Promise<void> => {
  res.json({ haltedMarkets: riskEngine.getHaltedMarkets() });
});

router.post("/circuit-breakers/:symbol/reset", async (req: AuthRequest, res: Response): Promise<void> => {
  riskEngine.resetCircuitBreaker(req.params.symbol);
  await logAudit({ userId: req.userId, action: "circuit_breaker_reset", entity: "risk_engine", ip: req.ip ?? undefined });
  res.json({ message: `Circuit breaker reset for ${req.params.symbol}` });
});

export default router;
