import { Router } from "express";
import { db } from "@workspace/db";
import { otcOrdersTable } from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();
router.use(requireAuth as any);

router.get("/orders", async (req: AuthRequest, res) => {
  const orders = await db.select().from(otcOrdersTable)
    .where(eq(otcOrdersTable.userId, req.userId!))
    .orderBy(desc(otcOrdersTable.createdAt)).limit(50);
  res.json({ orders });
});

router.post("/rfq", async (req: AuthRequest, res) => {
  const body = z.object({
    side: z.enum(["buy", "sell"]),
    baseCoin: z.string(),
    quoteCoin: z.string().default("USDT"),
    quantity: z.string(),
    notes: z.string().optional(),
  }).parse(req.body);

  const quoteExpiresAt = new Date(Date.now() + 5 * 60000); // 5 min expiry
  const [order] = await db.insert(otcOrdersTable).values({
    userId: req.userId!, ...body, quoteExpiresAt,
  }).returning();
  res.json({ order, message: "RFQ submitted. Our desk will contact you with a price within 5 minutes." });
});

router.post("/accept/:id", async (req: AuthRequest, res) => {
  const [order] = await db.select().from(otcOrdersTable)
    .where(and(eq(otcOrdersTable.id, req.params.id), eq(otcOrdersTable.userId, req.userId!)));
  if (!order || order.status !== "quoted") return void res.status(400).json({ error: "Order not available" });

  const [updated] = await db.update(otcOrdersTable)
    .set({ status: "accepted", updatedAt: new Date() })
    .where(eq(otcOrdersTable.id, req.params.id)).returning();
  res.json({ order: updated });
});

export default router;
