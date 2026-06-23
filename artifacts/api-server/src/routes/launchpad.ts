import { Router } from "express";
import { db } from "@workspace/db";
import { launchpadProjectsTable, launchpadSubscriptionsTable } from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();

router.get("/projects", async (req, res) => {
  const projects = await db.select().from(launchpadProjectsTable)
    .orderBy(desc(launchpadProjectsTable.createdAt));
  res.json({ projects });
});

router.get("/projects/:id", async (req, res) => {
  const [p] = await db.select().from(launchpadProjectsTable).where(eq(launchpadProjectsTable.id, req.params.id));
  if (!p) return void res.status(404).json({ error: "Project not found" });
  res.json({ project: p });
});

router.use(requireAuth as any);

router.get("/my-subscriptions", async (req: AuthRequest, res) => {
  const subs = await db.select().from(launchpadSubscriptionsTable)
    .where(eq(launchpadSubscriptionsTable.userId, req.userId!))
    .orderBy(desc(launchpadSubscriptionsTable.createdAt));
  res.json({ subscriptions: subs });
});

router.post("/subscribe", async (req: AuthRequest, res) => {
  const body = z.object({ projectId: z.string().uuid(), amount: z.string() }).parse(req.body);
  const [project] = await db.select().from(launchpadProjectsTable).where(eq(launchpadProjectsTable.id, body.projectId));
  if (!project) return void res.status(404).json({ error: "Project not found" });
  if (!["whitelist", "sale"].includes(project.status)) return void res.status(400).json({ error: "Project is not open for subscription" });

  const existing = await db.select().from(launchpadSubscriptionsTable)
    .where(and(eq(launchpadSubscriptionsTable.userId, req.userId!), eq(launchpadSubscriptionsTable.projectId, body.projectId)));
  if (existing.length > 0) return void res.status(409).json({ error: "Already subscribed to this project" });

  const tokens = (parseFloat(body.amount) / parseFloat(project.tokenPrice)).toFixed(8);
  const [sub] = await db.insert(launchpadSubscriptionsTable).values({
    userId: req.userId!, projectId: body.projectId, amount: body.amount,
    tokenAllocation: tokens, status: "confirmed",
  }).returning();
  res.json({ subscription: sub });
});

router.post("/claim/:projectId", async (req: AuthRequest, res) => {
  const [sub] = await db.select().from(launchpadSubscriptionsTable)
    .where(and(eq(launchpadSubscriptionsTable.projectId, req.params.projectId), eq(launchpadSubscriptionsTable.userId, req.userId!)));
  if (!sub) return void res.status(404).json({ error: "Subscription not found" });
  if (sub.isClaimed) return void res.status(400).json({ error: "Already claimed" });

  const [updated] = await db.update(launchpadSubscriptionsTable)
    .set({ isClaimed: true, claimedAt: new Date(), status: "claimed", updatedAt: new Date() })
    .where(eq(launchpadSubscriptionsTable.id, sub.id)).returning();
  res.json({ subscription: updated });
});

export default router;
