import { Router } from "express";
import { db } from "@workspace/db";
import { portfolioStatisticsTable, walletsTable, earnSubscriptionsTable, stakingPositionsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAuth as any);

router.get("/overview", async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const [latest] = await db.select().from(portfolioStatisticsTable)
    .where(eq(portfolioStatisticsTable.userId, userId))
    .orderBy(desc(portfolioStatisticsTable.snapshotDate)).limit(1);

  const wallets = await db.select().from(walletsTable).where(eq(walletsTable.userId, userId));
  const earn = await db.select().from(earnSubscriptionsTable).where(eq(earnSubscriptionsTable.userId, userId));
  const staking = await db.select().from(stakingPositionsTable).where(eq(stakingPositionsTable.userId, userId));

  const spotValue = wallets.reduce((sum, w) => sum + parseFloat(w.available ?? "0") + parseFloat(w.locked ?? "0"), 0);
  const earnValue = earn.filter(e => e.status === "active").reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const stakingValue = staking.filter(s => s.status === "active").reduce((sum, s) => sum + parseFloat(s.amount), 0);

  res.json({
    overview: latest,
    allocation: { spot: spotValue, earn: earnValue, staking: stakingValue, futures: 0, margin: 0 },
    totalValue: spotValue + earnValue + stakingValue,
    wallets,
  });
});

router.get("/history", async (req: AuthRequest, res) => {
  const history = await db.select().from(portfolioStatisticsTable)
    .where(eq(portfolioStatisticsTable.userId, req.userId!))
    .orderBy(desc(portfolioStatisticsTable.snapshotDate)).limit(90);
  res.json({ history });
});

export default router;
