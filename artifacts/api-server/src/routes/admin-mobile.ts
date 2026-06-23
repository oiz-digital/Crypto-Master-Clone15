import { Router } from "express";
import { db } from "@workspace/db";
import {
  mobileDevicesTable, appVersionsTable, pushNotificationLogsTable,
  qrLoginSessionsTable, usersTable,
} from "@workspace/db/schema";
import { eq, desc, sql, and, gte, count } from "drizzle-orm";
import { requireAuth, requireAdmin, AuthRequest } from "../middlewares/auth.middleware";

const router = Router();

router.use(requireAuth as any);
router.use(requireAdmin as any);

router.get("/dashboard", async (req: AuthRequest, res) => {
  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [
    totalDevices,
    blockedDevices,
    trustedDevices,
    pushLogs,
    versions,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(mobileDevicesTable),
    db.select({ count: sql<number>`count(*)::int` }).from(mobileDevicesTable).where(eq(mobileDevicesTable.isBlocked, true)),
    db.select({ count: sql<number>`count(*)::int` }).from(mobileDevicesTable).where(eq(mobileDevicesTable.isTrusted, true)),
    db.select({ count: sql<number>`count(*)::int` }).from(pushNotificationLogsTable).where(gte(pushNotificationLogsTable.createdAt, oneDayAgo)),
    db.select().from(appVersionsTable).where(eq(appVersionsTable.isLatest, true)),
  ]);

  const allDevices = await db.select({ lastSeenAt: mobileDevicesTable.lastSeenAt, osType: mobileDevicesTable.osType }).from(mobileDevicesTable).where(eq(mobileDevicesTable.isActive, true));
  const onlineDevices = allDevices.filter(d => d.lastSeenAt && d.lastSeenAt > fiveMinAgo);
  const byPlatform = allDevices.reduce((acc: any, d) => {
    acc[d.osType ?? "unknown"] = (acc[d.osType ?? "unknown"] ?? 0) + 1;
    return acc;
  }, {});

  res.json({
    stats: {
      totalDevices: totalDevices[0]?.count ?? 0,
      onlineDevices: onlineDevices.length,
      blockedDevices: blockedDevices[0]?.count ?? 0,
      trustedDevices: trustedDevices[0]?.count ?? 0,
      pushSentToday: pushLogs[0]?.count ?? 0,
    },
    byPlatform,
    latestVersions: versions,
  });
});

router.get("/devices", async (req: AuthRequest, res) => {
  const limit = Number((req.query as any).limit) || 50;
  const offset = Number((req.query as any).offset) || 0;
  const filter = (req.query as any).filter as string | undefined;
  let query: any = db.select().from(mobileDevicesTable);
  if (filter === "blocked") query = query.where(eq(mobileDevicesTable.isBlocked, true));
  else if (filter === "trusted") query = query.where(eq(mobileDevicesTable.isTrusted, true));
  else if (filter === "online") {
    const ago = new Date(Date.now() - 5 * 60 * 1000);
    query = query.where(gte(mobileDevicesTable.lastSeenAt, ago));
  }
  const devices = await query.orderBy(desc(mobileDevicesTable.lastSeenAt)).limit(limit).offset(offset);
  res.json({ devices, total: devices.length });
});

router.get("/push-logs", async (req: AuthRequest, res) => {
  const limit = Number((req.query as any).limit) || 50;
  const type = (req.query as any).type as string | undefined;
  const whereClause = type ? eq(pushNotificationLogsTable.type, type) : undefined;
  const logs = whereClause
    ? await db.select().from(pushNotificationLogsTable).where(whereClause).orderBy(desc(pushNotificationLogsTable.createdAt)).limit(limit)
    : await db.select().from(pushNotificationLogsTable).orderBy(desc(pushNotificationLogsTable.createdAt)).limit(limit);
  res.json({ logs });
});

router.get("/versions", async (req: AuthRequest, res) => {
  const versions = await db.select().from(appVersionsTable).orderBy(desc(appVersionsTable.createdAt));
  res.json({ versions });
});

router.get("/qr-sessions", async (req: AuthRequest, res) => {
  const limit = Number((req.query as any).limit) || 50;
  const sessions = await db.select().from(qrLoginSessionsTable).orderBy(desc(qrLoginSessionsTable.createdAt)).limit(limit);
  res.json({ sessions });
});

router.get("/analytics/platforms", async (req: AuthRequest, res) => {
  const rows = await db.select({
    osType: mobileDevicesTable.osType,
    total: sql<number>`count(*)::int`,
    active: sql<number>`sum(case when is_active then 1 else 0 end)::int`,
    blocked: sql<number>`sum(case when is_blocked then 1 else 0 end)::int`,
  }).from(mobileDevicesTable).groupBy(mobileDevicesTable.osType);
  res.json({ platforms: rows });
});

router.get("/analytics/versions-dist", async (req: AuthRequest, res) => {
  const rows = await db.select({
    appVersion: mobileDevicesTable.appVersion,
    osType: mobileDevicesTable.osType,
    count: sql<number>`count(*)::int`,
  }).from(mobileDevicesTable).groupBy(mobileDevicesTable.appVersion, mobileDevicesTable.osType);
  res.json({ distribution: rows });
});

export default router;
