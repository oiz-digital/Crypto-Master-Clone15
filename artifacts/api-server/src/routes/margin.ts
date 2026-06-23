import { Router } from "express";
import { db } from "@workspace/db";
import { marginAccountsTable, borrowHistoryTable, repaymentHistoryTable } from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();
router.use(requireAuth as any);

// GET /api/v1/margin/accounts
router.get("/accounts", async (req: AuthRequest, res) => {
  const accounts = await db.select().from(marginAccountsTable)
    .where(eq(marginAccountsTable.userId, req.userId!))
    .orderBy(desc(marginAccountsTable.createdAt));
  res.json({ accounts });
});

// POST /api/v1/margin/borrow
router.post("/borrow", async (req: AuthRequest, res) => {
  const body = z.object({ coin: z.string(), amount: z.string(), marginType: z.enum(["cross", "isolated"]).default("cross") }).parse(req.body);
  const userId = req.userId!;
  const interestRate = "0.0001"; // 0.01% daily

  const existing = await db.select().from(marginAccountsTable)
    .where(and(eq(marginAccountsTable.userId, userId), eq(marginAccountsTable.coin, body.coin), eq(marginAccountsTable.marginType, body.marginType)));

  if (existing.length === 0) {
    await db.insert(marginAccountsTable).values({
      userId, coin: body.coin, marginType: body.marginType,
      totalAsset: body.amount, borrowed: body.amount, netAsset: "0",
    });
  } else {
    const prev = parseFloat(existing[0].borrowed);
    const add = parseFloat(body.amount);
    await db.update(marginAccountsTable).set({
      borrowed: (prev + add).toFixed(8), updatedAt: new Date(),
    }).where(eq(marginAccountsTable.id, existing[0].id));
  }

  const [borrow] = await db.insert(borrowHistoryTable).values({
    userId, coin: body.coin, amount: body.amount, interestRate,
  }).returning();
  res.json({ borrow });
});

// POST /api/v1/margin/repay
router.post("/repay", async (req: AuthRequest, res) => {
  const body = z.object({ borrowId: z.string().uuid(), principalAmount: z.string(), interestAmount: z.string().default("0") }).parse(req.body);
  const userId = req.userId!;

  const [borrow] = await db.select().from(borrowHistoryTable).where(eq(borrowHistoryTable.id, body.borrowId));
  if (!borrow || borrow.userId !== userId) return void res.status(404).json({ error: "Borrow record not found" });

  const [repayment] = await db.insert(repaymentHistoryTable).values({
    userId, borrowId: body.borrowId, coin: borrow.coin,
    principalRepaid: body.principalAmount, interestRepaid: body.interestAmount,
  }).returning();

  const repaid = parseFloat(borrow.repaidAmount ?? "0") + parseFloat(body.principalAmount);
  const total = parseFloat(borrow.amount);
  const status = repaid >= total ? "repaid" : "active";
  await db.update(borrowHistoryTable).set({
    repaidAmount: repaid.toFixed(8), status, repaidAt: status === "repaid" ? new Date() : undefined, updatedAt: new Date(),
  }).where(eq(borrowHistoryTable.id, body.borrowId));

  res.json({ repayment });
});

// GET /api/v1/margin/borrow-history
router.get("/borrow-history", async (req: AuthRequest, res) => {
  const records = await db.select().from(borrowHistoryTable)
    .where(eq(borrowHistoryTable.userId, req.userId!))
    .orderBy(desc(borrowHistoryTable.createdAt)).limit(50);
  res.json({ records });
});

export default router;
