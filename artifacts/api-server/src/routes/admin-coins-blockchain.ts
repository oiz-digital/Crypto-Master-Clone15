/**
 * /api/v1/admin/coin — admin coin management (blockchain side).
 * Manages coin details, network assignments, and listing review.
 */
import { Router } from "express";
import { db } from "@workspace/db";
import {
  coinsTable, coinDetailsTable, coinNetworksTable, blockchainNetworksTable,
  listingRequestsTable,
} from "@workspace/db";
import { eq, and, isNull, desc, asc } from "drizzle-orm";
import { requireAuth, requireAdmin, AuthRequest } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();
router.use(requireAuth, requireAdmin);

// GET /api/v1/admin/coin — all coins with details
router.get("/", async (req, res) => {
  try {
    const coins = await db
      .select({
        id: coinsTable.id,
        symbol: coinsTable.symbol,
        name: coinsTable.name,
        logoUrl: coinsTable.logoUrl,
        isActive: coinsTable.isActive,
        description: coinDetailsTable.description,
        website: coinDetailsTable.website,
        isVisible: coinDetailsTable.isVisible,
        isDepositEnabled: coinDetailsTable.isDepositEnabled,
        isWithdrawalEnabled: coinDetailsTable.isWithdrawalEnabled,
        isTradingEnabled: coinDetailsTable.isTradingEnabled,
        tags: coinDetailsTable.tags,
        categories: coinDetailsTable.categories,
      })
      .from(coinsTable)
      .leftJoin(coinDetailsTable, eq(coinDetailsTable.coinSymbol, coinsTable.symbol))
      .orderBy(asc(coinsTable.symbol));
    res.json({ coins });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch coins" });
  }
});

// POST /api/v1/admin/coin — create coin
router.post("/", async (req, res) => {
  try {
    const { details, ...coinData } = req.body;
    const [coin] = await db.insert(coinsTable).values(coinData).returning();
    let coinDetails = null;
    if (details) {
      [coinDetails] = await db.insert(coinDetailsTable).values({ ...details, coinSymbol: coin.symbol }).returning();
    }
    res.status(201).json({ coin, details: coinDetails });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to create coin" });
  }
});

// PUT /api/v1/admin/coin/:symbol — update coin
router.put("/:symbol", async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const { details, id, createdAt, updatedAt, ...coinData } = req.body;

    const [coin] = await db.update(coinsTable)
      .set({ ...coinData, updatedAt: new Date() })
      .where(eq(coinsTable.symbol, symbol))
      .returning();
    if (!coin) return void res.status(404).json({ error: "Coin not found" });

    let coinDetails = null;
    if (details) {
      const [existing] = await db.select().from(coinDetailsTable).where(eq(coinDetailsTable.coinSymbol, symbol));
      if (existing) {
        [coinDetails] = await db.update(coinDetailsTable)
          .set({ ...details, updatedAt: new Date() })
          .where(eq(coinDetailsTable.coinSymbol, symbol))
          .returning();
      } else {
        [coinDetails] = await db.insert(coinDetailsTable)
          .values({ ...details, coinSymbol: symbol })
          .returning();
      }
    }
    res.json({ coin, details: coinDetails });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to update coin" });
  }
});

// DELETE /api/v1/admin/coin/:symbol — soft delete
router.delete("/:symbol", async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    await db.update(coinsTable).set({ isActive: false, updatedAt: new Date() }).where(eq(coinsTable.symbol, symbol));
    await db.update(coinDetailsTable).set({ deletedAt: new Date() }).where(eq(coinDetailsTable.coinSymbol, symbol));
    res.json({ message: "Coin disabled" });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to disable coin" });
  }
});

// GET /api/v1/admin/coin/:symbol/networks — coin's supported networks
router.get("/:symbol/networks", async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const networks = await db.select({
      id: coinNetworksTable.id,
      contractAddress: coinNetworksTable.contractAddress,
      tokenStandard: coinNetworksTable.tokenStandard,
      decimals: coinNetworksTable.decimals,
      depositMinAmount: coinNetworksTable.depositMinAmount,
      depositFee: coinNetworksTable.depositFee,
      withdrawalMinAmount: coinNetworksTable.withdrawalMinAmount,
      withdrawalMaxAmount: coinNetworksTable.withdrawalMaxAmount,
      withdrawalFee: coinNetworksTable.withdrawalFee,
      withdrawalFeeType: coinNetworksTable.withdrawalFeeType,
      isActive: coinNetworksTable.isActive,
      isDepositEnabled: coinNetworksTable.isDepositEnabled,
      isWithdrawalEnabled: coinNetworksTable.isWithdrawalEnabled,
      networkSlug: blockchainNetworksTable.slug,
      networkName: blockchainNetworksTable.displayName,
      networkType: blockchainNetworksTable.networkType,
    })
      .from(coinNetworksTable)
      .innerJoin(blockchainNetworksTable, eq(blockchainNetworksTable.id, coinNetworksTable.networkId))
      .where(and(eq(coinNetworksTable.coinSymbol, symbol), isNull(coinNetworksTable.deletedAt)));
    res.json({ networks });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch coin networks" });
  }
});

// POST /api/v1/admin/coin/:symbol/networks — assign network to coin
router.post("/:symbol/networks", async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const [coinNet] = await db.insert(coinNetworksTable)
      .values({ ...req.body, coinSymbol: symbol })
      .returning();
    res.status(201).json({ coinNetwork: coinNet });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to assign network" });
  }
});

// PUT /api/v1/admin/coin/:symbol/networks/:id — update coin network
router.put("/:symbol/networks/:id", async (req, res) => {
  try {
    const { id, coinSymbol, createdAt, deletedAt, ...updates } = req.body;
    const [coinNet] = await db.update(coinNetworksTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(coinNetworksTable.id, req.params.id), isNull(coinNetworksTable.deletedAt)))
      .returning();
    if (!coinNet) return void res.status(404).json({ error: "Coin network not found" });
    res.json({ coinNetwork: coinNet });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to update coin network" });
  }
});

// ─── Listing management ──────────────────────────────────────────────────────

// GET /api/v1/admin/coin/listings — all listing requests
router.get("/listings", async (req, res) => {
  try {
    const status = req.query.status as string | undefined;
    const requests = await db.select()
      .from(listingRequestsTable)
      .where(status ? eq(listingRequestsTable.status, status as any) : undefined)
      .orderBy(desc(listingRequestsTable.createdAt));
    res.json({ requests });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch listing requests" });
  }
});

const reviewSchema = z.object({
  action: z.enum(["approve", "reject"]),
  reviewNotes: z.string().max(1000).optional(),
  rejectionReason: z.string().max(500).optional(),
});

// POST /api/v1/admin/coin/listings/:id/review — approve or reject
router.post("/listings/:id/review", async (req, res) => {
  try {
    const adminId = (req as any).userId;
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: "Validation error", details: parsed.error.issues });

    const [request] = await db.select().from(listingRequestsTable).where(eq(listingRequestsTable.id, req.params.id));
    if (!request) return void res.status(404).json({ error: "Listing request not found" });

    const newStatus = parsed.data.action === "approve" ? "approved" : "rejected";
    const [updated] = await db.update(listingRequestsTable).set({
      status: newStatus,
      reviewNotes: parsed.data.reviewNotes,
      rejectionReason: parsed.data.rejectionReason,
      reviewedBy: adminId,
      reviewedAt: new Date(),
      updatedAt: new Date(),
    }).where(eq(listingRequestsTable.id, req.params.id)).returning();

    res.json({ request: updated, message: `Listing ${newStatus}` });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to review listing" });
  }
});

export default router;
