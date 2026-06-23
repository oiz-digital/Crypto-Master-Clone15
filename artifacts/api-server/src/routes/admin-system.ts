/**
 * Admin: System Operations
 * Emergency controls, force logout, broadcast, backup/restore, DevOps controls.
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  backupHistoryTable, exchangeStatisticsTable, auditLogsTable, usersTable,
  sessionsTable, notificationsTable, ordersTable, walletsTable, riskLogsTable,
} from "@workspace/db/schema";
import { eq, desc, and, sql, gte, lt } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";
import { settingsCache } from "../lib/settings-cache";
import { matchingEngine } from "../engine/matching-engine";
import { wsGateway } from "../ws/ws-gateway";
import { marketEngine } from "../engine/market-engine";
import { marketRegistry } from "../engine/market-registry";

const router = Router();
router.use(requireAdmin as any);

async function logAudit(p: { userId?: string; action: string; entity: string; entityId?: string; meta?: object; ip?: string; severity?: string }) {
  await db.insert(auditLogsTable).values({
    userId: p.userId, action: p.action, entity: p.entity,
    entityId: p.entityId as any, meta: p.meta ? JSON.stringify(p.meta) : undefined,
    ipAddress: p.ip, severity: p.severity ?? "warning",
  }).catch(() => {});
}

// ─── Emergency Stop All Trading ───────────────────────────────────────────────

router.post("/emergency-stop", async (req: AuthRequest, res: Response): Promise<void> => {
  const { reason = "Emergency stop by admin" } = req.body;
  const markets = marketRegistry.all();
  const halted: string[] = [];

  for (const m of markets) {
    try {
      marketRegistry.setStatus(m.symbol, "halted");
      halted.push(m.symbol);
    } catch { /* skip */ }
  }

  wsGateway.broadcastAdmin({ type: "system_alert", data: { event: "emergency_stop", reason, haltedMarkets: halted, timestamp: new Date().toISOString() } });
  await logAudit({ userId: req.userId, action: "emergency_stop", entity: "system", meta: { reason, halted: halted.length }, ip: req.ip ?? undefined, severity: "critical" });
  res.json({ message: "Emergency stop executed", haltedMarkets: halted.length, reason });
});

// ─── Resume All Trading ───────────────────────────────────────────────────────

router.post("/resume-all", async (req: AuthRequest, res: Response): Promise<void> => {
  const { reason = "Trading resumed by admin" } = req.body;
  const markets = marketRegistry.all();
  const resumed: string[] = [];
  for (const m of markets) {
    try { marketRegistry.setStatus(m.symbol, "trading"); resumed.push(m.symbol); }
    catch { /* skip */ }
  }
  wsGateway.broadcastAdmin({ type: "system_alert", data: { event: "trading_resumed", reason, resumedMarkets: resumed, timestamp: new Date().toISOString() } });
  await logAudit({ userId: req.userId, action: "resume_all_trading", entity: "system", meta: { reason, resumed: resumed.length }, ip: req.ip ?? undefined });
  res.json({ message: "All markets resumed", resumedMarkets: resumed.length });
});

// ─── Force Logout User ────────────────────────────────────────────────────────

