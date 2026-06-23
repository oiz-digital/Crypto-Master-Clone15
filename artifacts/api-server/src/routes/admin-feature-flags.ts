/**
 * Admin: Feature Flags
 * Full CRUD for granular feature flags with soft delete, rollout%, and conditions.
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { featureFlagsTable, auditLogsTable } from "@workspace/db/schema";
import { eq, isNull, desc, ilike, and } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";
import { wsGateway } from "../ws/ws-gateway";

const router = Router();
router.use(requireAdmin as any);

async function logAudit(params: {
  userId?: string; action: string; entity: string; entityId?: string;
  before?: object; after?: object; meta?: object; ip?: string;
}) {
  try {
    await db.insert(auditLogsTable).values({
      userId: params.userId, action: params.action, entity: params.entity,
      entityId: params.entityId as any,
      before: params.before as any, after: params.after as any,
      meta: params.meta ? JSON.stringify(params.meta) : undefined,
      ipAddress: params.ip, severity: "info",
    });
  } catch { /* non-critical */ }
}

// ─── List ─────────────────────────────────────────────────────────────────────

router.get("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const { category, search, includeDeleted } = req.query as Record<string, string>;
  const conditions: any[] = [];
  if (!includeDeleted || includeDeleted !== "true") conditions.push(isNull(featureFlagsTable.deletedAt));
  if (category) conditions.push(eq(featureFlagsTable.category, category));
  if (search) conditions.push(ilike(featureFlagsTable.name, `%${search}%`));

  const flags = await db.select().from(featureFlagsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(featureFlagsTable.category, featureFlagsTable.key);

  res.json(flags);
});

// ─── Get Single ───────────────────────────────────────────────────────────────

router.get("/:key", async (req: AuthRequest, res: Response): Promise<void> => {
  const [flag] = await db.select().from(featureFlagsTable)
    .where(eq(featureFlagsTable.key, req.params.key)).limit(1);
  if (!flag) { res.status(404).json({ error: "Feature flag not found" }); return; }
  res.json(flag);
});

// ─── Create ───────────────────────────────────────────────────────────────────

router.post("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const { key, name, description, enabled = false, category = "general", rolloutPercent = 100, conditions, metadata } = req.body;
  if (!key || !name) { res.status(400).json({ error: "key and name are required" }); return; }
  if (!/^[a-z0-9_.-]+$/.test(key)) {
    res.status(400).json({ error: "key must be lowercase alphanumeric with _ . -" }); return;
  }

  const [flag] = await db.insert(featureFlagsTable).values({
    key, name, description, enabled, category,
    rolloutPercent: Math.min(100, Math.max(0, rolloutPercent)),
    conditions: conditions ?? null,
    metadata: metadata ?? {},
    createdBy: req.userId as any,
    updatedBy: req.userId as any,
  }).returning();

  wsGateway.broadcastAdmin({ type: "feature_flag", data: { action: "created", key, enabled } });
  await logAudit({ userId: req.userId, action: "feature_flag_created", entity: "feature_flag", entityId: flag!.id, after: flag as any, ip: req.ip ?? undefined });
  res.status(201).json(flag);
});

// ─── Update ───────────────────────────────────────────────────────────────────

router.patch("/:key", async (req: AuthRequest, res: Response): Promise<void> => {
  const [existing] = await db.select().from(featureFlagsTable)
    .where(and(eq(featureFlagsTable.key, req.params.key), isNull(featureFlagsTable.deletedAt))).limit(1);
  if (!existing) { res.status(404).json({ error: "Feature flag not found" }); return; }

  const updates: Record<string, any> = { updatedAt: new Date(), updatedBy: req.userId };
  const allowedFields = ["name", "description", "enabled", "category", "rolloutPercent", "conditions", "metadata"];
  for (const f of allowedFields) {
    if (req.body[f] !== undefined) {
      if (f === "rolloutPercent") updates[f] = Math.min(100, Math.max(0, req.body[f]));
      else updates[f] = req.body[f];
    }
  }

  const [updated] = await db.update(featureFlagsTable).set(updates)
    .where(eq(featureFlagsTable.key, req.params.key)).returning();

  wsGateway.broadcastAdmin({ type: "feature_flag", data: { action: "updated", key: req.params.key, enabled: updated!.enabled } });
  await logAudit({ userId: req.userId, action: "feature_flag_updated", entity: "feature_flag", entityId: existing.id, before: existing as any, after: updated as any, ip: req.ip ?? undefined });
  res.json(updated);
});

// ─── Toggle ───────────────────────────────────────────────────────────────────

router.post("/:key/toggle", async (req: AuthRequest, res: Response): Promise<void> => {
  const [existing] = await db.select().from(featureFlagsTable)
    .where(and(eq(featureFlagsTable.key, req.params.key), isNull(featureFlagsTable.deletedAt))).limit(1);
  if (!existing) { res.status(404).json({ error: "Feature flag not found" }); return; }

  const [updated] = await db.update(featureFlagsTable)
    .set({ enabled: !existing.enabled, updatedAt: new Date(), updatedBy: req.userId as any })
    .where(eq(featureFlagsTable.key, req.params.key)).returning();

  wsGateway.broadcastAdmin({ type: "feature_flag", data: { action: "toggled", key: req.params.key, enabled: updated!.enabled } });
  await logAudit({ userId: req.userId, action: "feature_flag_toggled", entity: "feature_flag", entityId: existing.id, before: { enabled: existing.enabled }, after: { enabled: updated!.enabled }, ip: req.ip ?? undefined });
  res.json({ key: req.params.key, enabled: updated!.enabled });
});

// ─── Soft Delete ──────────────────────────────────────────────────────────────

router.delete("/:key", async (req: AuthRequest, res: Response): Promise<void> => {
  const [existing] = await db.select().from(featureFlagsTable)
    .where(and(eq(featureFlagsTable.key, req.params.key), isNull(featureFlagsTable.deletedAt))).limit(1);
  if (!existing) { res.status(404).json({ error: "Feature flag not found" }); return; }

  await db.update(featureFlagsTable)
    .set({ deletedAt: new Date(), updatedAt: new Date(), updatedBy: req.userId as any })
    .where(eq(featureFlagsTable.key, req.params.key));

  wsGateway.broadcastAdmin({ type: "feature_flag", data: { action: "deleted", key: req.params.key } });
  await logAudit({ userId: req.userId, action: "feature_flag_deleted", entity: "feature_flag", entityId: existing.id, before: existing as any, ip: req.ip ?? undefined });
  res.json({ message: "Feature flag deleted" });
});

// ─── Bulk Enable/Disable ──────────────────────────────────────────────────────

router.post("/bulk-enable", async (req: AuthRequest, res: Response): Promise<void> => {
  const { keys, enabled } = req.body;
  if (!Array.isArray(keys) || keys.length === 0) {
    res.status(400).json({ error: "keys array required" }); return;
  }
  for (const key of keys) {
    await db.update(featureFlagsTable).set({ enabled, updatedAt: new Date(), updatedBy: req.userId as any }).where(eq(featureFlagsTable.key, key));
  }
  wsGateway.broadcastAdmin({ type: "feature_flag", data: { action: "bulk_update", keys, enabled } });
  await logAudit({ userId: req.userId, action: "feature_flag_bulk_update", entity: "feature_flag", meta: { keys, enabled }, ip: req.ip ?? undefined });
  res.json({ message: `Updated ${keys.length} flags`, keys, enabled });
});

export default router;
