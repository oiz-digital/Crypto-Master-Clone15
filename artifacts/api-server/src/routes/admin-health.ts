/**
 * Admin: System Health, Alerts & Performance Metrics
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { systemHealthTable, systemAlertsTable, performanceMetricsTable, auditLogsTable } from "@workspace/db/schema";
import { eq, desc, and, sql, gte, lte, ne } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";
import { matchingEngine } from "../engine/matching-engine";
import { wsGateway } from "../ws/ws-gateway";
import { settingsCache } from "../lib/settings-cache";

const router = Router();
router.use(requireAdmin as any);

// ─── Utility: CPU % ──────────────────────────────────────────────────────────
let _prevCpu = process.cpuUsage();
let _prevCpuTime = Date.now();
function getCpuPercent(): number {
  const now = Date.now();
  const usage = process.cpuUsage(_prevCpu);
  const elapsed = (now - _prevCpuTime) * 1000;
  const pct = elapsed > 0 ? (usage.user / elapsed) * 100 : 0;
  _prevCpu = process.cpuUsage();
  _prevCpuTime = now;
  return Math.min(100, Math.round(pct * 10) / 10);
}

async function dbPing() {
  const t0 = Date.now();
  try { await db.execute(sql`SELECT 1`); return { healthy: true, latencyMs: Date.now() - t0 }; }
  catch { return { healthy: false, latencyMs: -1 }; }
}

// ─── Live Snapshot ────────────────────────────────────────────────────────────

router.get("/snapshot", async (_req: AuthRequest, res: Response): Promise<void> => {
  const [dbStatus] = await Promise.all([dbPing()]);
  const mem = process.memoryUsage();
  const cpuPct = getCpuPercent();
  const ramUsedMb = mem.rss / 1024 / 1024;
  const heapMb = mem.heapUsed / 1024 / 1024;
  const heapTotalMb = mem.heapTotal / 1024 / 1024;
  const uptimeSec = Math.floor(process.uptime());

  const engineStats = matchingEngine.getStats();
  const wsStats = wsGateway.getStats ? wsGateway.getStats() : { totalConnections: 0, activeSessions: 0, channelCounts: {} };

  let activeSessions = 0;
  try {
    const { sessionsTable } = await import("@workspace/db/schema");
    const rows = await db.select({ cnt: sql<number>`count(*)::int` }).from(sessionsTable);
    activeSessions = rows[0]?.cnt ?? 0;
  } catch { /* skip */ }

  const snapshot = {
    timestamp: new Date().toISOString(),
    system: { cpuPercent: cpuPct, ramUsedMb: ramUsedMb.toFixed(1), heapUsedMb: heapMb.toFixed(1), heapTotalMb: heapTotalMb.toFixed(1), uptimeSec },
    database: dbStatus,
    engine: { ordersPerSec: engineStats.ordersPerSecond ?? 0, tradesPerSec: engineStats.tradesPerSecond ?? 0, matchingLatencyUs: engineStats.avgMatchingLatencyUs ?? 0, totalOrders: engineStats.totalOrdersProcessed ?? 0 },
    websocket: { connections: (wsStats as any).wsConnections ?? (wsStats as any).totalConnections ?? 0, sessions: (wsStats as any).sessions ?? (wsStats as any).activeSessions ?? 0 },
    health: {
      score: dbStatus.healthy ? (cpuPct < 80 ? 100 : 70) : 40,
      status: dbStatus.healthy ? (cpuPct < 80 ? "healthy" : "degraded") : "critical",
    },
  };

  // Persist health snapshot every time
  await db.insert(systemHealthTable).values({
    cpuPercent: cpuPct.toFixed(2), ramUsedMb: ramUsedMb.toFixed(2),
    ramTotalMb: (heapTotalMb).toFixed(2), ramPercent: ((heapMb / heapTotalMb) * 100).toFixed(2),
    dbHealthy: dbStatus.healthy, dbLatencyMs: Math.max(0, dbStatus.latencyMs),
    wsConnections: (wsStats as any).wsConnections ?? (wsStats as any).totalConnections ?? 0,
    ordersPerSec: (engineStats.ordersPerSecond ?? 0).toFixed(2),
    tradesPerSec: (engineStats.tradesPerSecond ?? 0).toFixed(2),
    matchingLatencyUs: (engineStats.avgMatchingLatencyUs ?? 0).toFixed(2),
    engineStatus: "running",
    overallHealth: snapshot.health.status,
    healthScore: snapshot.health.score,
    details: snapshot as any,
  }).catch(() => {});

  // Auto-generate alerts
  if (cpuPct > 85) {
    await db.insert(systemAlertsTable).values({
      alertType: "high_cpu", severity: "warning", status: "active",
      title: "High CPU Usage", message: `CPU at ${cpuPct}% — above 85% threshold`,
      metric: "cpu_percent", threshold: "85", actual: cpuPct.toFixed(2),
    }).catch(() => {});
  }
  if (!dbStatus.healthy) {
    await db.insert(systemAlertsTable).values({
      alertType: "db_down", severity: "critical", status: "active",
      title: "Database Unreachable", message: "Database health check failed",
      metric: "db_healthy", threshold: "1", actual: "0",
    }).catch(() => {});
  }

  res.json(snapshot);
});

