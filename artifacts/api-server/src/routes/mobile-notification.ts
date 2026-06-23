import { Router } from "express";
import { db } from "@workspace/db";
import { pushNotificationLogsTable, mobileDevicesTable } from "@workspace/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { requireAuth, requireAdmin, AuthRequest } from "../middlewares/auth.middleware";

const router = Router();

const NOTIFICATION_TYPES = [
  "order_filled", "order_cancelled", "deposit_success", "deposit_failed",
  "withdrawal_success", "withdrawal_failed", "price_alert", "security_alert",
  "login_alert", "kyc_update", "announcement", "referral_reward", "earn_reward",
  "launchpad", "vip_upgrade", "maintenance",
];

async function sendPushNotification(deviceToken: string, title: string, body: string, data?: any) {
  const now = new Date();
  const log = await db.insert(pushNotificationLogsTable).values({
    deviceToken,
    type: data?.type ?? "announcement",
    title, body,
    data: data ?? null,
    status: "sent",
    sentAt: now,
    targetPlatform: data?.platform ?? null,
  } as any).returning();
  return log[0];
}

router.use(requireAuth as any);

router.get("/history", async (req: AuthRequest, res) => {
  const limit = Number((req.query as any).limit) || 30;
  const type = (req.query as any).type as string | undefined;
  const whereClause = type
    ? and(eq(pushNotificationLogsTable.userId, req.userId!), eq(pushNotificationLogsTable.type, type))
    : eq(pushNotificationLogsTable.userId, req.userId!);
  const logs = await db.select().from(pushNotificationLogsTable).where(whereClause).orderBy(desc(pushNotificationLogsTable.createdAt)).limit(limit);
  res.json({ notifications: logs });
});

router.post("/register-push", async (req: AuthRequest, res) => {
  const { deviceToken, fcmToken, apnsToken } = req.body as any;
  if (!deviceToken) return void res.status(400).json({ error: "deviceToken required" });
  await db.update(mobileDevicesTable).set({
    pushToken: fcmToken ?? apnsToken ?? null,
    fcmToken: fcmToken ?? null,
    apnsToken: apnsToken ?? null,
    updatedAt: new Date(),
  }).where(and(eq(mobileDevicesTable.deviceToken, deviceToken), eq(mobileDevicesTable.userId, req.userId!)));
  res.json({ success: true });
});

router.use(requireAdmin as any);

router.get("/admin/logs", async (req: AuthRequest, res) => {
  const limit = Number((req.query as any).limit) || 50;
  const offset = Number((req.query as any).offset) || 0;
  const logs = await db.select().from(pushNotificationLogsTable).orderBy(desc(pushNotificationLogsTable.createdAt)).limit(limit).offset(offset);
  res.json({ logs, total: logs.length });
});

router.get("/admin/types", (_req, res) => {
  res.json({ types: NOTIFICATION_TYPES });
});

router.post("/admin/send", async (req: AuthRequest, res) => {
  try {
    const { userId, deviceToken, title, body, type, data, targetPlatform } = req.body as any;
    if (!title || !body) return void res.status(400).json({ error: "title and body required" });
    if (!deviceToken && !userId) return void res.status(400).json({ error: "deviceToken or userId required" });
    const targetToken = deviceToken ?? (userId ? (await db.select({ pushToken: mobileDevicesTable.pushToken }).from(mobileDevicesTable).where(and(eq(mobileDevicesTable.userId, userId), eq(mobileDevicesTable.isActive, true))).limit(1))[0]?.pushToken : null);
    if (!targetToken) return void res.status(404).json({ error: "No push token found" });
    const log = await sendPushNotification(targetToken, title, body, { type: type ?? "announcement", platform: targetPlatform, ...data });
    if (userId) await db.update(pushNotificationLogsTable).set({ userId }).where(eq(pushNotificationLogsTable.id, log.id));
    res.json({ success: true, log });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/admin/broadcast", async (req: AuthRequest, res) => {
  try {
    const { title, body, type, data, targetPlatform } = req.body as any;
    if (!title || !body) return void res.status(400).json({ error: "title and body required" });
    const whereClause = targetPlatform
      ? and(eq(mobileDevicesTable.isActive, true), eq(mobileDevicesTable.osType, targetPlatform))
      : eq(mobileDevicesTable.isActive, true);
    const devices = await db.select({ pushToken: mobileDevicesTable.pushToken, userId: mobileDevicesTable.userId }).from(mobileDevicesTable).where(whereClause);
    const tokensWithPush = devices.filter(d => d.pushToken);
    const logs = [];
    for (const device of tokensWithPush.slice(0, 1000)) {
      const log = await sendPushNotification(device.pushToken!, title, body, { type: type ?? "announcement", ...data });
      if (device.userId) await db.update(pushNotificationLogsTable).set({ userId: device.userId }).where(eq(pushNotificationLogsTable.id, log.id));
      logs.push(log);
    }
    res.json({ success: true, sent: logs.length, total: tokensWithPush.length });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/admin/analytics", async (_req, res) => {
  const rows = await db.select({ type: pushNotificationLogsTable.type, count: sql<number>`count(*)::int` }).from(pushNotificationLogsTable).groupBy(pushNotificationLogsTable.type);
  const statusRows = await db.select({ status: pushNotificationLogsTable.status, count: sql<number>`count(*)::int` }).from(pushNotificationLogsTable).groupBy(pushNotificationLogsTable.status);
  const total = rows.reduce((s, r) => s + r.count, 0);
  res.json({ byType: rows, byStatus: statusRows, total });
});

export default router;
