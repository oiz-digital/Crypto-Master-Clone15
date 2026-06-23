import { Router } from "express";
import { db } from "@workspace/db";
import { earnProductsTable, earnSubscriptionsTable } from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();

// GET /api/v1/earn/products
router.get("/products", async (req, res) => {
  const products = await db.select().from(earnProductsTable)
    .where(eq(earnProductsTable.isActive, true))
    .orderBy(desc(earnProductsTable.apy));
  res.json({ products });
});

router.use(requireAuth as any);

// GET /api/v1/earn/subscriptions
router.get("/subscriptions", async (req: AuthRequest, res) => {
  const subs = await db.select().from(earnSubscriptionsTable)
    .where(eq(earnSubscriptionsTable.userId, req.userId!))
    .orderBy(desc(earnSubscriptionsTable.createdAt));
  res.json({ subscriptions: subs });
});

// POST /api/v1/earn/subscribe
router.post("/subscribe", async (req: AuthRequest, res) => {
  const body = z.object({
    productId: z.string().uuid(),
    amount: z.string(),
    autoRenew: z.boolean().default(false),
  }).parse(req.body);

  const [product] = await db.select().from(earnProductsTable).where(eq(earnProductsTable.id, body.productId));
  if (!product || !product.isActive) return void res.status(404).json({ error: "Product not found or inactive" });

  const maturityDate = product.durationDays
    ? new Date(Date.now() + product.durationDays * 86400000) : null;

  const [sub] = await db.insert(earnSubscriptionsTable).values({
    userId: req.userId!, productId: body.productId,
    amount: body.amount, autoRenew: body.autoRenew,
    maturityDate: maturityDate ?? undefined,
  }).returning();
  res.json({ subscription: sub });
});

// POST /api/v1/earn/redeem/:id
router.post("/redeem/:id", async (req: AuthRequest, res) => {
  const [sub] = await db.select().from(earnSubscriptionsTable)
    .where(and(eq(earnSubscriptionsTable.id, req.params.id), eq(earnSubscriptionsTable.userId, req.userId!)));
  if (!sub) return void res.status(404).json({ error: "Subscription not found" });

  const [updated] = await db.update(earnSubscriptionsTable)
    .set({ status: "redeemed", redeemedAt: new Date(), updatedAt: new Date() })
    .where(eq(earnSubscriptionsTable.id, req.params.id)).returning();
  res.json({ subscription: updated });
});

export default router;
