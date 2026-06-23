import { Router } from "express";
import { db } from "@workspace/db";
import { masterTradersTable, usersTable, copySubscriptionsTable } from "@workspace/db/schema";
import { desc, eq, asc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  const { type = "profit" } = req.query as { type?: string };

  const traders = await db.select({
    id: masterTradersTable.id,
    displayName: masterTradersTable.displayName,
    winRate: masterTradersTable.winRate,
    totalPnl: masterTradersTable.totalPnl,
    monthlyReturn: masterTradersTable.monthlyReturn,
    maxDrawdown: masterTradersTable.maxDrawdown,
    followersCount: masterTradersTable.followersCount,
    aum: masterTradersTable.aum,
    riskLevel: masterTradersTable.riskLevel,
    rank: masterTradersTable.rank,
    isVerified: masterTradersTable.isVerified,
  }).from(masterTradersTable).where(eq(masterTradersTable.isActive, true))
    .orderBy(type === "followers" ? desc(masterTradersTable.followersCount) : desc(masterTradersTable.totalPnl))
    .limit(100);

  res.json({ traders, type });
});

export default router;