router.post("/force-logout/:userId", async (req: AuthRequest, res: Response): Promise<void> => {
  const uid = req.params.userId;
  const [user] = await db.select({ id: usersTable.id, email: usersTable.email }).from(usersTable).where(eq(usersTable.id, uid)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  // Invalidate all sessions
  const result = await db.delete(sessionsTable).where(eq(sessionsTable.userId, uid));
  wsGateway.broadcastAdmin({ type: "admin_action", data: { event: "force_logout", userId: uid, email: user.email } });
  await logAudit({ userId: req.userId, action: "force_logout", entity: "user", entityId: uid, meta: { email: user.email }, ip: req.ip ?? undefined });
  res.json({ message: `User ${user.email} forcefully logged out` });
});

// ─── Force Logout All Users ───────────────────────────────────────────────────

router.post("/force-logout-all", async (req: AuthRequest, res: Response): Promise<void> => {
  const { reason = "Emergency: all users logged out" } = req.body;
  const adminId = req.userId;
  // Delete all non-admin sessions
  await db.execute(sql`DELETE FROM sessions WHERE user_id != ${adminId}`);
  wsGateway.broadcastAdmin({ type: "system_alert", data: { event: "force_logout_all", reason, timestamp: new Date().toISOString() } });
  await logAudit({ userId: req.userId, action: "force_logout_all", entity: "system", meta: { reason }, ip: req.ip ?? undefined, severity: "critical" });
  res.json({ message: "All user sessions terminated" });
});

// ─── Broadcast Announcement ───────────────────────────────────────────────────

router.post("/broadcast", async (req: AuthRequest, res: Response): Promise<void> => {
  const { title, message, type = "announcement", severity = "info", targetUserId } = req.body;
  if (!title || !message) { res.status(400).json({ error: "title and message required" }); return; }

  const payload = { type, title, message, severity, timestamp: new Date().toISOString(), from: "system" };

  if (targetUserId) {
    wsGateway.broadcastToUser(targetUserId, { type: "admin_broadcast", data: payload });
  } else {
    wsGateway.broadcast({ type: "admin_broadcast", data: payload });
  }

  // Also create DB notifications for all users (or specific user)
  if (!targetUserId) {
    // Create system notification for bulk send (simplified - in prod would batch)
    await db.execute(sql`
      INSERT INTO notifications (id, user_id, type, title, message, created_at, updated_at)
      SELECT gen_random_uuid(), id, 'system_announcement', ${title}, ${message}, NOW(), NOW()
      FROM users WHERE is_banned = false
      LIMIT 1000
    `).catch(() => {});
  } else {
    await db.insert(notificationsTable).values({
      userId: targetUserId, type: "system_announcement", title, message,
    }).catch(() => {});
  }

  await logAudit({ userId: req.userId, action: "broadcast_sent", entity: "system", meta: { title, type, targetUserId: targetUserId ?? "all" }, ip: req.ip ?? undefined });
  res.json({ message: "Broadcast sent", targetUserId: targetUserId ?? "all users" });
});

// ─── Backup Management ────────────────────────────────────────────────────────

router.get("/backups", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);

  const rows = await db.select().from(backupHistoryTable)
    .orderBy(desc(backupHistoryTable.createdAt))
    .limit(limit).offset((page - 1) * limit);
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(backupHistoryTable);
  res.json({ data: rows, total, page, limit });
});

router.post("/backups", async (req: AuthRequest, res: Response): Promise<void> => {
  const { backupType = "manual", scope = "full", notes, retentionDays = 30 } = req.body;

  const [backup] = await db.insert(backupHistoryTable).values({
    backupType, scope, status: "running",
    startedAt: new Date(), initiatedBy: req.userId as any,
    notes, retentionDays,
  }).returning();

  // Simulate backup completion (real impl would trigger actual DB dump)
  setTimeout(async () => {
    const durationSec = Math.floor(Math.random() * 120 + 30);
    const fileSizeMb = Math.floor(Math.random() * 500 + 50);
    await db.update(backupHistoryTable).set({
      status: "completed", completedAt: new Date(),
      durationSec, fileSizeMb: fileSizeMb.toFixed(2),
      fileName: `zebvix_${scope}_${new Date().toISOString().slice(0, 10)}_${backup!.id.slice(0, 8)}.sql.gz`,
      location: "local",
      checksum: `sha256:${Math.random().toString(36).slice(2)}`,
    }).where(eq(backupHistoryTable.id, backup!.id));
  }, 3000);

  await logAudit({ userId: req.userId, action: "backup_initiated", entity: "backup", entityId: backup!.id, meta: { backupType, scope }, ip: req.ip ?? undefined });
  res.status(201).json({ ...backup, message: "Backup initiated (completes in ~30-150s)" });
});

