/**
 * Admin: Business Intelligence + Advanced Analytics Dashboard
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  businessMetricsTable, analyticsReportsTable,
  usersTable, ordersTable, tradesTable,
  walletsTable, depositRequestsTable, withdrawalRequestsTable,
  tickersTable,
} from "@workspace/db/schema";
import { eq, gte, lte, desc, sql, and, isNull, count as countFn } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

// GET /api/v1/admin/bi/summary — executive KPI summary
router.get("/summary", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [{ totalUsers }] = await db.select({ totalUsers: sql<number>`count(*)` })
      .from(usersTable).where(isNull(usersTable.deletedAt));

    const yesterday = new Date(Date.now() - 86400000);
    const [{ newUsersToday }] = await db.select({ newUsersToday: sql<number>`count(*)` })
      .from(usersTable).where(and(isNull(usersTable.deletedAt), gte(usersTable.createdAt, yesterday)));

    const [{ totalTrades }] = await db.select({ totalTrades: sql<number>`count(*)` })
      .from(tradesTable).where(gte(tradesTable.executedAt, yesterday));

    const [{ totalVolume }] = await db.select({ totalVolume: sql<string>`coalesce(sum(quantity::numeric * price::numeric), 0)` })
      .from(tradesTable).where(gte(tradesTable.executedAt, yesterday));

    const [{ openOrders }] = await db.select({ openOrders: sql<number>`count(*)` })
      .from(ordersTable).where(eq(ordersTable.status, "open"));

    const [{ pendingDeposits }] = await db.select({ pendingDeposits: sql<number>`count(*)` })
      .from(depositRequestsTable).where(eq(depositRequestsTable.status, "pending"));

    const [{ pendingWithdrawals }] = await db.select({ pendingWithdrawals: sql<number>`count(*)` })
      .from(withdrawalRequestsTable).where(eq(withdrawalRequestsTable.status, "pending"));

    const [{ activeUsers }] = await db.select({ activeUsers: sql<number>`count(*)` })
      .from(usersTable).where(and(
        isNull(usersTable.deletedAt),
        eq(usersTable.status, "active"),
        gte(usersTable.lastLoginAt, new Date(Date.now() - 7 * 86400000))
      ));

    const kycStats = await db.select({
      kycStatus: usersTable.kycStatus,
      count: sql<number>`count(*)`,
    }).from(usersTable)
      .where(isNull(usersTable.deletedAt))
      .groupBy(usersTable.kycStatus);

    const countryStats = await db.select({
      country: usersTable.country,
      count: sql<number>`count(*)`,
    }).from(usersTable)
      .where(and(isNull(usersTable.deletedAt), sql`${usersTable.country} is not null`))
      .groupBy(usersTable.country)
      .orderBy(desc(sql`count(*)`))
      .limit(10);

    res.json({
      totalUsers: Number(totalUsers),
      newUsersToday: Number(newUsersToday),
      activeUsers: Number(activeUsers),
      totalTrades24h: Number(totalTrades),
      totalVolume24h: totalVolume,
      openOrders: Number(openOrders),
      pendingDeposits: Number(pendingDeposits),
      pendingWithdrawals: Number(pendingWithdrawals),
      kycStats,
      topCountries: countryStats,
    });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch BI summary" });
  }
});

// GET /api/v1/admin/bi/metrics — historical daily metrics
router.get("/metrics", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const rows = await db.select().from(businessMetricsTable)
      .orderBy(desc(businessMetricsTable.date))
      .limit(days);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch metrics" });
  }
});

// POST /api/v1/admin/bi/metrics/snapshot — create today's snapshot
router.post("/metrics/snapshot", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = new Date().toISOString().split("T")[0];
    const yesterday = new Date(Date.now() - 86400000);

    const [{ newUsers }] = await db.select({ newUsers: sql<number>`count(*)` })
      .from(usersTable).where(and(isNull(usersTable.deletedAt), gte(usersTable.createdAt, yesterday)));

    const [{ activeUsers }] = await db.select({ activeUsers: sql<number>`count(*)` })
      .from(usersTable).where(and(
        isNull(usersTable.deletedAt), eq(usersTable.status, "active"),
        gte(usersTable.lastLoginAt, yesterday)
      ));

    const [{ totalTrades }] = await db.select({ totalTrades: sql<number>`count(*)` })
      .from(tradesTable).where(gte(tradesTable.executedAt, yesterday));

    const [{ tradingVolume }] = await db.select({ tradingVolume: sql<string>`coalesce(sum(quantity::numeric * price::numeric), 0)` })
      .from(tradesTable).where(gte(tradesTable.executedAt, yesterday));

    const [{ tradingFeeRevenue }] = await db.select({ tradingFeeRevenue: sql<string>`coalesce(sum(fee::numeric), 0)` })
      .from(tradesTable).where(gte(tradesTable.executedAt, yesterday));

    const [snapshot] = await db.insert(businessMetricsTable).values({
      date: today,
      newUsers: Number(newUsers),
      activeUsers: Number(activeUsers),
      totalTrades: Number(totalTrades),
      tradingVolume: tradingVolume || "0",
      tradingFeeRevenue: tradingFeeRevenue || "0",
      dailyRevenue: tradingFeeRevenue || "0",
    }).onConflictDoNothing().returning();

    res.json(snapshot || { message: "Snapshot already exists for today" });
  } catch (e) {
    res.status(500).json({ error: "Failed to create snapshot" });
  }
});

// GET /api/v1/admin/bi/trading-analytics — trading stats
router.get("/trading-analytics", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const days = parseInt(req.query.days as string) || 7;
    const since = new Date(Date.now() - days * 86400000);

    const volumeBySymbol = await db.select({
      symbol: tradesTable.symbol,
      tradeCount: sql<number>`count(*)`,
      volume: sql<string>`sum(quantity::numeric * price::numeric)`,
      avgPrice: sql<string>`avg(price::numeric)`,
    }).from(tradesTable)
      .where(gte(tradesTable.executedAt, since))
      .groupBy(tradesTable.symbol)
      .orderBy(desc(sql`sum(quantity::numeric * price::numeric)`))
      .limit(20);

    const orderTypes = await db.select({
      type: ordersTable.type,
      count: sql<number>`count(*)`,
    }).from(ordersTable)
      .where(gte(ordersTable.createdAt, since))
      .groupBy(ordersTable.type);

    const orderStatuses = await db.select({
      status: ordersTable.status,
      count: sql<number>`count(*)`,
    }).from(ordersTable)
      .where(gte(ordersTable.createdAt, since))
      .groupBy(ordersTable.status);

    res.json({ volumeBySymbol, orderTypes, orderStatuses });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch trading analytics" });
  }
});

// GET /api/v1/admin/bi/user-analytics — user acquisition and retention
router.get("/user-analytics", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const days = parseInt(req.query.days as string) || 30;

    const registrationsByDay = await db.select({
      date: sql<string>`date_trunc('day', ${usersTable.createdAt})::date::text`,
      count: sql<number>`count(*)`,
    }).from(usersTable)
      .where(and(isNull(usersTable.deletedAt), gte(usersTable.createdAt, new Date(Date.now() - days * 86400000))))
      .groupBy(sql`date_trunc('day', ${usersTable.createdAt})`)
      .orderBy(sql`date_trunc('day', ${usersTable.createdAt})`);

    const roleBreakdown = await db.select({
      role: usersTable.role,
      count: sql<number>`count(*)`,
    }).from(usersTable).where(isNull(usersTable.deletedAt)).groupBy(usersTable.role);

    const statusBreakdown = await db.select({
      status: usersTable.status,
      count: sql<number>`count(*)`,
    }).from(usersTable).where(isNull(usersTable.deletedAt)).groupBy(usersTable.status);

    const languageBreakdown = await db.select({
      language: usersTable.language,
      count: sql<number>`count(*)`,
    }).from(usersTable).where(isNull(usersTable.deletedAt))
      .groupBy(usersTable.language)
      .orderBy(desc(sql`count(*)`))
      .limit(10);

    res.json({ registrationsByDay, roleBreakdown, statusBreakdown, languageBreakdown });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch user analytics" });
  }
});

// GET /api/v1/admin/bi/wallet-analytics — wallet and balance analytics
router.get("/wallet-analytics", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const balancesByCoin = await db.select({
      coin: walletsTable.coin,
      walletType: walletsTable.walletType,
      totalAvailable: sql<string>`sum(available::numeric)`,
      totalLocked: sql<string>`sum(locked::numeric)`,
      userCount: sql<number>`count(*)`,
    }).from(walletsTable)
      .groupBy(walletsTable.coin, walletsTable.walletType)
      .orderBy(desc(sql`sum(available::numeric)`))
      .limit(30);

    res.json({ balancesByCoin });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch wallet analytics" });
  }
});

// GET /api/v1/admin/bi/reports — list saved reports
router.get("/reports", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const reports = await db.select().from(analyticsReportsTable)
      .where(isNull(analyticsReportsTable.deletedAt))
      .orderBy(desc(analyticsReportsTable.createdAt));
    res.json(reports);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch reports" });
  }
});

// POST /api/v1/admin/bi/reports — create report
router.post("/reports", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, type = "custom", config = {}, isScheduled = false, scheduleExpression } = req.body;
    if (!name) { res.status(400).json({ error: "name required" }); return; }
    const [report] = await db.insert(analyticsReportsTable).values({
      name, description, type, config, isScheduled, scheduleExpression,
      createdById: req.userId,
    }).returning();
    res.status(201).json(report);
  } catch (e) {
    res.status(500).json({ error: "Failed to create report" });
  }
});

// DELETE /api/v1/admin/bi/reports/:id
router.delete("/reports/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.update(analyticsReportsTable)
      .set({ deletedAt: new Date() })
      .where(eq(analyticsReportsTable.id, req.params.id));
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to delete report" });
  }
});

export default router;
