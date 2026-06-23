/**
 * Admin: Loyalty Program + Reward Points + Achievements
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  loyaltyLevelsTable, rewardPointsTable, rewardTransactionsTable,
  achievementsTable, userAchievementsTable, usersTable, auditLogsTable,
} from "@workspace/db/schema";
import { eq, desc, sql, and, isNull } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

// ── Loyalty Levels ───────────────────────────────────────────────────────────

router.get("/levels", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const levels = await db.select().from(loyaltyLevelsTable).orderBy(loyaltyLevelsTable.minPoints);
    res.json(levels);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch loyalty levels" });
  }
});

router.post("/levels", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name, tier, minPoints = 0, maxPoints, pointsMultiplier = "1.0",
      tradingFeeDiscount = "0", withdrawalFeeDiscount = "0",
      benefits = [], badgeImageUrl, color = "#6366f1",
    } = req.body;
    if (!name || !tier) { res.status(400).json({ error: "name and tier required" }); return; }
    const [level] = await db.insert(loyaltyLevelsTable).values({
      name, tier, minPoints, maxPoints, pointsMultiplier,
      tradingFeeDiscount, withdrawalFeeDiscount, benefits, badgeImageUrl, color,
    }).onConflictDoNothing().returning();
    res.status(201).json(level);
  } catch (e) {
    res.status(500).json({ error: "Failed to create loyalty level" });
  }
});

router.put("/levels/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name, minPoints, maxPoints, pointsMultiplier,
      tradingFeeDiscount, withdrawalFeeDiscount, benefits, badgeImageUrl, color, isActive,
    } = req.body;
    const [updated] = await db.update(loyaltyLevelsTable).set({
      name, minPoints, maxPoints, pointsMultiplier,
      tradingFeeDiscount, withdrawalFeeDiscount, benefits, badgeImageUrl, color, isActive,
      updatedAt: new Date(),
    }).where(eq(loyaltyLevelsTable.id, req.params.id)).returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update loyalty level" });
  }
});

// ── Reward Points ─────────────────────────────────────────────────────────────

router.get("/points", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
    const offset = (page - 1) * limit;

    const rows = await db.select({
      id: rewardPointsTable.id,
      userId: rewardPointsTable.userId,
      balance: rewardPointsTable.balance,
      totalEarned: rewardPointsTable.totalEarned,
      totalSpent: rewardPointsTable.totalSpent,
      streakDays: rewardPointsTable.streakDays,
      lastActivityAt: rewardPointsTable.lastActivityAt,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
    }).from(rewardPointsTable)
      .innerJoin(usersTable, eq(rewardPointsTable.userId, usersTable.id))
      .orderBy(desc(rewardPointsTable.balance))
      .limit(limit).offset(offset);

    const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(rewardPointsTable);
    res.json({ rows, total: Number(total), page, limit });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch reward points" });
  }
});

router.post("/points/award", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId, points, action = "admin_award", description } = req.body;
    if (!userId || !points) { res.status(400).json({ error: "userId and points required" }); return; }

    await db.insert(rewardTransactionsTable).values({
      userId, points, type: points > 0 ? "earn" : "spend",
      action, description,
    });

    const existing = await db.select().from(rewardPointsTable)
      .where(eq(rewardPointsTable.userId, userId)).limit(1);

    if (existing[0]) {
      await db.update(rewardPointsTable).set({
        balance: sql`${rewardPointsTable.balance} + ${points}`,
        totalEarned: points > 0 ? sql`${rewardPointsTable.totalEarned} + ${points}` : rewardPointsTable.totalEarned,
        totalSpent: points < 0 ? sql`${rewardPointsTable.totalSpent} + ${Math.abs(points)}` : rewardPointsTable.totalSpent,
        lastActivityAt: new Date(),
        updatedAt: new Date(),
      }).where(eq(rewardPointsTable.userId, userId));
    } else {
      await db.insert(rewardPointsTable).values({
        userId, balance: points, totalEarned: Math.max(0, points), lastActivityAt: new Date(),
      });
    }

    await db.insert(auditLogsTable).values({
      userId: req.userId, action: "reward_points_awarded",
      entity: "reward_points", ipAddress: req.ip, severity: "info",
      after: { userId, points, description } as any,
    }).catch(() => {});

    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to award points" });
  }
});

router.get("/points/:userId/history", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const transactions = await db.select().from(rewardTransactionsTable)
      .where(eq(rewardTransactionsTable.userId, req.params.userId))
      .orderBy(desc(rewardTransactionsTable.createdAt))
      .limit(100);
    res.json(transactions);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch point history" });
  }
});

// ── Achievements ─────────────────────────────────────────────────────────────

router.get("/achievements", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const achievements = await db.select().from(achievementsTable)
      .orderBy(achievementsTable.category, achievementsTable.name);
    res.json(achievements);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch achievements" });
  }
});

router.post("/achievements", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, badgeImageUrl, category = "trading", condition = {}, rewardPoints = 0 } = req.body;
    if (!name || !description) { res.status(400).json({ error: "name and description required" }); return; }
    const [achievement] = await db.insert(achievementsTable).values({
      name, description, badgeImageUrl, category, condition, rewardPoints,
    }).returning();
    res.status(201).json(achievement);
  } catch (e) {
    res.status(500).json({ error: "Failed to create achievement" });
  }
});

router.put("/achievements/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, badgeImageUrl, category, condition, rewardPoints, isActive } = req.body;
    const [updated] = await db.update(achievementsTable).set({
      name, description, badgeImageUrl, category, condition, rewardPoints, isActive,
    }).where(eq(achievementsTable.id, req.params.id)).returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update achievement" });
  }
});

export default router;
