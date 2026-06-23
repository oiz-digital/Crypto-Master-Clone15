import { Router } from "express";
import { db } from "@workspace/db";
import { stakingProductsTable, stakingPositionsTable } from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();

router.get("/products", async (req, res) => {
  const products = await db.select().from(stakingProductsTable)
    .where(eq(stakingProductsTable.isActive, true))
    .orderBy(desc(stakingProductsTable.apy));
  res.json({ products });
});

router.use(requireAuth as any);

router.get("/positions", async (req: AuthRequest, res) => {
  const positions = await db.select().from(stakingPositionsTable)
    .where(eq(stakingPositionsTable.userId, req.userId!))
    .orderBy(desc(stakingPositionsTable.createdAt));
  res.json({ positions });
});

router.post("/stake", async (req: AuthRequest, res) => {
  const body = z.object({ productId: z.string().uuid(), amount: z.string() }).parse(req.body);
  const [product] = await db.select().from(stakingProductsTable).where(eq(stakingProductsTable.id, body.productId));
  if (!product || !product.isActive) return void res.status(404).json({ error: "Product not found or inactive" });

  const maturityDate = product.durationDays
    ? new Date(Date.now() + product.durationDays * 86400000) : null;

  const [pos] = await db.insert(stakingPositionsTable).values({
    userId: req.userId!, productId: body.productId, amount: body.amount,
    maturityDate: maturityDate ?? undefined,
  }).returning();

  await db.update(stakingProductsTable)
    .set({ totalStaked: (parseFloat(product.totalStaked ?? "0") + parseFloat(body.amount)).toFixed(8), updatedAt: new Date() })
    .where(eq(stakingProductsTable.id, body.productId));

  res.json({ position: pos });
});

router.post("/unstake/:id", async (req: AuthRequest, res) => {
  const [pos] = await db.select().from(stakingPositionsTable)
    .where(and(eq(stakingPositionsTable.id, req.params.id), eq(stakingPositionsTable.userId, req.userId!)));
  if (!pos) return void res.status(404).json({ error: "Position not found" });

  const [updated] = await db.update(stakingPositionsTable)
    .set({ status: "unstaked", redeemedAt: new Date(), updatedAt: new Date() })
    .where(eq(stakingPositionsTable.id, req.params.id)).returning();
  res.json({ position: updated });
});

export default router;
