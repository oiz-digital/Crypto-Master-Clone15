/**
 * Admin: Finance Engine & Revenue Dashboard
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { exchangeFinanceTable, ledgerTable, walletTransactionsTable, usersTable, auditLogsTable, depositRequestsTable, withdrawalRequestsTable } from "@workspace/db/schema";
import { eq, desc, gte, lte, and, sql, sum } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

function dateRange(from?: string, to?: string) {
  const conds: any[] = [];
  if (from) conds.push(gte(exchangeFinanceTable.date, from));
  if (to) conds.push(lte(exchangeFinanceTable.date, to));
  return conds;
}

// ─── Finance Dashboard ────────────────────────────────────────────────────────

router.get("/dashboard", async (req: AuthRequest, res: Response): Promise<void> => {
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 7) + "-01";
  const yearStart = today.slice(0, 4) + "-01-01";

  const [todayRow] = await db.select().from(exchangeFinanceTable).where(eq(exchangeFinanceTable.date, today)).limit(1);
  const [monthRows] = await db.select({
    tradingFee: sum(exchangeFinanceTable.tradingFeeRevenue),
    withdrawalFee: sum(exchangeFinanceTable.withdrawalFeeRevenue),
    depositFee: sum(exchangeFinanceTable.depositFeeRevenue),
    totalRevenue: sum(exchangeFinanceTable.totalRevenue),
    netRevenue: sum(exchangeFinanceTable.netRevenue),
    tradingVolume: sum(exchangeFinanceTable.tradingVolumeUsdt),
    tradeCount: sum(exchangeFinanceTable.tradeCount),
    newUsers: sum(exchangeFinanceTable.newUsers),
  }).from(exchangeFinanceTable).where(gte(exchangeFinanceTable.date, monthStart));

  const [yearRows] = await db.select({
    totalRevenue: sum(exchangeFinanceTable.totalRevenue),
    netRevenue: sum(exchangeFinanceTable.netRevenue),
    tradingVolume: sum(exchangeFinanceTable.tradingVolumeUsdt),
  }).from(exchangeFinanceTable).where(gte(exchangeFinanceTable.date, yearStart));

  // Pending queue sizes
  const [pendingDeposits] = await db.select({ count: sql<number>`count(*)::int` })
    .from(depositRequestsTable).where(eq(depositRequestsTable.status, "pending"));
  const [pendingWithdrawals] = await db.select({ count: sql<number>`count(*)::int` })
    .from(withdrawalRequestsTable).where(eq(withdrawalRequestsTable.status, "pending"));
  const [awaitingApproval] = await db.select({ count: sql<number>`count(*)::int` })
    .from(withdrawalRequestsTable).where(eq(withdrawalRequestsTable.status, "admin_review"));

  res.json({
    today: todayRow ?? null,
    month: monthRows,
    year: yearRows,
    queues: {
      pendingDeposits: pendingDeposits?.count ?? 0,
      pendingWithdrawals: pendingWithdrawals?.count ?? 0,
      awaitingApproval: awaitingApproval?.count ?? 0,
    },
  });
});

// ─── Revenue Chart ────────────────────────────────────────────────────────────

router.get("/revenue", async (req: AuthRequest, res: Response): Promise<void> => {
  const { from, to, coin = "USDT" } = req.query as Record<string, string>;
  const limit = Math.min(parseInt(req.query.limit as string) || 30, 90);

  const rows = await db.select().from(exchangeFinanceTable)
    .where(and(
      eq(exchangeFinanceTable.coin, coin),
      ...(from ? [gte(exchangeFinanceTable.date, from)] : []),
      ...(to ? [lte(exchangeFinanceTable.date, to)] : []),
    ))
    .orderBy(desc(exchangeFinanceTable.date))
    .limit(limit);

  res.json(rows.reverse());
});

// ─── Manual Finance Snapshot ──────────────────────────────────────────────────

router.post("/snapshot", async (req: AuthRequest, res: Response): Promise<void> => {
  const { date = new Date().toISOString().slice(0, 10), coin = "USDT" } = req.body;

  // Aggregate today's trading fees from ledger
  const [feeAgg] = await db.select({ total: sum(ledgerTable.fee) })
    .from(ledgerTable)
    .where(and(
      eq(ledgerTable.type, "fee" as any),
      gte(ledgerTable.createdAt, new Date(date + "T00:00:00Z")),
      lte(ledgerTable.createdAt, new Date(date + "T23:59:59Z")),
    ));

  const tradingFee = parseFloat(feeAgg?.total ?? "0") || 0;

  // Deposit/withdrawal counts
  const [depCount] = await db.select({ count: sql<number>`count(*)::int` })
    .from(depositRequestsTable)
    .where(gte(depositRequestsTable.createdAt, new Date(date + "T00:00:00Z")));
  const [wdCount] = await db.select({ count: sql<number>`count(*)::int` })
    .from(withdrawalRequestsTable)
    .where(gte(withdrawalRequestsTable.createdAt, new Date(date + "T00:00:00Z")));
  const [newUsersCount] = await db.select({ count: sql<number>`count(*)::int` })
    .from(usersTable)
    .where(gte(usersTable.createdAt, new Date(date + "T00:00:00Z")));

  const totalRevenue = tradingFee;
  const netRevenue = totalRevenue;

  await db.insert(exchangeFinanceTable).values({
    date, coin,
    tradingFeeRevenue: tradingFee.toFixed(8),
    totalRevenue: totalRevenue.toFixed(8),
    netRevenue: netRevenue.toFixed(8),
    depositCount: depCount?.count ?? 0,
    withdrawalCount: wdCount?.count ?? 0,
    newUsers: newUsersCount?.count ?? 0,
  }).onConflictDoUpdate({
    target: [exchangeFinanceTable.date, exchangeFinanceTable.coin],
    set: {
      tradingFeeRevenue: tradingFee.toFixed(8),
      totalRevenue: totalRevenue.toFixed(8),
      netRevenue: netRevenue.toFixed(8),
      depositCount: depCount?.count ?? 0,
      withdrawalCount: wdCount?.count ?? 0,
      newUsers: newUsersCount?.count ?? 0,
      updatedAt: new Date(),
    },
  });

  const [row] = await db.select().from(exchangeFinanceTable)
    .where(and(eq(exchangeFinanceTable.date, date), eq(exchangeFinanceTable.coin, coin))).limit(1);

  res.json(row);
});

// ─── Ledger Report ────────────────────────────────────────────────────────────

router.get("/ledger", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
  const { type, coin, entryType } = req.query as Record<string, string>;
  const conds: any[] = [];
  if (type) conds.push(eq(ledgerTable.type, type as any));
  if (coin) conds.push(eq(ledgerTable.coin, coin.toUpperCase()));
  if (entryType) conds.push(eq(ledgerTable.entryType, entryType));

  const rows = await db.select({
    ledger: ledgerTable,
    email: usersTable.email,
  }).from(ledgerTable)
    .leftJoin(usersTable, eq(ledgerTable.userId, usersTable.id))
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(desc(ledgerTable.createdAt))
    .limit(limit).offset((page - 1) * limit);

  res.json({ data: rows, page, limit });
});

// ─── Fee Revenue Summary ──────────────────────────────────────────────────────

router.get("/fees", async (req: AuthRequest, res: Response): Promise<void> => {
  const { from, to } = req.query as Record<string, string>;
  const conds: any[] = [eq(ledgerTable.type, "fee" as any)];
  if (from) conds.push(gte(ledgerTable.createdAt, new Date(from)));
  if (to) conds.push(lte(ledgerTable.createdAt, new Date(to)));

  const rows = await db.select({
    coin: ledgerTable.coin,
    total: sum(ledgerTable.fee),
    count: sql<number>`count(*)::int`,
  }).from(ledgerTable)
    .where(and(...conds))
    .groupBy(ledgerTable.coin)
    .orderBy(desc(sum(ledgerTable.fee)));

  res.json(rows);
});

export default router;