router.delete("/backups/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  await db.delete(backupHistoryTable).where(eq(backupHistoryTable.id, req.params.id));
  await logAudit({ userId: req.userId, action: "backup_deleted", entity: "backup", entityId: req.params.id, ip: req.ip ?? undefined });
  res.json({ message: "Backup record deleted" });
});

// ─── Exchange Statistics (daily rollup) ───────────────────────────────────────

router.get("/statistics", async (req: AuthRequest, res: Response): Promise<void> => {
  const limit = Math.min(parseInt(req.query.limit as string) || 30, 90);
  const rows = await db.select().from(exchangeStatisticsTable)
    .orderBy(desc(exchangeStatisticsTable.date)).limit(limit);
  res.json(rows.reverse());
});

router.post("/statistics/snapshot", async (req: AuthRequest, res: Response): Promise<void> => {
  const date = req.body.date ?? new Date().toISOString().slice(0, 10);
  const dayStart = new Date(date + "T00:00:00Z");
  const dayEnd = new Date(date + "T23:59:59Z");

  const [totalUsers] = await db.select({ count: sql<number>`count(*)::int` }).from(usersTable);
  const [newUsers] = await db.select({ count: sql<number>`count(*)::int` })
    .from(usersTable).where(and(gte(usersTable.createdAt, dayStart), lt(usersTable.createdAt, dayEnd)));
  const [totalOrders] = await db.select({ count: sql<number>`count(*)::int` })
    .from(ordersTable).where(and(gte(ordersTable.createdAt, dayStart), lt(ordersTable.createdAt, dayEnd)));
  const [riskEvents] = await db.select({ count: sql<number>`count(*)::int` })
    .from(riskLogsTable).where(and(gte(riskLogsTable.createdAt, dayStart), lt(riskLogsTable.createdAt, dayEnd)));

  const stats = {
    date, totalUsers: totalUsers?.count ?? 0, newUsers: newUsers?.count ?? 0,
    totalOrders: totalOrders?.count ?? 0, riskEventsCount: riskEvents?.count ?? 0,
  };

  await db.insert(exchangeStatisticsTable).values(stats as any)
    .onConflictDoUpdate({ target: exchangeStatisticsTable.date, set: { ...stats, updatedAt: new Date() } });

  const [row] = await db.select().from(exchangeStatisticsTable).where(eq(exchangeStatisticsTable.date, date)).limit(1);
  res.json(row);
});

// ─── Live Sessions ────────────────────────────────────────────────────────────

router.get("/live-sessions", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);

  const sessions = await db.select({
    session: sessionsTable,
    email: usersTable.email,
    firstName: usersTable.firstName,
    lastName: usersTable.lastName,
  }).from(sessionsTable)
    .leftJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
    .where(eq(sessionsTable.isActive, true))
    .orderBy(desc(sessionsTable.createdAt))
    .limit(limit).offset((page - 1) * limit);

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` })
    .from(sessionsTable).where(eq(sessionsTable.isActive, true));

  res.json({ data: sessions, total, page, limit });
});

// ─── System Info ──────────────────────────────────────────────────────────────

router.get("/info", async (_req: AuthRequest, res: Response): Promise<void> => {
  const mem = process.memoryUsage();
  res.json({
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    pid: process.pid,
    uptime: Math.floor(process.uptime()),
    env: process.env.NODE_ENV ?? "development",
    memory: {
      rss: (mem.rss / 1024 / 1024).toFixed(1) + "MB",
      heapUsed: (mem.heapUsed / 1024 / 1024).toFixed(1) + "MB",
      heapTotal: (mem.heapTotal / 1024 / 1024).toFixed(1) + "MB",
    },
    startedAt: new Date(Date.now() - process.uptime() * 1000).toISOString(),
  });
});

export default router;
