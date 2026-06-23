import { Router } from "express";
import { db } from "@workspace/db";
import { appVersionsTable } from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, requireAdmin, AuthRequest } from "../middlewares/auth.middleware";

const router = Router();

router.get("/check", async (req, res) => {
  const { platform, version } = req.query as any;
  if (!platform) return void res.status(400).json({ error: "platform required" });
  const [latest] = await db.select().from(appVersionsTable).where(and(eq(appVersionsTable.platform, platform), eq(appVersionsTable.isLatest, true)));
  const [maintenance] = await db.select().from(appVersionsTable).where(and(eq(appVersionsTable.platform, platform), eq(appVersionsTable.isMaintenanceMode, true)));
  if (maintenance) {
    return void res.json({ status: "maintenance", message: "Exchange is under maintenance. Please try again later.", releaseNotes: maintenance.releaseNotes });
  }
  if (!latest) return void res.json({ status: "ok", upToDate: true });
  const isForceUpdate = latest.isForceUpdate && version && version < latest.version;
  const isOptionalUpdate = !latest.isForceUpdate && version && version < latest.version;
  res.json({
    status: isForceUpdate ? "force_update" : isOptionalUpdate ? "optional_update" : "ok",
    currentVersion: version ?? null,
    latestVersion: latest.version,
    minVersion: latest.minVersion,
    isForceUpdate: !!isForceUpdate,
    isOptionalUpdate: !!isOptionalUpdate,
    upToDate: !isForceUpdate && !isOptionalUpdate,
    releaseNotes: latest.releaseNotes,
    storeUrl: latest.storeUrl,
    downloadUrl: latest.downloadUrl,
    isBeta: latest.isBeta,
  });
});

router.get("/list", async (req, res) => {
  const platform = (req.query as any).platform;
  const query = platform ? db.select().from(appVersionsTable).where(eq(appVersionsTable.platform, platform)) : db.select().from(appVersionsTable);
  const versions = await query.orderBy(desc(appVersionsTable.createdAt));
  res.json({ versions });
});

router.use(requireAuth as any);
router.use(requireAdmin as any);

router.post("/", async (req: AuthRequest, res) => {
  try {
    const { platform, version, minVersion, isLatest, isForceUpdate, isMaintenanceMode, isBeta, releaseNotes, storeUrl, downloadUrl, buildNumber } = req.body as any;
    if (!platform || !version) return void res.status(400).json({ error: "platform and version required" });
    if (isLatest) {
      await db.update(appVersionsTable).set({ isLatest: false, updatedAt: new Date() }).where(eq(appVersionsTable.platform, platform));
    }
    const [inserted] = await db.insert(appVersionsTable).values({
      platform, version, minVersion: minVersion ?? null, isLatest: isLatest ?? false,
      isForceUpdate: isForceUpdate ?? false, isMaintenanceMode: isMaintenanceMode ?? false,
      isBeta: isBeta ?? false, releaseNotes: releaseNotes ?? null,
      storeUrl: storeUrl ?? null, downloadUrl: downloadUrl ?? null,
      buildNumber: buildNumber ?? null,
    } as any).returning();
    res.json({ version: inserted });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.put("/:id", async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updates = req.body as any;
  if (updates.isLatest) {
    const [ver] = await db.select().from(appVersionsTable).where(eq(appVersionsTable.id, id));
    if (ver) await db.update(appVersionsTable).set({ isLatest: false, updatedAt: new Date() }).where(eq(appVersionsTable.platform, ver.platform));
  }
  await db.update(appVersionsTable).set({ ...updates, updatedAt: new Date() }).where(eq(appVersionsTable.id, id));
  res.json({ success: true });
});

router.delete("/:id", async (req: AuthRequest, res) => {
  await db.delete(appVersionsTable).where(eq(appVersionsTable.id, req.params.id));
  res.json({ success: true });
});

router.post("/maintenance/:platform", async (req: AuthRequest, res) => {
  const { enabled, message } = req.body as any;
  await db.update(appVersionsTable).set({ isMaintenanceMode: enabled, releaseNotes: message, updatedAt: new Date() }).where(eq(appVersionsTable.platform, req.params.platform));
  res.json({ success: true, maintenanceMode: enabled });
});

export default router;
