import { Router } from "express";
import { db } from "@workspace/db";
import { p2pAdsTable, p2pOrdersTable } from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();

router.get("/ads", async (req, res) => {
  const { coin, adType, fiat } = req.query as Record<string, string>;
  const ads = await db.select().from(p2pAdsTable).where(eq(p2pAdsTable.isActive, true)).orderBy(desc(p2pAdsTable.createdAt));
  const filtered = ads.filter(a =>
    (!coin || a.coin === coin) &&
    (!adType || a.adType === adType) &&
    (!fiat || a.fiatCurrency === fiat)
  );
  res.json({ ads: filtered });
});

router.get("/ads/:id", async (req, res) => {
  const [ad] = await db.select().from(p2pAdsTable).where(eq(p2pAdsTable.id, req.params.id));
  if (!ad) return void res.status(404).json({ error: "Ad not found" });
  res.json({ ad });
});

router.use(requireAuth as any);

router.post("/ads", async (req: AuthRequest, res) => {
  const body = z.object({
    adType: z.enum(["buy", "sell"]),
    coin: z.string(),
    fiatCurrency: z.string().default("USD"),
    price: z.string(),
    priceType: z.enum(["fixed", "floating"]).default("fixed"),
    floatingPercent: z.string().optional(),
    minAmount: z.string(),
    maxAmount: z.string(),
    availableAmount: z.string(),
    paymentMethods: z.array(z.string()).optional(),
    paymentWindow: z.number().default(15),
    terms: z.string().optional(),
  }).parse(req.body);

  const [ad] = await db.insert(p2pAdsTable).values({ userId: req.userId!, ...body, paymentMethods: body.paymentMethods ?? [] }).returning();
  res.json({ ad });
});

router.post("/orders", async (req: AuthRequest, res) => {
  const body = z.object({
    adId: z.string().uuid(),
    cryptoAmount: z.string(),
    paymentMethod: z.string().optional(),
  }).parse(req.body);

  const [ad] = await db.select().from(p2pAdsTable).where(eq(p2pAdsTable.id, body.adId));
  if (!ad || !ad.isActive) return void res.status(404).json({ error: "Ad not found" });

  const fiatAmount = (parseFloat(body.cryptoAmount) * parseFloat(ad.price)).toFixed(2);
  const buyerId = ad.adType === "sell" ? req.userId! : ad.userId;
  const sellerId = ad.adType === "sell" ? ad.userId : req.userId!;
  const paymentDeadline = new Date(Date.now() + (ad.paymentWindow ?? 15) * 60000);

  const [order] = await db.insert(p2pOrdersTable).values({
    adId: body.adId, buyerId, sellerId,
    coin: ad.coin, fiatCurrency: ad.fiatCurrency, price: ad.price,
    cryptoAmount: body.cryptoAmount, fiatAmount,
    paymentMethod: body.paymentMethod, paymentDeadline,
  }).returning();
  res.json({ order });
});

router.get("/orders", async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const orders = await db.select().from(p2pOrdersTable)
    .where(eq(p2pOrdersTable.buyerId, userId))
    .orderBy(desc(p2pOrdersTable.createdAt)).limit(50);
  res.json({ orders });
});

router.patch("/orders/:id/paid", async (req: AuthRequest, res) => {
  const [o] = await db.update(p2pOrdersTable)
    .set({ status: "paid", paidAt: new Date(), updatedAt: new Date() })
    .where(and(eq(p2pOrdersTable.id, req.params.id), eq(p2pOrdersTable.buyerId, req.userId!)))
    .returning();
  if (!o) return void res.status(404).json({ error: "Order not found" });
  res.json({ order: o });
});

router.patch("/orders/:id/release", async (req: AuthRequest, res) => {
  const [o] = await db.update(p2pOrdersTable)
    .set({ status: "completed", releasedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(p2pOrdersTable.id, req.params.id), eq(p2pOrdersTable.sellerId, req.userId!)))
    .returning();
  if (!o) return void res.status(404).json({ error: "Order not found" });
  res.json({ order: o });
});

export default router;
