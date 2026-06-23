/**
 * Admin: Multi-Level Referral Engine
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  referralTreeTable, referralCommissionRulesTable, referralCommissionsTable,
  usersTable, auditLogsTable,
} from "@workspace/db/schema";
import { eq, desc, sql, and, isNull } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

// GET /api/v1/admin/referral — referral stats overview
router.get("/", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(referralTreeTable);
    const [{ level1 }] = await db.select({ level1: sql<number>`count(*)` })
      .from(referralTreeTable).where(eq(referralTreeTable.level, 1));
    const [{ totalCommissions }] = await db.select({ totalCommissions: sql<string>`coalesce(sum(commission_amount::numeric), 0)` })
      .from(referralCommissionsTable);
    const [{ pendingCommissions }] = await db.select({ pendingCommissions: sql<string>`coalesce(sum(commission_amount::numeric), 0)` })
      .from(referralCommissionsTable).where(eq(referralCommissionsTable.status, "pending"));

    const topReferrers = await db.select({
      userId: referralTreeTable.userId,
      directCount: referralTreeTable.directCount,
      totalCount: referralTreeTable.totalCount,
      teamVolume: referralTreeTable.teamVolume,
      rank: referralTreeTable.rank,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
    }).from(referralTreeTable)
      .innerJoin(usersTable, eq(referralTreeTable.userId, usersTable.id))
      .orderBy(desc(referralTreeTable.teamVolume))
      .limit(20);

    res.json({
      totalReferrals: Number(total),
      directReferrals: Number(level1),
      totalCommissions,
      pendingCommissions,
      topReferrers,
    });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch referral stats" });
  }
});

// GET /api/v1/admin/referral/tree/:userId — get user's referral tree
router.get("/tree/:userId", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [node] = await db.select({
      id: referralTreeTable.id,
      userId: referralTreeTable.userId,
      referrerId: referralTreeTable.referrerId,
      level: referralTreeTable.level,
      directCount: referralTreeTable.directCount,
      totalCount: referralTreeTable.totalCount,
      teamVolume: referralTreeTable.teamVolume,
      rank: referralTreeTable.rank,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
    }).from(referralTreeTable)
      .innerJoin(usersTable, eq(referralTreeTable.userId, usersTable.id))
      .where(eq(referralTreeTable.userId, req.params.userId)).limit(1);

    if (!node) { res.status(404).json({ error: "Not found" }); return; }

    // Get direct downline
    const downline = await db.select({
      userId: referralTreeTable.userId,
      level: referralTreeTable.level,
      directCount: referralTreeTable.directCount,
      teamVolume: referralTreeTable.teamVolume,
      rank: referralTreeTable.rank,
      email: usersTable.email,
      firstName: usersTable.firstName,
    }).from(referralTreeTable)
      .innerJoin(usersTable, eq(referralTreeTable.userId, usersTable.id))
      .where(eq(referralTreeTable.referrerId, req.params.userId))
      .orderBy(desc(referralTreeTable.teamVolume));

    res.json({ node, downline });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch referral tree" });
  }
});

// GET /api/v1/admin/referral/commissions — list commissions
router.get("/commissions", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
    const offset = (page - 1) * limit;
    const status = req.query.status as string;

    let baseQuery = db.select({
      id: referralCommissionsTable.id,
      beneficiaryId: referralCommissionsTable.beneficiaryId,
      sourceUserId: referralCommissionsTable.sourceUserId,
      level: referralCommissionsTable.level,
      commissionCoin: referralCommissionsTable.commissionCoin,
      commissionAmount: referralCommissionsTable.commissionAmount,
      commissionRate: referralCommissionsTable.commissionRate,
      status: referralCommissionsTable.status,
      paidAt: referralCommissionsTable.paidAt,
      createdAt: referralCommissionsTable.createdAt,
    }).from(referralCommissionsTable)
      .orderBy(desc(referralCommissionsTable.createdAt))
      .limit(limit).offset(offset) as any;

    if (status) {
      baseQuery = db.select().from(referralCommissionsTable)
        .where(eq(referralCommissionsTable.status, status))
        .orderBy(desc(referralCommissionsTable.createdAt))
        .limit(limit).offset(offset);
    }

    const rows = await baseQuery;
    const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(referralCommissionsTable);
    res.json({ commissions: rows, total: Number(total), page, limit });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch commissions" });
  }
});

// POST /api/v1/admin/referral/commissions/:id/pay — mark as paid
router.post("/commissions/:id/pay", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [updated] = await db.update(referralCommissionsTable)
      .set({ status: "paid", paidAt: new Date() })
      .where(eq(referralCommissionsTable.id, req.params.id))
      .returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to pay commission" });
  }
});

// GET /api/v1/admin/referral/rules — commission rules
router.get("/rules", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rules = await db.select().from(referralCommissionRulesTable)
      .orderBy(referralCommissionRulesTable.level, referralCommissionRulesTable.tradingType);
    res.json(rules);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch commission rules" });
  }
});

// POST /api/v1/admin/referral/rules — create rule
router.post("/rules", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, level = 1, commissionType = "percentage", commissionValue, tradingType = "spot", minVolume = "0" } = req.body;
    if (!name || commissionValue === undefined) { res.status(400).json({ error: "name and commissionValue required" }); return; }
    const [rule] = await db.insert(referralCommissionRulesTable).values({
      name, level, commissionType, commissionValue, tradingType, minVolume,
    }).returning();
    res.status(201).json(rule);
  } catch (e) {
    res.status(500).json({ error: "Failed to create commission rule" });
  }
});

// PUT /api/v1/admin/referral/rules/:id
router.put("/rules/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, level, commissionType, commissionValue, tradingType, minVolume, isActive } = req.body;
    const [updated] = await db.update(referralCommissionRulesTable).set({
      name, level, commissionType, commissionValue, tradingType, minVolume, isActive,
      updatedAt: new Date(),
    }).where(eq(referralCommissionRulesTable.id, req.params.id)).returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update commission rule" });
  }
});

export default router;
