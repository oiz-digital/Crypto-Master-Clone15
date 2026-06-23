/**
 * /api/v1/coins — enhanced coin listing with blockchain metadata.
 * Augments the basic market coin list with network support, deposit/withdrawal
 * fees, and extended coin details.
 */
import { Router } from "express";
import { db } from "@workspace/db";
import {
  coinsTable, coinDetailsTable, coinNetworksTable, blockchainNetworksTable
} from "@workspace/db";
import { eq, and, isNull, asc } from "drizzle-orm";

const router = Router();

// GET /api/v1/coins — all active coins with their supported networks
router.get("/", async (req, res) => {
  try {
    const coins = await db
      .select({
        id: coinsTable.id,
        symbol: coinsTable.symbol,
        name: coinsTable.name,
        logoUrl: coinsTable.logoUrl,
        isActive: coinsTable.isActive,
        isBase: coinsTable.isBase,
        isQuote: coinsTable.isQuote,
        minWithdrawal: coinsTable.minWithdrawal,
        withdrawalFee: coinsTable.withdrawalFee,
        // extended details (may be null)
        description: coinDetailsTable.description,
        bannerUrl: coinDetailsTable.bannerUrl,
        website: coinDetailsTable.website,
        whitepaper: coinDetailsTable.whitepaper,
        precision: coinDetailsTable.precision,
        decimals: coinDetailsTable.decimals,
        tags: coinDetailsTable.tags,
        categories: coinDetailsTable.categories,
        isVisible: coinDetailsTable.isVisible,
        isDepositEnabled: coinDetailsTable.isDepositEnabled,
        isWithdrawalEnabled: coinDetailsTable.isWithdrawalEnabled,
        isTradingEnabled: coinDetailsTable.isTradingEnabled,
      })
      .from(coinsTable)
      .leftJoin(coinDetailsTable, eq(coinDetailsTable.coinSymbol, coinsTable.symbol))
      .where(eq(coinsTable.isActive, true))
      .orderBy(asc(coinsTable.symbol));

    res.json({ coins });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch coins" });
  }
});

// GET /api/v1/coins/:symbol — single coin with supported networks
router.get("/:symbol", async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();

    const [coin] = await db
      .select()
      .from(coinsTable)
      .where(eq(coinsTable.symbol, symbol));
    if (!coin) return void res.status(404).json({ error: "Coin not found" });

    const [details] = await db
      .select()
      .from(coinDetailsTable)
      .where(eq(coinDetailsTable.coinSymbol, symbol));

    const networks = await db
      .select({
        coinNetworkId: coinNetworksTable.id,
        networkId: coinNetworksTable.networkId,
        contractAddress: coinNetworksTable.contractAddress,
        tokenStandard: coinNetworksTable.tokenStandard,
        decimals: coinNetworksTable.decimals,
        depositMinAmount: coinNetworksTable.depositMinAmount,
        depositFee: coinNetworksTable.depositFee,
        withdrawalMinAmount: coinNetworksTable.withdrawalMinAmount,
        withdrawalMaxAmount: coinNetworksTable.withdrawalMaxAmount,
        withdrawalFee: coinNetworksTable.withdrawalFee,
        withdrawalFeeType: coinNetworksTable.withdrawalFeeType,
        requiredConfirmations: coinNetworksTable.requiredConfirmations,
        isDepositEnabled: coinNetworksTable.isDepositEnabled,
        isWithdrawalEnabled: coinNetworksTable.isWithdrawalEnabled,
        // network info
        networkSlug: blockchainNetworksTable.slug,
        networkName: blockchainNetworksTable.displayName,
        networkType: blockchainNetworksTable.networkType,
        explorerUrl: blockchainNetworksTable.explorerUrl,
        nativeCurrency: blockchainNetworksTable.nativeCurrencySymbol,
        tagRequired: blockchainNetworksTable.tagRequired,
        tagName: blockchainNetworksTable.tagName,
        nodeStatus: blockchainNetworksTable.nodeStatus,
        isMaintenanceMode: blockchainNetworksTable.isMaintenanceMode,
      })
      .from(coinNetworksTable)
      .innerJoin(blockchainNetworksTable, eq(blockchainNetworksTable.id, coinNetworksTable.networkId))
      .where(
        and(
          eq(coinNetworksTable.coinSymbol, symbol),
          eq(coinNetworksTable.isActive, true),
          isNull(coinNetworksTable.deletedAt),
          eq(blockchainNetworksTable.isActive, true),
        )
      );

    res.json({ coin: { ...coin, details: details ?? null, networks } });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch coin" });
  }
});

export default router;
