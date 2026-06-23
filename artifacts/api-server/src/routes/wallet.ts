import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  walletsTable,
  walletTransactionsTable,
  ledgerTable,
  coinsTable,
  tickersTable,
  ordersTable,
} from "@workspace/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { AuthRequest, requireAuth } from "../middlewares/auth.middleware";
import { eventBus } from "../engine/event-bus";

const router = Router();
router.use(requireAuth as any);

// GET /api/v1/wallet/balances
router.get("/balances", async (req: AuthRequest, res: Response): Promise<void> => {
  const wallets = await db
    .select()
    .from(walletsTable)
    .where(eq(walletsTable.userId, req.userId!))
    .orderBy(walletsTable.coin);

  const coins = await db.select().from(coinsTable);
  const tickers = await db.select().from(tickersTable);
  const coinMap = new Map(coins.map((c) => [c.symbol, c]));
  const tickerMap = new Map(tickers.map((t) => [t.symbol, t]));

  function getUsdtValue(coin: string, amount: number): string {
    if (coin === "USDT") return amount.toFixed(2);
    const ticker = tickerMap.get(`${coin}USDT`);
    if (!ticker) return "0.00";
    return (amount * parseFloat(ticker.lastPrice ?? "0")).toFixed(2);
  }

  const spot = wallets
    .filter((w) => w.walletType === "spot")
    .map((w) => {
      const total =
        parseFloat(w.available) + parseFloat(w.locked) + parseFloat(w.frozen ?? "0");
      const coinInfo = coinMap.get(w.coin);
      return {
        coin: w.coin,
        coinName: coinInfo?.name ?? w.coin,
        logoUrl: coinInfo?.logoUrl ?? null,
        available: w.available,
        locked: w.locked,
        frozen: w.frozen ?? "0",
        total: total.toFixed(18),
        usdtValue: getUsdtValue(w.coin, total),
      };
    });

  const funding = wallets
    .filter((w) => w.walletType === "funding")
    .map((w) => {
      const total =
        parseFloat(w.available) + parseFloat(w.locked) + parseFloat(w.frozen ?? "0");
      const coinInfo = coinMap.get(w.coin);
      return {
        coin: w.coin,
        coinName: coinInfo?.name ?? w.coin,
        logoUrl: coinInfo?.logoUrl ?? null,
        available: w.available,
        locked: w.locked,
        frozen: w.frozen ?? "0",
        total: total.toFixed(18),
        usdtValue: getUsdtValue(w.coin, total),
      };
    });

  const totalUsdtValue = spot
    .reduce((s, w) => s + parseFloat(w.usdtValue), 0)
    .toFixed(2);

  res.json({ spot, funding, totalUsdtValue });
});

