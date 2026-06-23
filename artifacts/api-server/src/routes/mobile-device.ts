import { Router } from "express";
import { db } from "@workspace/db";
import { mobileDevicesTable } from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, requireAdmin, AuthRequest } from "../middlewares/auth.middleware";

const router = Router();

router.use(requireAuth as any);

router.post("/register", async (req: AuthRequest, res) => {
  try {
    const { deviceToken, fcmToken, apnsToken, deviceName, deviceModel, manufacturer, osType, osVersion, appVersion } = req.body as any;
    if (!deviceToken) return void res.status(400).json({ error: "deviceToken required" });
    const existing = await db.select().from(mobileDevicesTable).where(eq(mobileDevicesTable.deviceToken, deviceToken));
    const data: any = {
      userId: req.userId!,
      pushToken: fcmToken ?? apnsToken ?? null,
      fcmToken: fcmToken ?? null,
      apnsToken: apnsToken ?? null,
      deviceName: deviceName ?? null,
      deviceModel: deviceModel ?? null,
      manufacturer: manufacturer ?? null,
      osType: osType ?? "unknown",
      osVersion: osVersion ?? null,
      appVersion: appVersion ?? null,
      lastSeenAt: new Date(),
      lastIp: req.ip ?? null,
      updatedAt: new Date(),
    };
    if (existing.length > 0) {
      await db.update(mobileDevicesTable).set(data).where(eq(mobileDevicesTable.deviceToken, deviceToken));
    } else {
      await db.insert(mobileDevicesTable).values({ ...data, deviceToken } as any);
    }
    res.json({ success: true, registered: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/heartbeat", async (req: AuthRequest, res) => {
  const { deviceToken } = req.body as any;
  if (deviceToken) {
    await db.update(mobileDevicesTable).set({ lastSeenAt: new Date(), lastIp: req.ip ?? null, updatedAt: new Date() }).where(and(eq(mobileDevicesTable.deviceToken, deviceToken), eq(mobileDevicesTable.userId, req.userId!)));
  }
  res.json({ success: true });
});

router.get("/my-devices", async (req: AuthRequest, res) => {
  const devices = await db.select().from(mobileDevicesTable).where(eq(mobileDevicesTable.userId, req.userId!)).orderBy(desc(mobileDevicesTable.lastSeenAt));
  res.json({ devices });
});

router.put("/trust/:deviceToken", async (req: AuthRequest, res) => {
  await db.update(mobileDevicesTable).set({ isTrusted: true, updatedAt: new Date() }).where(and(eq(mobileDevicesTable.deviceToken, req.params.deviceToken), eq(mobileDevicesTable.userId, req.userId!)));
  res.json({ success: true });
});

router.delete("/logout/:deviceToken", async (req: AuthRequest, res) => {
  await db.update(mobileDevicesTable).set({ isActive: false, pushToken: null, fcmToken: null, apnsToken: null, updatedAt: new Date() }).where(and(eq(mobileDevicesTable.deviceToken, req.params.deviceToken), eq(mobileDevicesTable.userId, req.userId!)));
  res.json({ success: true });
});

router.post("/update-push-token", async (req: AuthRequest, res) => {
  const { deviceToken, fcmToken, apnsToken } = req.body as any;
  if (!deviceToken) return void res.status(400).json({ error: "deviceToken required" });
  await db.update(mobileDevicesTable).set({ pushToken: fcmToken ?? apnsToken ?? null, fcmToken: fcmToken ?? null, apnsToken: apnsToken ?? null, updatedAt: new Date() }).where(and(eq(mobileDevicesTable.deviceToken, deviceToken), eq(mobileDevicesTable.userId, req.userId!)));
  res.json({ success: true });
});

router.use(requireAdmin as any);

router.get("/admin/all", async (req: AuthRequest, res) => {
  const limit = Number((req.query as any).limit) || 50;
  const offset = Number((req.query as any).offset) || 0;
  const devices = await db.select().from(mobileDevicesTable).orderBy(desc(mobileDevicesTable.lastSeenAt)).limit(limit).offset(offset);
  res.json({ devices, total: devices.length });
});

router.get("/admin/online", async (req: AuthRequest, res) => {
  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
  const devices = await db.select().from(mobileDevicesTable).where(eq(mobileDevicesTable.isActive, true));
  const online = devices.filter(d => d.lastSeenAt && d.lastSeenAt > fiveMinAgo);
  res.json({ devices: online, total: online.length });
});

router.put("/admin/block/:deviceToken", async (req: AuthRequest, res) => {
  await db.update(mobileDevicesTable).set({ isBlocked: true, isActive: false, updatedAt: new Date() }).where(eq(mobileDevicesTable.deviceToken, req.params.deviceToken));
  res.json({ success: true });
});

router.put("/admin/unblock/:deviceToken", async (req: AuthRequest, res) => {
  await db.update(mobileDevicesTable).set({ isBlocked: false, isActive: true, updatedAt: new Date() }).where(eq(mobileDevicesTable.deviceToken, req.params.deviceToken));
  res.json({ success: true });
});

router.put("/admin/trust/:deviceToken", async (req: AuthRequest, res) => {
  await db.update(mobileDevicesTable).set({ isTrusted: true, updatedAt: new Date() }).where(eq(mobileDevicesTable.deviceToken, req.params.deviceToken));
  res.json({ success: true });
});

export default router;