// ─── Health History ───────────────────────────────────────────────────────────

router.get("/history", async (req: AuthRequest, res: Response): Promise<void> => {
  const limit = Math.min(parseInt(req.query.limit as string) || 60, 500);
  const rows = await db.select().from(systemHealthTable)
    .orderBy(desc(systemHealthTable.timestamp)).limit(limit);
  res.json(rows.reverse());
});

// ─── System Alerts ────────────────────────────────────────────────────────────

router.get("/alerts", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const { status, severity, alertType } = req.query as Record<string, string>;

  const conds: any[] = [];
  if (status) conds.push(eq(systemAlertsTable.status, status));
  if (severity) conds.push(eq(systemAlertsTable.severity, severity));
  if (alertType) conds.push(eq(systemAlertsTable.alertType, alertType));

  const rows = await db.select().from(systemAlertsTable)
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(desc(systemAlertsTable.createdAt))
    .limit(limit).offset((page - 1) * limit);

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` })
    .from(systemAlertsTable).where(conds.length > 0 ? and(...conds) : undefined);

  res.json({ data: rows, total, page, limit });
});

router.post("/alerts/:id/acknowledge", async (req: AuthRequest, res: Response): Promise<void> => {
  const [alert] = await db.update(systemAlertsTable)
    .set({ status: "acknowledged", acknowledgedBy: req.userId as any, acknowledgedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(systemAlertsTable.id, req.params.id), eq(systemAlertsTable.status, "active")))
    .returning();
  if (!alert) { res.status(404).json({ error: "Alert not found or not active" }); return; }
  res.json(alert);
});

router.post("/alerts/:id/resolve", async (req: AuthRequest, res: Response): Promise<void> => {
  const [alert] = await db.update(systemAlertsTable)
    .set({ status: "resolved", resolvedAt: new Date(), updatedAt: new Date() })
    .where(eq(systemAlertsTable.id, req.params.id)).returning();
  if (!alert) { res.status(404).json({ error: "Alert not found" }); return; }
  res.json(alert);
});

router.post("/alerts/create", async (req: AuthRequest, res: Response): Promise<void> => {
  const { alertType, severity, title, message, details, metric, threshold, actual } = req.body;
  if (!alertType || !title || !message) { res.status(400).json({ error: "alertType, title, message required" }); return; }
  const [alert] = await db.insert(systemAlertsTable).values({
    alertType, severity: severity ?? "warning", title, message,
    details: details ?? {}, metric, threshold, actual,
  }).returning();
  res.status(201).json(alert);
});

// ─── Performance Metrics ──────────────────────────────────────────────────────

router.get("/metrics", async (req: AuthRequest, res: Response): Promise<void> => {
  const { metricName, from, to, limit: lim } = req.query as Record<string, string>;
  const limit = Math.min(parseInt(lim) || 100, 500);

  const conds: any[] = [];
  if (metricName) conds.push(eq(performanceMetricsTable.metricName, metricName));
  if (from) conds.push(gte(performanceMetricsTable.timestamp, new Date(from)));
  if (to) conds.push(lte(performanceMetricsTable.timestamp, new Date(to)));

  const rows = await db.select().from(performanceMetricsTable)
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(desc(performanceMetricsTable.timestamp)).limit(limit);

  res.json(rows.reverse());
});

router.post("/metrics", async (req: AuthRequest, res: Response): Promise<void> => {
  const { metricName, value, unit, tags } = req.body;
  if (!metricName || value === undefined) { res.status(400).json({ error: "metricName and value required" }); return; }
  const [m] = await db.insert(performanceMetricsTable).values({
    metricName, value: String(value), unit: unit ?? "ms", tags: tags ?? {},
  }).returning();
  res.status(201).json(m);
});

// ─── Metric names list ────────────────────────────────────────────────────────

router.get("/metrics/names", async (_req: AuthRequest, res: Response): Promise<void> => {
  const rows = await db.select({ name: performanceMetricsTable.metricName })
    .from(performanceMetricsTable)
    .groupBy(performanceMetricsTable.metricName);
  res.json(rows.map(r => r.name));
});

export default router;