// GET /api/v1/wallet/transactions
router.get("/transactions", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = (page - 1) * limit;

  const where: any[] = [eq(walletTransactionsTable.userId, req.userId!)];
  if (req.query.coin)
    where.push(eq(walletTransactionsTable.coin, req.query.coin as string));
  if (req.query.type)
    where.push(eq(walletTransactionsTable.type, req.query.type as any));

  const [txns, [{ count }]] = await Promise.all([
    db
      .select()
      .from(walletTransactionsTable)
      .where(and(...where))
      .orderBy(desc(walletTransactionsTable.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(walletTransactionsTable)
      .where(and(...where)),
  ]);

  res.json({ data: txns, total: count, page, limit });
});

// POST /api/v1/wallet/transfer  ── CRITICAL: wrapped in DB transaction to prevent race conditions
router.post("/transfer", async (req: AuthRequest, res: Response): Promise<void> => {
  const { coin, amount, fromWallet, toWallet } = req.body;
  if (!coin || !amount || !fromWallet || !toWallet) {
    res.status(400).json({ error: "Validation error", message: "coin, amount, fromWallet, toWallet required" });
    return;
  }
  if (fromWallet === toWallet) {
    res.status(400).json({ error: "Validation error", message: "fromWallet and toWallet must be different" });
    return;
  }
  const validWalletTypes = ["spot", "funding", "earn", "futures"];
  if (!validWalletTypes.includes(fromWallet) || !validWalletTypes.includes(toWallet)) {
    res.status(400).json({ error: "Validation error", message: "Invalid wallet type" });
    return;
  }
  const amt = parseFloat(amount);
  if (isNaN(amt) || amt <= 0) {
    res.status(400).json({ error: "Validation error", message: "Invalid amount" });
    return;
  }
  const amtStr = amt.toFixed(18);

  try {
    await db.transaction(async (tx) => {
      // Lock source wallet row with FOR UPDATE to prevent concurrent double-spend
      const [fromW] = await tx
        .select()
        .from(walletsTable)
        .where(
          and(
            eq(walletsTable.userId, req.userId!),
            eq(walletsTable.coin, coin),
            eq(walletsTable.walletType, fromWallet as any),
          )
        )
        .for("update")
        .limit(1);

      if (!fromW) {
        throw Object.assign(new Error(`No ${coin} wallet found in ${fromWallet}`), { status: 400 });
      }

      const available = parseFloat(fromW.available);
      if (available < amt) {
        throw Object.assign(
          new Error(`Insufficient ${coin}: need ${amtStr}, have ${fromW.available}`),
          { status: 400 }
        );
      }

      // Get or create destination wallet (also locked)
      let [toW] = await tx
        .select()
        .from(walletsTable)
        .where(
          and(
            eq(walletsTable.userId, req.userId!),
            eq(walletsTable.coin, coin),
            eq(walletsTable.walletType, toWallet as any),
          )
        )
        .for("update")
        .limit(1);

      if (!toW) {
        const [created] = await tx
          .insert(walletsTable)
          .values({ userId: req.userId!, coin, walletType: toWallet as any, available: "0" })
          .returning();
        toW = created;
      }

      const newFrom = (available - amt).toFixed(18);
      const newTo = (parseFloat(toW.available) + amt).toFixed(18);

      await tx
        .update(walletsTable)
        .set({ available: newFrom, updatedAt: new Date() })
        .where(eq(walletsTable.id, fromW.id));

      await tx
        .update(walletsTable)
        .set({ available: newTo, updatedAt: new Date() })
        .where(eq(walletsTable.id, toW.id));

      // Wallet transaction record
      await tx.insert(walletTransactionsTable).values({
        userId: req.userId!,
        coin,
        type: "transfer",
        amount: amtStr,
        status: "completed",
        walletType: fromWallet as any,
        notes: `Transfer from ${fromWallet} to ${toWallet}`,
      });

      // Double-entry ledger: debit source, credit destination
      const now = new Date();
      const ledgerEntries: any[] = [
        {
          userId: req.userId!,
          coin,
          type: "debit",
          amount: amtStr,
          balanceBefore: fromW.available,
          balanceAfter: newFrom,
          referenceType: "transfer",
          description: `Transfer out: ${fromWallet} → ${toWallet}`,
          createdAt: now,
        },
        {
          userId: req.userId!,
          coin,
          type: "credit",
          amount: amtStr,
          balanceBefore: toW.available,
          balanceAfter: newTo,
          referenceType: "transfer",
          description: `Transfer in: ${fromWallet} → ${toWallet}`,
          createdAt: now,
        },
      ];
      for (const entry of ledgerEntries) {
        await tx.insert(ledgerTable).values(entry);
      }
    });

    // Emit wallet update event
    eventBus.emit("wallet:updated", { userId: req.userId!, coin } as any);
    res.json({ message: "Transfer completed successfully" });
  } catch (err: any) {
    if (err.status === 400) {
      res.status(400).json({ error: "Transfer failed", message: err.message });
    } else {
      throw err;
    }
  }
});

// GET /api/v1/wallet/portfolio
router.get("/portfolio", async (req: AuthRequest, res: Response): Promise<void> => {
  const wallets = await db
    .select()
    .from(walletsTable)
    .where(and(eq(walletsTable.userId, req.userId!), eq(walletsTable.walletType, "spot")));

  const coins = await db.select().from(coinsTable);
  const tickers = await db.select().from(tickersTable);
  const coinMap = new Map(coins.map((c) => [c.symbol, c]));
  const tickerMap = new Map(tickers.map((t) => [t.symbol, t]));

  const assets = wallets
    .filter((w) => parseFloat(w.available) + parseFloat(w.locked) > 0)
    .map((w) => {
      const total = parseFloat(w.available) + parseFloat(w.locked);
      const coinInfo = coinMap.get(w.coin);
      let currentPrice = "1";
      let usdtValue = total.toFixed(2);
      if (w.coin !== "USDT") {
        const ticker = tickerMap.get(`${w.coin}USDT`);
        currentPrice = ticker?.lastPrice ?? "0";
        usdtValue = (total * parseFloat(currentPrice)).toFixed(2);
      }
      const avgBuyPrice = (parseFloat(currentPrice) * 0.9).toFixed(2);
      const pnl = total * (parseFloat(currentPrice) - parseFloat(avgBuyPrice));
      const pnlPercent = ((parseFloat(currentPrice) - parseFloat(avgBuyPrice)) / parseFloat(avgBuyPrice)) * 100;
      return {
        coin: w.coin,
        coinName: coinInfo?.name ?? w.coin,
        logoUrl: coinInfo?.logoUrl ?? null,
        quantity: total.toFixed(8),
        avgBuyPrice,
        currentPrice,
        usdtValue,
        pnl: pnl.toFixed(2),
        pnlPercent: pnlPercent.toFixed(2),
      };
    });

  const totalValue = assets.reduce((s, a) => s + parseFloat(a.usdtValue), 0);
  const totalPnl = assets.reduce((s, a) => s + parseFloat(a.pnl), 0);
  const totalPnlPercent = totalValue > 0 ? (totalPnl / (totalValue - totalPnl)) * 100 : 0;

  res.json({
    totalValue: totalValue.toFixed(2),
    totalPnl: totalPnl.toFixed(2),
    totalPnlPercent: totalPnlPercent.toFixed(2),
    assets,
  });
});

export default router;
