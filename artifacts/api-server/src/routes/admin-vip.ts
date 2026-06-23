/**
 * Admin: VIP Level Management
 * CRUD for VIP 0-9 tiers, assign VIP to users, fee overrides.
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { vipLevelsTable, userFeeOverridesTable, usersTable, auditLogsTable } from "@workspace/db/schema";
import { eq, desc, asc } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

async function logAudit(p: { userId?: string; action: string; entity: string; entityId?: string; before?: object; after?: object; meta?: object; ip?: string }) {
  await db.insert(auditLogsTable).values({
    userId: p.userId, action: p.action, entity: p.entity,
    entityId: p.entityId as any, before: p.before as any, after: p.after as any,
    meta: p.meta ? JSON.stringify(p.meta) : undefined, ipAddress: p.ip, severity: "info",
  }).catch(() => {});
}

// ─── List VIP Levels ──────────────────────────────────────────────────────────

router.get("/", async (_req: AuthRequest, res: Response): Promise<void> => {
  const levels = await db.select().from(vipLevelsTable).orderBy(asc(vipLevelsTable.level));
  res.json(levels);
});

// ─── Get Single Level ─────────────────────────────────────────────────────────

router.get("/:level", async (req: AuthRequest, res: Response): Promise<void> => {
  const levelNum = parseInt(req.params.level);
  const [level] = await db.select().from(vipLevelsTable).where(eq(vipLevelsTable.level, levelNum)).limit(1);
  if (!level) { res.status(404).json({ error: "VIP level not found" }); return; }
  res.json(level);
});

// ─── Create VIP Level ─────────────────────────────────────────────────────────

router.post("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const { level, name, makerFee, takerFee, minMonthlyVolume, minZbxHolding, withdrawalLimitUsdt, referralCommissionPercent, benefits, badgeColor, badgeIcon } = req.body;
  if (level === undefined || !name) { res.status(400).json({ error: "level and name are required" }); return; }
  if (level < 0 || level > 9) { res.status(400).json({ error: "level must be 0-9" }); return; }

  const [vip] = await db.insert(vipLevelsTable).values({
    level, name, makerFee: makerFee ?? "0.001", takerFee: takerFee ?? "0.001",
    minMonthlyVolume: minMonthlyVolume ?? "0", minZbxHolding: minZbxHolding ?? "0",
    withdrawalLimitUsdt: withdrawalLimitUsdt ?? "50000",
    referralCommissionPercent: referralCommissionPercent ?? "10",
    benefits: benefits ?? {}, badgeColor: badgeColor ?? "#6b7280", badgeIcon,
    createdBy: req.userId as any, updatedBy: req.userId as any,
  }).returning();

  await logAudit({ userId: req.userId, action: "vip_level_created", entity: "vip_level", entityId: vip!.id, after: vip as any, ip: req.ip ?? undefined });
  res.status(201).json(vip);
});

// ─── Update VIP Level ─────────────────────────────────────────────────────────

router.patch("/:level", async (req: AuthRequest, res: Response): Promise<void> => {
  const levelNum = parseInt(req.params.level);
  const [existing] = await db.select().from(vipLevelsTable).where(eq(vipLevelsTable.level, levelNum)).limit(1);
  if (!existing) { res.status(404).json({ error: "VIP level not found" }); return; }

  const allowed = ["name", "makerFee", "takerFee", "minMonthlyVolume", "minZbxHolding", "withdrawalLimitUsdt", "referralCommissionPercent", "benefits", "badgeColor", "badgeIcon", "isActive"];
  const updates: Record<string, any> = { updatedAt: new Date(), updatedBy: req.userId };
  for (const f of allowed) if (req.body[f] !== undefined) updates[f] = req.body[f];

  const [updated] = await db.update(vipLevelsTable).set(updates).where(eq(vipLevelsTable.level, levelNum)).returning();
  await logAudit({ userId: req.userId, action: "vip_level_updated", entity: "vip_level", entityId: existing.id, before: existing as any, after: updated as any, ip: req.ip ?? undefined });
  res.json(updated);
});

// ─── Delete VIP Level ─────────────────────────────────────────────────────────

router.delete("/:level", async (req: AuthRequest, res: Response): Promise<void> => {
  const levelNum = parseInt(req.params.level);
  if (levelNum === 0) { res.status(400).json({ error: "Cannot delete VIP Level 0 (Standard)" }); return; }
  await db.delete(vipLevelsTable).where(eq(vipLevelsTable.level, levelNum));
  await logAudit({ userId: req.userId, action: "vip_level_deleted", entity: "vip_level", meta: { level: levelNum }, ip: req.ip ?? undefined });
  res.json({ message: "VIP level deleted" });
});

// ─── Assign VIP to User ───────────────────────────────────────────────────────

router.post("/assign", async (req: AuthRequest, res: Response): Promise<void> => {
  const { userId, level, makerFee, takerFee, notes } = req.body;
  if (!userId || level === undefined) { res.status(400).json({ error: "userId and level are required" }); return; }

  const vipLevel = await db.select().from(vipLevelsTable).where(eq(vipLevelsTable.level, level)).limit(1);
  if (!vipLevel[0]) { res.status(404).json({ error: "VIP level not found" }); return; }

  const [user] = await db.select({ id: usersTable.id, email: usersTable.email }).from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  const [override] = await db.insert(userFeeOverridesTable).values({
    userId, feeTier: level, isVip: level > 0,
    makerFee: makerFee ?? vipLevel[0].makerFee,
    takerFee: takerFee ?? vipLevel[0].takerFee,
    notes: notes ?? `VIP ${level} assigned by admin`,
  }).onConflictDoUpdate({
    target: userFeeOverridesTable.userId,
    set: {
      feeTier: level, isVip: level > 0,
      makerFee: makerFee ?? vipLevel[0].makerFee,
      takerFee: takerFee ?? vipLevel[0].takerFee,
      notes: notes ?? `VIP ${level} assigned by admin`,
      updatedAt: new Date(),
    },
  }).returning();

  await logAudit({ userId: req.userId, action: "vip_assigned", entity: "user_fee_override", entityId: userId, meta: { userId, level, email: user.email }, ip: req.ip ?? undefined });
  res.json({ message: `VIP ${level} assigned to ${user.email}`, override });
});

// ─── List User VIP Assignments ────────────────────────────────────────────────

router.get("/users/assignments", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);

  const rows = await db.select({
    override: userFeeOverridesTable,
    email: usersTable.email,
    firstName: usersTable.firstName,
    lastName: usersTable.lastName,
  }).from(userFeeOverridesTable)
    .leftJoin(usersTable, eq(userFeeOverridesTable.userId, usersTable.id))
    .where(desc(userFeeOverridesTable.feeTier) as any)
    .orderBy(desc(userFeeOverridesTable.feeTier))
    .limit(limit).offset((page - 1) * limit);

  res.json({ data: rows, page, limit });
});

// ─── Seed Default VIP Levels ──────────────────────────────────────────────────

router.post("/seed-defaults", async (req: AuthRequest, res: Response): Promise<void> => {
  const defaults = [
    { level: 0, name: "Standard", makerFee: "0.001000", takerFee: "0.001000", minMonthlyVolume: "0", withdrawalLimitUsdt: "50000", badgeColor: "#6b7280" },
    { level: 1, name: "VIP 1", makerFee: "0.000900", takerFee: "0.000900", minMonthlyVolume: "50000", withdrawalLimitUsdt: "100000", badgeColor: "#3b82f6" },
    { level: 2, name: "VIP 2", makerFee: "0.000800", takerFee: "0.000800", minMonthlyVolume: "100000", withdrawalLimitUsdt: "200000", badgeColor: "#8b5cf6" },
    { level: 3, name: "VIP 3", makerFee: "0.000700", takerFee: "0.000700", minMonthlyVolume: "500000", withdrawalLimitUsdt: "500000", badgeColor: "#ec4899" },
    { level: 4, name: "VIP 4", makerFee: "0.000600", takerFee: "0.000600", minMonthlyVolume: "1000000", withdrawalLimitUsdt: "1000000", badgeColor: "#f59e0b" },
    { level: 5, name: "VIP 5", makerFee: "0.000500", takerFee: "0.000500", minMonthlyVolume: "5000000", withdrawalLimitUsdt: "2000000", badgeColor: "#f97316" },
    { level: 6, name: "VIP 6", makerFee: "0.000400", takerFee: "0.000400", minMonthlyVolume: "10000000", withdrawalLimitUsdt: "5000000", badgeColor: "#ef4444" },
    { level: 7, name: "VIP 7", makerFee: "0.000300", takerFee: "0.000300", minMonthlyVolume: "50000000", withdrawalLimitUsdt: "10000000", badgeColor: "#10b981" },
    { level: 8, name: "VIP 8", makerFee: "0.000200", takerFee: "0.000200", minMonthlyVolume: "100000000", withdrawalLimitUsdt: "20000000", badgeColor: "#06b6d4" },
    { level: 9, name: "VIP 9", makerFee: "0.000100", takerFee: "0.000100", minMonthlyVolume: "500000000", withdrawalLimitUsdt: "50000000", badgeColor: "#eab308", benefits: { prioritySupport: true, dedicatedManager: true, customFees: true } },
  ];

  for (const d of defaults) {
    await db.insert(vipLevelsTable).values({
      ...d, createdBy: req.userId as any, updatedBy: req.userId as any,
    }).onConflictDoNothing();
  }

  const levels = await db.select().from(vipLevelsTable).orderBy(asc(vipLevelsTable.level));
  res.json({ message: "Default VIP levels seeded", levels });
});

export default router;
