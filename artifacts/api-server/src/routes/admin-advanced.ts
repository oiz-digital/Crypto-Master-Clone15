/**
 * Admin: Advanced Trading Control Center
 * Manages futures, margin, earn, staking, copy-trading, AI, launchpad, P2P, OTC, VIP, institution, sub-accounts
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  futuresPositionsTable, fundingRatesTable,
  marginAccountsTable, borrowHistoryTable,
  masterTradersTable, copySubscriptionsTable,
  aiStrategiesTable, aiSubscriptionsTable,
  earnProductsTable, earnSubscriptionsTable,
  stakingProductsTable, stakingPositionsTable,
  launchpadProjectsTable, launchpadSubscriptionsTable,
  p2pAdsTable, p2pOrdersTable,
  otcOrdersTable, userVipTable,
  institutionAccountsTable, subAccountsTable,
  priceAlertsTable, vipLevelsTable,
  usersTable, auditLogsTable,
} from "@workspace/db/schema";
import { eq, desc, asc, count, and, sql } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();
router.use(requireAdmin as any);

async function audit(p: { userId?: string; action: string; entity: string; entityId?: string; after?: object; ip?: string }) {
  await db.insert(auditLogsTable).values({
    userId: p.userId, action: p.action, entity: p.entity,
    entityId: p.entityId as any, after: p.after as any,
    ipAddress: p.ip, severity: "info",
  }).catch(() => {});
}

// ─── Dashboard Summary ────────────────────────────────────────────────────────
router.get("/dashboard", async (req, res) => {
  const [futCount] = await db.select({ count: count() }).from(futuresPositionsTable).where(eq(futuresPositionsTable.status, "open"));
  const [margCount] = await db.select({ count: count() }).from(marginAccountsTable);
  const [earnCount] = await db.select({ count: count() }).from(earnSubscriptionsTable).where(eq(earnSubscriptionsTable.status, "active"));
  const [stakeCount] = await db.select({ count: count() }).from(stakingPositionsTable).where(eq(stakingPositionsTable.status, "active"));
  const [copyCount] = await db.select({ count: count() }).from(copySubscriptionsTable).where(eq(copySubscriptionsTable.status, "active"));
  const [aiCount] = await db.select({ count: count() }).from(aiSubscriptionsTable).where(eq(aiSubscriptionsTable.status, "active"));
  const [p2pCount] = await db.select({ count: count() }).from(p2pOrdersTable);
  const [otcCount] = await db.select({ count: count() }).from(otcOrdersTable);
  const [launchCount] = await db.select({ count: count() }).from(launchpadProjectsTable);
  const [masterCount] = await db.select({ count: count() }).from(masterTradersTable);
  res.json({
    futures: { openPositions: futCount.count },
    margin: { accounts: margCount.count },
    earn: { activeSubscriptions: earnCount.count },
    staking: { activePositions: stakeCount.count },
    copy: { activeFollowers: copyCount.count, masters: masterCount.count },
    ai: { activeSubscriptions: aiCount.count },
    p2p: { totalOrders: p2pCount.count },
    otc: { totalOrders: otcCount.count },
    launchpad: { projects: launchCount.count },
  });
});

// ─── Futures Admin ────────────────────────────────────────────────────────────
router.get("/futures/positions", async (req, res) => {
  const positions = await db.select().from(futuresPositionsTable).orderBy(desc(futuresPositionsTable.createdAt)).limit(100);
  res.json({ positions });
});

router.post("/futures/funding-rate", async (req, res) => {
  const body = z.object({ symbol: z.string(), rate: z.string(), markPrice: z.string().optional(), indexPrice: z.string().optional() }).parse(req.body);
  const [rate] = await db.insert(fundingRatesTable).values({ ...body, fundingTime: new Date() }).returning();
  res.json({ rate });
});

// ─── Earn Products Admin ──────────────────────────────────────────────────────
router.get("/earn/products", async (req, res) => {
  const products = await db.select().from(earnProductsTable).orderBy(desc(earnProductsTable.createdAt));
  res.json({ products });
});

router.post("/earn/products", async (req: AuthRequest, res) => {
  const body = z.object({
    name: z.string(), coin: z.string(), productType: z.enum(["flexible", "fixed"]),
    apy: z.string(), minAmount: z.string().default("0"), maxAmount: z.string().optional(),
    durationDays: z.number().optional(), quota: z.string().optional(),
    autoRenew: z.boolean().default(false), earlyRedemptionPenalty: z.string().default("0"),
  }).parse(req.body);
  const [product] = await db.insert(earnProductsTable).values(body).returning();
  await audit({ userId: req.userId, action: "create", entity: "earn_product", entityId: product.id, after: body });
  res.json({ product });
});

router.patch("/earn/products/:id", async (req: AuthRequest, res) => {
  const body = z.object({
    apy: z.string().optional(), isActive: z.boolean().optional(),
    maxAmount: z.string().optional(), quota: z.string().optional(),
  }).parse(req.body);
  const [updated] = await db.update(earnProductsTable).set({ ...body, updatedAt: new Date() })
    .where(eq(earnProductsTable.id, req.params.id)).returning();
  res.json({ product: updated });
});

router.delete("/earn/products/:id", async (req: AuthRequest, res) => {
  await db.update(earnProductsTable).set({ deletedAt: new Date(), isActive: false }).where(eq(earnProductsTable.id, req.params.id));
  res.json({ success: true });
});

// ─── Staking Products Admin ───────────────────────────────────────────────────
router.get("/staking/products", async (req, res) => {
  const products = await db.select().from(stakingProductsTable).orderBy(desc(stakingProductsTable.createdAt));
  res.json({ products });
});

router.post("/staking/products", async (req: AuthRequest, res) => {
  const body = z.object({
    name: z.string(), coin: z.string(), stakingType: z.enum(["flexible", "locked"]),
    apy: z.string(), minAmount: z.string().default("0"), maxAmount: z.string().optional(),
    durationDays: z.number().optional(), earlyRedemptionAllowed: z.boolean().default(false),
    earlyRedemptionPenalty: z.string().default("0"),
  }).parse(req.body);
  const [product] = await db.insert(stakingProductsTable).values(body).returning();
  res.json({ product });
});

router.patch("/staking/products/:id", async (req: AuthRequest, res) => {
  const body = z.object({ apy: z.string().optional(), isActive: z.boolean().optional() }).parse(req.body);
  const [updated] = await db.update(stakingProductsTable).set({ ...body, updatedAt: new Date() })
    .where(eq(stakingProductsTable.id, req.params.id)).returning();
  res.json({ product: updated });
});

// ─── AI Strategies Admin ──────────────────────────────────────────────────────
router.get("/ai/strategies", async (req, res) => {
  const strategies = await db.select().from(aiStrategiesTable).orderBy(desc(aiStrategiesTable.createdAt));
  res.json({ strategies });
});

router.post("/ai/strategies", async (req: AuthRequest, res) => {
  const body = z.object({
    name: z.string(), description: z.string().optional(),
    riskLevel: z.enum(["low", "medium", "high"]).default("medium"),
    winRate: z.string().default("0"), monthlyReturn: z.string().default("0"),
    maxDrawdown: z.string().default("0"), minInvestment: z.string().default("100"),
    maxInvestment: z.string().optional(), subscriptionFee: z.string().default("0"),
    performanceFee: z.string().default("20"), supportedPairs: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(), isSimulation: z.boolean().default(false),
  }).parse(req.body);
  const [s] = await db.insert(aiStrategiesTable).values({ ...body, supportedPairs: body.supportedPairs ?? [], tags: body.tags ?? [] }).returning();
  res.json({ strategy: s });
});

router.patch("/ai/strategies/:id", async (req: AuthRequest, res) => {
  const body = z.object({ isActive: z.boolean().optional(), winRate: z.string().optional(), monthlyReturn: z.string().optional() }).parse(req.body);
  const [updated] = await db.update(aiStrategiesTable).set({ ...body, updatedAt: new Date() })
    .where(eq(aiStrategiesTable.id, req.params.id)).returning();
  res.json({ strategy: updated });
});

// ─── Launchpad Admin ──────────────────────────────────────────────────────────
router.get("/launchpad/projects", async (req, res) => {
  const projects = await db.select().from(launchpadProjectsTable).orderBy(desc(launchpadProjectsTable.createdAt));
  res.json({ projects });
});

router.post("/launchpad/projects", async (req: AuthRequest, res) => {
  const body = z.object({
    name: z.string(), symbol: z.string(), description: z.string().optional(),
    logoUrl: z.string().optional(), websiteUrl: z.string().optional(), whitepaperUrl: z.string().optional(),
    totalSupply: z.string().optional(), saleSupply: z.string().optional(),
    tokenPrice: z.string(), quoteCoin: z.string().default("USDT"),
    hardCap: z.string().optional(), softCap: z.string().optional(),
    minAllocation: z.string().optional(), maxAllocation: z.string().optional(),
    whitelistEnabled: z.boolean().default(false), status: z.string().default("upcoming"),
    startAt: z.string().optional(), endAt: z.string().optional(), claimAt: z.string().optional(),
  }).parse(req.body);
  const [p] = await db.insert(launchpadProjectsTable).values({
    ...body,
    startAt: body.startAt ? new Date(body.startAt) : undefined,
    endAt: body.endAt ? new Date(body.endAt) : undefined,
    claimAt: body.claimAt ? new Date(body.claimAt) : undefined,
  }).returning();
  res.json({ project: p });
});

router.patch("/launchpad/projects/:id", async (req: AuthRequest, res) => {
  const body = z.object({ status: z.string().optional(), raisedAmount: z.string().optional() }).parse(req.body);
  const [updated] = await db.update(launchpadProjectsTable).set({ ...body, updatedAt: new Date() })
    .where(eq(launchpadProjectsTable.id, req.params.id)).returning();
  res.json({ project: updated });
});

// ─── P2P Admin ────────────────────────────────────────────────────────────────
router.get("/p2p/ads", async (req, res) => {
  const ads = await db.select().from(p2pAdsTable).orderBy(desc(p2pAdsTable.createdAt)).limit(100);
  res.json({ ads });
});

router.get("/p2p/orders", async (req, res) => {
  const orders = await db.select().from(p2pOrdersTable).orderBy(desc(p2pOrdersTable.createdAt)).limit(100);
  res.json({ orders });
});

router.patch("/p2p/orders/:id/resolve", async (req: AuthRequest, res) => {
  const body = z.object({ resolution: z.enum(["completed", "cancelled"]) }).parse(req.body);
  const [updated] = await db.update(p2pOrdersTable)
    .set({ status: body.resolution, updatedAt: new Date() })
    .where(eq(p2pOrdersTable.id, req.params.id)).returning();
  res.json({ order: updated });
});

// ─── OTC Admin ────────────────────────────────────────────────────────────────
router.get("/otc/orders", async (req, res) => {
  const orders = await db.select().from(otcOrdersTable).orderBy(desc(otcOrdersTable.createdAt)).limit(100);
  res.json({ orders });
});

router.patch("/otc/orders/:id/quote", async (req: AuthRequest, res) => {
  const body = z.object({ quotedPrice: z.string(), totalValue: z.string() }).parse(req.body);
  const [updated] = await db.update(otcOrdersTable)
    .set({ ...body, status: "quoted", quoteExpiresAt: new Date(Date.now() + 5 * 60000), updatedAt: new Date() })
    .where(eq(otcOrdersTable.id, req.params.id)).returning();
  res.json({ order: updated });
});

router.patch("/otc/orders/:id/settle", async (req: AuthRequest, res) => {
  const [updated] = await db.update(otcOrdersTable)
    .set({ status: "settled", settledAt: new Date(), updatedAt: new Date() })
    .where(eq(otcOrdersTable.id, req.params.id)).returning();
  res.json({ order: updated });
});

// ─── Master Traders Admin ─────────────────────────────────────────────────────
router.get("/copy/masters", async (req, res) => {
  const masters = await db.select().from(masterTradersTable).orderBy(asc(masterTradersTable.rank));
  res.json({ masters });
});

router.patch("/copy/masters/:id", async (req: AuthRequest, res) => {
  const body = z.object({
    isVerified: z.boolean().optional(), isActive: z.boolean().optional(),
    rank: z.number().optional(), commissionRate: z.string().optional(),
  }).parse(req.body);
  const [updated] = await db.update(masterTradersTable).set({ ...body, updatedAt: new Date() })
    .where(eq(masterTradersTable.id, req.params.id)).returning();
  res.json({ master: updated });
});

// ─── Institution Admin ────────────────────────────────────────────────────────
router.get("/institutions", async (req, res) => {
  const institutions = await db.select().from(institutionAccountsTable).orderBy(desc(institutionAccountsTable.createdAt));
  res.json({ institutions });
});

router.patch("/institutions/:id", async (req: AuthRequest, res) => {
  const body = z.object({
    kycStatus: z.enum(["pending", "approved", "rejected"]).optional(),
    tierLevel: z.enum(["standard", "premium", "vip"]).optional(),
    maxSubAccounts: z.number().optional(), apiKeyLimit: z.number().optional(),
    notes: z.string().optional(),
  }).parse(req.body);
  const update: any = { ...body, updatedAt: new Date() };
  if (body.kycStatus === "approved") update.approvedAt = new Date();
  const [updated] = await db.update(institutionAccountsTable).set(update)
    .where(eq(institutionAccountsTable.id, req.params.id)).returning();
  res.json({ institution: updated });
});

// ─── VIP Admin ────────────────────────────────────────────────────────────────
router.get("/vip/users", async (req, res) => {
  const vips = await db.select().from(userVipTable).where(sql`${userVipTable.vipLevel} > 0`).orderBy(desc(userVipTable.vipLevel)).limit(100);
  res.json({ vips });
});

router.patch("/vip/users/:userId", async (req: AuthRequest, res) => {
  const body = z.object({ vipLevel: z.number().min(0).max(9) }).parse(req.body);
  const existing = await db.select().from(userVipTable).where(eq(userVipTable.userId, req.params.userId));
  if (existing.length === 0) {
    const [created] = await db.insert(userVipTable).values({ userId: req.params.userId, ...body, upgradeAt: new Date() }).returning();
    return void res.json({ vip: created });
  }
  const [updated] = await db.update(userVipTable).set({ ...body, upgradeAt: new Date(), updatedAt: new Date() })
    .where(eq(userVipTable.userId, req.params.userId)).returning();
  res.json({ vip: updated });
});

// ─── Alerts Admin ─────────────────────────────────────────────────────────────
router.get("/alerts", async (req, res) => {
  const alerts = await db.select().from(priceAlertsTable).where(eq(priceAlertsTable.isActive, true)).limit(200);
  res.json({ alerts });
});

export default router;
