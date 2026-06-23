/**
 * Admin: Promotions Engine + Promo Codes
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  promotionRulesTable, promoCodesTable, promoCodeUsagesTable,
  usersTable, auditLogsTable,
} from "@workspace/db/schema";
import { eq, desc, isNull, sql, and } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

// ── Promotion Rules ───────────────────────────────────────────────────────────

router.get("/rules", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rules = await db.select().from(promotionRulesTable)
      .where(isNull(promotionRulesTable.deletedAt))
      .orderBy(desc(promotionRulesTable.createdAt));
    res.json(rules);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch promotion rules" });
  }
});

router.post("/rules", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name, description, type = "deposit_bonus", conditions = {},
      rewards = {}, maxUsageTotal, maxUsagePerUser = 1,
      startDate, endDate,
    } = req.body;
    if (!name) { res.status(400).json({ error: "name required" }); return; }
    const [rule] = await db.insert(promotionRulesTable).values({
      name, description, type, conditions, rewards,
      maxUsageTotal, maxUsagePerUser,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      createdById: req.userId,
    }).returning();
    res.status(201).json(rule);
  } catch (e) {
    res.status(500).json({ error: "Failed to create promotion rule" });
  }
});

router.put("/rules/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, conditions, rewards, maxUsageTotal, maxUsagePerUser, isActive, startDate, endDate } = req.body;
    const [updated] = await db.update(promotionRulesTable).set({
      name, description, conditions, rewards, maxUsageTotal, maxUsagePerUser, isActive,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      updatedAt: new Date(),
    }).where(eq(promotionRulesTable.id, req.params.id)).returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update promotion rule" });
  }
});

router.delete("/rules/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.update(promotionRulesTable).set({ deletedAt: new Date() })
      .where(eq(promotionRulesTable.id, req.params.id));
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to delete promotion rule" });
  }
});

// ── Promo Codes ───────────────────────────────────────────────────────────────

router.get("/codes", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const codes = await db.select().from(promoCodesTable)
      .where(eq(promoCodesTable.isActive, true))
      .orderBy(desc(promoCodesTable.createdAt));
    res.json(codes);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch promo codes" });
  }
});

router.post("/codes", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      code, promotionRuleId, discountType = "percentage", discountValue,
      minOrderValue, maxDiscount, maxUsage, expiresAt,
    } = req.body;
    if (!code || discountValue === undefined) { res.status(400).json({ error: "code and discountValue required" }); return; }
    const [promoCode] = await db.insert(promoCodesTable).values({
      code: code.toUpperCase(), promotionRuleId, discountType, discountValue,
      minOrderValue, maxDiscount, maxUsage,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      createdById: req.userId,
    }).onConflictDoNothing().returning();
    res.status(201).json(promoCode);
  } catch (e) {
    res.status(500).json({ error: "Failed to create promo code" });
  }
});

router.put("/codes/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { discountType, discountValue, minOrderValue, maxDiscount, maxUsage, isActive, expiresAt } = req.body;
    const [updated] = await db.update(promoCodesTable).set({
      discountType, discountValue, minOrderValue, maxDiscount, maxUsage, isActive,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      updatedAt: new Date(),
    }).where(eq(promoCodesTable.id, req.params.id)).returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update promo code" });
  }
});

router.delete("/codes/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.update(promoCodesTable).set({ isActive: false, updatedAt: new Date() })
      .where(eq(promoCodesTable.id, req.params.id));
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to deactivate promo code" });
  }
});

// GET /api/v1/admin/promotions/codes/:id/usages
router.get("/codes/:id/usages", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const usages = await db.select({
      id: promoCodeUsagesTable.id,
      discountApplied: promoCodeUsagesTable.discountApplied,
      referenceType: promoCodeUsagesTable.referenceType,
      createdAt: promoCodeUsagesTable.createdAt,
      email: usersTable.email,
      firstName: usersTable.firstName,
    }).from(promoCodeUsagesTable)
      .innerJoin(usersTable, eq(promoCodeUsagesTable.userId, usersTable.id))
      .where(eq(promoCodeUsagesTable.promoCodeId, req.params.id))
      .orderBy(desc(promoCodeUsagesTable.createdAt));
    res.json(usages);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch usages" });
  }
});

export default router;
