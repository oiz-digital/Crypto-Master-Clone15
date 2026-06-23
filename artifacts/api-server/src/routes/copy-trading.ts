import { Router } from "express";
import { db } from "@workspace/db";
import { masterTradersTable, copySubscriptionsTable } from "@workspace/db/schema";
import { eq, desc, asc, and } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();

router.get("/masters", async (req, res) => {
  const masters = await db.select().from(masterTradersTable)
    .where(eq(masterTradersTable.isActive, true))
    .orderBy(asc(masterTradersTable.rank));
  res.json({ masters });
});

router.get("/masters/:id", async (req, res) => {
  const [master] = await db.select().from(masterTradersTable).where(eq(masterTradersTable.id, req.params.id));
  if (!master) return void res.status(404).json({ error: "Trader not found" });
  res.json({ master });
});

router.use(requireAuth as any);

router.get("/subscriptions", async (req: AuthRequest, res) => {
  const subs = await db.select().from(copySubscriptionsTable)
    .where(eq(copySubscriptionsTable.followerId, req.userId!))
    .orderBy(desc(copySubscriptionsTable.createdAt));
  res.json({ subscriptions: subs });
});

router.post("/subscribe", async (req: AuthRequest, res) => {
  const body = z.object({
    masterId: z.string().uuid(),
    investAmount: z.string(),
    maxInvestment: z.string().optional(),
    takeProfitPercent: z.string().optional(),
    stopLossPercent: z.string().optional(),
  }).parse(req.body);

  const existing = await db.select().from(copySubscriptionsTable)
    .where(and(eq(copySubscriptionsTable.followerId, req.userId!), eq(copySubscriptionsTable.masterId, body.masterId)));
  if (existing.length > 0) return void res.status(409).json({ error: "Already following this trader" });

  const [sub] = await db.insert(copySubscriptionsTable).values({
    followerId: req.userId!, ...body,
  }).returning();
  res.json({ subscription: sub });
});

router.post("/stop/:id", async (req: AuthRequest, res) => {
  const [sub] = await db.select().from(copySubscriptionsTable)
    .where(and(eq(copySubscriptionsTable.id, req.params.id), eq(copySubscriptionsTable.followerId, req.userId!)));
  if (!sub) return void res.status(404).json({ error: "Subscription not found" });

  const [updated] = await db.update(copySubscriptionsTable)
    .set({ status: "stopped", stoppedAt: new Date(), updatedAt: new Date() })
    .where(eq(copySubscriptionsTable.id, req.params.id)).returning();
  res.json({ subscription: updated });
});

router.post("/register-as-master", async (req: AuthRequest, res) => {
  const body = z.object({
    displayName: z.string().min(2),
    bio: z.string().optional(),
    commissionRate: z.string().default("10"),
    minCopyAmount: z.string().default("100"),
    riskLevel: z.enum(["low", "medium", "high"]).default("medium"),
  }).parse(req.body);

  const exists = await db.select().from(masterTradersTable).where(eq(masterTradersTable.userId, req.userId!));
  if (exists.length > 0) return void res.status(409).json({ error: "Already registered as master trader" });

  const [master] = await db.insert(masterTradersTable).values({
    userId: req.userId!, ...body,
  }).returning();
  res.json({ master });
});

export default router;
