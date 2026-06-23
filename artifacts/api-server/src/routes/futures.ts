import { Router } from "express";
import { db } from "@workspace/db";
import { futuresPositionsTable, fundingRatesTable } from "@workspace/db/schema";
import { eq, desc, and, asc } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();
router.use(requireAuth as any);

// GET /api/v1/futures/positions
router.get("/positions", async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const positions = await db.select().from(futuresPositionsTable)
    .where(and(eq(futuresPositionsTable.userId, userId), eq(futuresPositionsTable.status, "open")))
    .orderBy(desc(futuresPositionsTable.createdAt));
  res.json({ positions });
});

// POST /api/v1/futures/positions
router.post("/positions", async (req: AuthRequest, res) => {
  const schema = z.object({
    symbol: z.string(),
    side: z.enum(["long", "short"]),
    marginType: z.enum(["cross", "isolated"]).default("cross"),
    positionMode: z.enum(["one_way", "hedge"]).default("one_way"),
    leverage: z.number().int().min(1).max(125).default(10),
    size: z.string(),
    entryPrice: z.string(),
    margin: z.string(),
  });
  const body = schema.parse(req.body);
  const userId = req.userId!;

  const liqMultiplier = body.side === "long" ? (1 - 1 / body.leverage * 0.8) : (1 + 1 / body.leverage * 0.8);
  const liquidationPrice = (parseFloat(body.entryPrice) * liqMultiplier).toFixed(8);
  const initialMargin = (parseFloat(body.margin)).toFixed(8);
  const maintenanceMargin = (parseFloat(body.margin) * 0.5).toFixed(8);

  const [pos] = await db.insert(futuresPositionsTable).values({
    userId, ...body, liquidationPrice, initialMargin, maintenanceMargin,
    size: body.size, leverage: body.leverage,
  }).returning();
  res.json({ position: pos });
});

// PATCH /api/v1/futures/positions/:id/close
router.patch("/positions/:id/close", async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const closePrice = parseFloat(req.body.closePrice ?? "0");
  const [pos] = await db.select().from(futuresPositionsTable)
    .where(and(eq(futuresPositionsTable.id, req.params.id), eq(futuresPositionsTable.userId, userId)));
  if (!pos) return void res.status(404).json({ error: "Position not found" });

  const size = parseFloat(pos.size);
  const entry = parseFloat(pos.entryPrice);
  const pnl = pos.side === "long" ? (closePrice - entry) * size : (entry - closePrice) * size;
  const [updated] = await db.update(futuresPositionsTable)
    .set({ status: "closed", realizedPnl: pnl.toFixed(8), markPrice: closePrice.toFixed(8), closedAt: new Date(), updatedAt: new Date() })
    .where(eq(futuresPositionsTable.id, req.params.id)).returning();
  res.json({ position: updated });
});

// GET /api/v1/futures/history
router.get("/history", async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const positions = await db.select().from(futuresPositionsTable)
    .where(eq(futuresPositionsTable.userId, userId))
    .orderBy(desc(futuresPositionsTable.createdAt)).limit(50);
  res.json({ positions });
});

// GET /api/v1/futures/funding-rates
router.get("/funding-rates", async (req, res) => {
  const rates = await db.select().from(fundingRatesTable)
    .orderBy(desc(fundingRatesTable.fundingTime)).limit(100);
  res.json({ rates });
});

export default router;
