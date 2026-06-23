import { Router } from "express";
import { db } from "@workspace/db";
import { priceAlertsTable } from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();
router.use(requireAuth as any);

router.get("/", async (req: AuthRequest, res) => {
  const alerts = await db.select().from(priceAlertsTable)
    .where(eq(priceAlertsTable.userId, req.userId!))
    .orderBy(desc(priceAlertsTable.createdAt));
  res.json({ alerts });
});

router.post("/", async (req: AuthRequest, res) => {
  const body = z.object({
    symbol: z.string(),
    alertType: z.enum(["price_above", "price_below", "volume_spike", "liquidation", "funding", "position"]),
    condition: z.enum(["above", "below", "spike"]),
    targetValue: z.string().optional(),
    channels: z.array(z.string()).default(["browser"]),
    isRepeating: z.boolean().default(false),
  }).parse(req.body);

  const [alert] = await db.insert(priceAlertsTable).values({
    userId: req.userId!, ...body, channels: body.channels,
  }).returning();
  res.json({ alert });
});

router.delete("/:id", async (req: AuthRequest, res) => {
  await db.update(priceAlertsTable).set({ isActive: false, updatedAt: new Date() })
    .where(and(eq(priceAlertsTable.id, req.params.id), eq(priceAlertsTable.userId, req.userId!)));
  res.json({ success: true });
});

export default router;
