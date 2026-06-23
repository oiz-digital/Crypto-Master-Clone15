import { Router } from "express";
import { db } from "@workspace/db";
import { aiStrategiesTable, aiSubscriptionsTable } from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();

router.get("/strategies", async (req, res) => {
  const strategies = await db.select().from(aiStrategiesTable)
    .where(eq(aiStrategiesTable.isActive, true))
    .orderBy(desc(aiStrategiesTable.monthlyReturn));
  res.json({ strategies });
});

router.get("/strategies/:id", async (req, res) => {
  const [s] = await db.select().from(aiStrategiesTable).where(eq(aiStrategiesTable.id, req.params.id));
  if (!s) return void res.status(404).json({ error: "Strategy not found" });
  res.json({ strategy: s });
});

router.use(requireAuth as any);

router.get("/subscriptions", async (req: AuthRequest, res) => {
  const subs = await db.select().from(aiSubscriptionsTable)
    .where(eq(aiSubscriptionsTable.userId, req.userId!))
    .orderBy(desc(aiSubscriptionsTable.createdAt));
  res.json({ subscriptions: subs });
});

router.post("/subscribe", async (req: AuthRequest, res) => {
  const body = z.object({
    strategyId: z.string().uuid(),
    investAmount: z.string(),
    portfolioAllocation: z.string().optional(),
  }).parse(req.body);

  const [strategy] = await db.select().from(aiStrategiesTable).where(eq(aiStrategiesTable.id, body.strategyId));
  if (!strategy || !strategy.isActive) return void res.status(404).json({ error: "Strategy not found or inactive" });

  const existing = await db.select().from(aiSubscriptionsTable)
    .where(and(eq(aiSubscriptionsTable.userId, req.userId!), eq(aiSubscriptionsTable.strategyId, body.strategyId), eq(aiSubscriptionsTable.status, "active")));
  if (existing.length > 0) return void res.status(409).json({ error: "Already subscribed to this strategy" });

  const [sub] = await db.insert(aiSubscriptionsTable).values({
    userId: req.userId!, ...body,
  }).returning();
  res.json({ subscription: sub });
});

router.post("/unsubscribe/:id", async (req: AuthRequest, res) => {
  const [updated] = await db.update(aiSubscriptionsTable)
    .set({ status: "stopped", stoppedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(aiSubscriptionsTable.id, req.params.id), eq(aiSubscriptionsTable.userId, req.userId!))).returning();
  if (!updated) return void res.status(404).json({ error: "Subscription not found" });
  res.json({ subscription: updated });
});

export default router;
