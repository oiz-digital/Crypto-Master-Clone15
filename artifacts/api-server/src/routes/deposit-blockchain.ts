/**
 * /api/v1/deposit — deposit management for users.
 * Generates/returns deposit addresses, tracks deposit history.
 */
import { Router } from "express";
import { db } from "@workspace/db";
import {
  depositRequestsTable, walletAddressesTable, blockchainNetworksTable,
  coinNetworksTable, blockConfirmationsTable, blockchainLogsTable, coinsTable,
} from "@workspace/db";
import { eq, and, desc, isNull, asc } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { generateDepositAddress } from "../blockchain/utils/address";
import { z } from "zod";

const router = Router();
router.use(requireAuth);

// GET /api/v1/deposit/address/:coin/:network — get or generate a deposit address
router.get("/address/:coin/:network", async (req, res) => {
  try {
    const userId = (req as any).userId as string;
    const coin = req.params.coin.toUpperCase();
    const networkSlug = req.params.network.toLowerCase();

    // Validate coin exists
    const [coinRow] = await db.select().from(coinsTable).where(eq(coinsTable.symbol, coin));
    if (!coinRow || !coinRow.isActive) {
      return void res.status(404).json({ error: "Coin not found or inactive" });
    }

    // Validate network
    const [network] = await db
      .select()
      .from(blockchainNetworksTable)
      .where(and(eq(blockchainNetworksTable.slug, networkSlug), isNull(blockchainNetworksTable.deletedAt)));
    if (!network || !network.isActive || network.isMaintenanceMode) {
      return void res.status(404).json({ error: "Network not found, disabled, or in maintenance" });
    }

    // Check coin is supported on this network
    const [coinNet] = await db
      .select()
      .from(coinNetworksTable)
      .where(and(
        eq(coinNetworksTable.coinSymbol, coin),
        eq(coinNetworksTable.networkId, network.id),
        eq(coinNetworksTable.isActive, true),
        eq(coinNetworksTable.isDepositEnabled, true),
        isNull(coinNetworksTable.deletedAt),
      ));
    if (!coinNet) {
      return void res.status(400).json({ error: "Coin deposits not supported on this network" });
    }

    // Look for existing active deposit address
    const [existing] = await db
      .select()
      .from(walletAddressesTable)
      .where(and(
        eq(walletAddressesTable.userId, userId),
        eq(walletAddressesTable.networkId, network.id),
        eq(walletAddressesTable.coinSymbol, coin),
        eq(walletAddressesTable.addressType, "deposit"),
        eq(walletAddressesTable.isActive, true),
        isNull(walletAddressesTable.deletedAt),
      ))
      .orderBy(desc(walletAddressesTable.createdAt))
      .limit(1);

    if (existing) {
      return void res.json({
        address: existing.address,
        tag: existing.tag,
        network: {
          slug: network.slug,
          name: network.displayName,
          requiredConfirmations: coinNet.requiredConfirmations ?? network.requiredConfirmations,
          tagRequired: network.tagRequired,
          tagName: network.tagName,
          explorerUrl: network.explorerUrl,
        },
        coinNetwork: {
          depositMinAmount: coinNet.depositMinAmount,
          depositFee: coinNet.depositFee,
        },
        isNew: false,
      });
    }

    // Count existing addresses to pick an HD index
    const [countRow] = await db
      .select({ count: walletAddressesTable.id })
      .from(walletAddressesTable)
      .where(and(
        eq(walletAddressesTable.networkId, network.id),
        eq(walletAddressesTable.addressType, "deposit"),
      ));
    const index = Object.values(countRow ?? {}).length;

    // Generate new address via gateway
    const generated = await generateDepositAddress(network.slug, network.rpcUrl, index);

    // Store the address
    const [saved] = await db.insert(walletAddressesTable).values({
      userId,
      networkId: network.id,
      coinSymbol: coin,
      address: generated.address || "PENDING",
      tag: generated.tag,
      hdPath: generated.hdPath,
      addressType: "deposit",
      isActive: true,
    }).returning();

    // Audit log
    await db.insert(blockchainLogsTable).values({
      networkId: network.id,
      level: "info",
      category: "deposit",
      message: `Deposit address generated for user ${userId} coin ${coin}`,
      referenceId: saved.id,
      referenceType: "wallet_address",
    });

    res.json({
      address: saved.address,
      tag: saved.tag,
      network: {
        slug: network.slug,
        name: network.displayName,
        requiredConfirmations: coinNet.requiredConfirmations ?? network.requiredConfirmations,
        tagRequired: network.tagRequired,
        tagName: network.tagName,
        explorerUrl: network.explorerUrl,
      },
      coinNetwork: {
        depositMinAmount: coinNet.depositMinAmount,
        depositFee: coinNet.depositFee,
      },
      isNew: true,
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to get deposit address" });
  }
});

// GET /api/v1/deposit/history — user deposit history
router.get("/history", async (req, res) => {
  try {
    const userId = (req as any).userId as string;
    const limit = Math.min(parseInt(String(req.query.limit ?? "50")), 200);
    const offset = parseInt(String(req.query.offset ?? "0"));

    const deposits = await db
      .select()
      .from(depositRequestsTable)
      .where(eq(depositRequestsTable.userId, userId))
      .orderBy(desc(depositRequestsTable.createdAt))
      .limit(limit)
      .offset(offset);

    res.json({ deposits, limit, offset });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch deposit history" });
  }
});

// GET /api/v1/deposit/:id — single deposit
router.get("/:id", async (req, res) => {
  try {
    const userId = (req as any).userId as string;
    const [deposit] = await db
      .select()
      .from(depositRequestsTable)
      .where(and(eq(depositRequestsTable.id, req.params.id), eq(depositRequestsTable.userId, userId)));

    if (!deposit) return void res.status(404).json({ error: "Deposit not found" });

    // Fetch confirmation info if txHash exists
    let confirmation = null;
    if (deposit.txHash) {
      const [conf] = await db
        .select()
        .from(blockConfirmationsTable)
        .where(eq(blockConfirmationsTable.depositId, deposit.id));
      confirmation = conf ?? null;
    }

    res.json({ deposit, confirmation });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch deposit" });
  }
});

export default router;
