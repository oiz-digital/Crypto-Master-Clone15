/**
 * Admin: Settings History & Rollback
 * Every settings PATCH is snapshotted; admins can roll back to any previous state.
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { settingsHistoryTable, exchangeSettingsTable, auditLogsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";
import { settingsCache } from "../lib/settings-cache";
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

// ─── List History ─────────────────────────────────────────────────────────────

router.get("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = (parseInt(req.query.page as string) || 1) - 1;

  const history = await db.select({
    id: settingsHistoryTable.id,
    changedFields: settingsHistoryTable.changedFields,
    changeDescription: settingsHistoryTable.changeDescription,
    rolledBackFrom: settingsHistoryTable.rolledBackFrom,
    createdBy: settingsHistoryTable.createdBy,
    createdByEmail: settingsHistoryTable.createdByEmail,
    ipAddress: settingsHistoryTable.ipAddress,
    createdAt: settingsHistoryTable.createdAt,
  }).from(settingsHistoryTable)
    .orderBy(desc(settingsHistoryTable.createdAt))
    .limit(limit)
    .offset(offset * limit);

  res.json(history);
});

// ─── Get Single Snapshot ──────────────────────────────────────────────────────

router.get("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  const [entry] = await db.select().from(settingsHistoryTable)
    .where(eq(settingsHistoryTable.id, req.params.id)).limit(1);
  if (!entry) { res.status(404).json({ error: "Not found" }); return; }
  res.json(entry);
});

// ─── Rollback ─────────────────────────────────────────────────────────────────

router.post("/:id/rollback", async (req: AuthRequest, res: Response): Promise<void> => {
  const [entry] = await db.select().from(settingsHistoryTable)
    .where(eq(settingsHistoryTable.id, req.params.id)).limit(1);
  if (!entry) { res.status(404).json({ error: "History entry not found" }); return; }

  const [existing] = await db.select().from(exchangeSettingsTable).limit(1);
  if (!existing) { res.status(500).json({ error: "Settings not initialized" }); return; }

  const snapshot = entry.snapshot as any;
  const allowedFields = [
    "exchangeName", "logoUrl", "faviconUrl", "theme", "supportEmail",
    "maintenanceMode", "registrationEnabled", "loginEnabled", "tradingEnabled",
    "depositEnabled", "withdrawalEnabled", "kycEnabled", "referralEnabled",
    "matchingConfig", "feeConfig", "walletConfig", "riskConfig",
    "wsConfig", "apiConfig", "passwordPolicy", "otpConfig", "rateLimitConfig", "sessionConfig",
  ];

  const updates: Record<string, any> = { updatedAt: new Date() };
  for (const field of allowedFields) {
    if (snapshot[field] !== undefined) updates[field] = snapshot[field];
  }

  await db.update(exchangeSettingsTable).set(updates).where(eq(exchangeSettingsTable.id, existing.id));
  settingsCache.invalidate();

  // Save snapshot of current state before overwrite as history
  await db.insert(settingsHistoryTable).values({
    snapshot: existing as any,
    changedFields: Object.keys(updates).filter(k => k !== "updatedAt"),
    changeDescription: `Rollback to snapshot ${req.params.id}`,
    rolledBackFrom: req.params.id as any,
    createdBy: req.userId as any,
    createdByEmail: req.userEmail ?? undefined,
    ipAddress: req.ip,
  });

  wsGateway.broadcastAdmin({
    type: "engine_event",
    data: { event: "settings_rollback", snapshotId: req.params.id, ts: Date.now() },
  });

  await logAudit({
    userId: req.userId, action: "settings_rollback", entity: "exchange_settings",
    meta: { rolledBackTo: req.params.id }, ip: req.ip ?? undefined,
  });

  res.json({ message: "Settings rolled back successfully", snapshotId: req.params.id });
});

// ─── Snapshot current settings ────────────────────────────────────────────────

router.post("/snapshot", async (req: AuthRequest, res: Response): Promise<void> => {
  const [existing] = await db.select().from(exchangeSettingsTable).limit(1);
  if (!existing) { res.status(500).json({ error: "Settings not initialized" }); return; }

  const [entry] = await db.insert(settingsHistoryTable).values({
    snapshot: existing as any,
    changedFields: [],
    changeDescription: req.body.description ?? "Manual snapshot",
    createdBy: req.userId as any,
    createdByEmail: req.userEmail ?? undefined,
    ipAddress: req.ip,
  }).returning();

  res.status(201).json(entry);
});

export default router;
