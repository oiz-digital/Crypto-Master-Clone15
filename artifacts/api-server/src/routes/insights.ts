import { Router } from "express";
import { db } from "@workspace/db";
import { tickersTable } from "@workspace/db/schema";
import { desc, asc } from "drizzle-orm";

const router = Router();

router.get("/trending", async (req, res) => {
  const tickers = await db.select({
    symbol: tickersTable.symbol,
    lastPrice: tickersTable.lastPrice,
    priceChange: tickersTable.priceChange,
    priceChangePercent: tickersTable.priceChangePercent,
    volume: tickersTable.volume,
  }).from(tickersTable).orderBy(desc(tickersTable.priceChangePercent)).limit(10);
  res.json({ trending: tickers });
});

router.get("/hot-coins", async (req, res) => {
  const tickers = await db.select({
    symbol: tickersTable.symbol,
    lastPrice: tickersTable.lastPrice,
    priceChangePercent: tickersTable.priceChangePercent,
    volume: tickersTable.volume,
  }).from(tickersTable).orderBy(desc(tickersTable.volume)).limit(10);
  res.json({ hotCoins: tickers });
});

router.get("/sectors", async (req, res) => {
  const sectors = [
    { name: "DeFi", change: "+3.2%", coins: ["UNI", "AAVE", "COMP"] },
    { name: "Layer 1", change: "+1.8%", coins: ["ETH", "SOL", "AVAX"] },
    { name: "Layer 2", change: "+5.1%", coins: ["MATIC", "ARB", "OP"] },
    { name: "Meme", change: "-2.4%", coins: ["DOGE", "SHIB"] },
    { name: "AI", change: "+7.3%", coins: ["FET", "AGIX"] },
  ];
  res.json({ sectors });
});

router.get("/market-overview", async (req, res) => {
  const tickers = await db.select().from(tickersTable).limit(50);
  const sorted = [...tickers].sort((a, b) => parseFloat(b.priceChangePercent ?? "0") - parseFloat(a.priceChangePercent ?? "0"));
  const gainers = sorted.slice(0, 5);
  const losers = [...tickers].sort((a, b) => parseFloat(a.priceChangePercent ?? "0") - parseFloat(b.priceChangePercent ?? "0")).slice(0, 5);
  const totalVolume = tickers.reduce((sum, t) => sum + parseFloat(t.volume ?? "0"), 0);
  res.json({ gainers, losers, totalVolume, totalMarkets: tickers.length });
});

export default router;
