/**
 * Admin: Withdrawal Management
 * Approval queue, security review, reject, approve, config.
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { withdrawalRequestsTable, walletsTable, ledgerTable, auditLogsTable, usersTable, exchangeSettingsTable } from "@workspace/db/schema";
import { eq, desc, and, sql, gte, lte, ilike, inArray } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";
import { settingsCache } from "../lib/settings-cache";

const router = Router();
router.use(requireAdmin as any);

async function logAudit(p: { userId?: string; action: string; entity: string; entityId?: string; before?: object; after?: object; meta?: object; ip?: string; severity?: string }) {
  await db.insert(auditLogsTable).values({
    userId: p.userId, action: p.action, entity: p.entity,
    entityId: p.entityId as any, before: p.before as any, after: p.after as any,
    meta: p.meta ? JSON.stringify(p.meta) : undefined, ipAddress: p.ip, severity: p.severity ?? "info",
  }).catch(() => {});
}

// ─── List Withdrawals ─────────────────────────────────────────────────────────

router.get("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const { status, coin, userId, from, to, requiresApproval } = req.query as Record<string, string>;

  const conds: any[] = [];
  if (status) conds.push(eq(withdrawalRequestsTable.status, status as any));
  if (coin) conds.push(eq(withdrawalRequestsTable.coin, coin.toUpperCase()));
  if (userId) conds.push(eq(withdrawalRequestsTable.userId, userId));
  if (from) conds.push(gte(withdrawalRequestsTable.createdAt, new Date(from)));
  if (to) conds.push(lte(withdrawalRequestsTable.createdAt, new Date(to)));
  if (requiresApproval === "true") conds.push(eq(withdrawalRequestsTable.requiresAdminApproval, true));

  const rows = await db.select({
    withdrawal: withdrawalRequestsTable,
    email: usersTable.email,
    userName: sql<string>`concat(${usersTable.firstName}, ' ', ${usersTable.lastName})`,
  }).from(withdrawalRequestsTable)
    .leftJoin(usersTable, eq(withdrawalRequestsTable.userId, usersTable.id))
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(desc(withdrawalRequestsTable.createdAt))
    .limit(limit).offset((page - 1) * limit);

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` })
    .from(withdrawalRequestsTable)
    .where(conds.length > 0 ? and(...conds) : undefined);

  res.json({ data: rows, total: count, page, limit });
});

// ─── Get Queue Counts ─────────────────────────────────────────────────────────

router.get("/queue-stats", async (_req: AuthRequest, res: Response): Promise<void> => {
  const statuses = ["pending", "security_check", "admin_review", "approved", "processing", "completed", "rejected", "cancelled", "failed"];
  const rows = await Promise.all(statuses.map(async (s) => {
    const [{ count }] = await db.select({ count: sql<number>`count(*)::int` })
      .from(withdrawalRequestsTable).where(eq(withdrawalRequestsTable.status, s as any));
    return { status: s, count: count ?? 0 };
  }));
  res.json(Object.fromEntries(rows.map(r => [r.status, r.count])));
});

// ─── Get Single Withdrawal ────────────────────────────────────────────────────

router.get("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  const [row] = await db.select({
    withdrawal: withdrawalRequestsTable,
    email: usersTable.email,
  }).from(withdrawalRequestsTable)
    .leftJoin(usersTable, eq(withdrawalRequestsTable.userId, usersTable.id))
    .where(eq(withdrawalRequestsTable.id, req.params.id)).limit(1);
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

// ─── Approve Withdrawal ───────────────────────────────────────────────────────

router.post("/:id/approve", async (req: AuthRequest, res: Response): Promise<void> => {
  const [wr] = await db.select().from(withdrawalRequestsTable).where(eq(withdrawalRequestsTable.id, req.params.id)).limit(1);
  if (!wr) { res.status(404).json({ error: "Not found" }); return; }
  if (!["pending", "security_check", "admin_review"].includes(wr.status)) {
    res.status(400).json({ error: `Cannot approve withdrawal in status: ${wr.status}` }); return;
  }

  const [updated] = await db.update(withdrawalRequestsTable)
    .set({ status: "approved" as any, approvedBy: req.userId as any, approvedAt: new Date(), updatedAt: new Date(), notes: req.body.notes })
    .where(eq(withdrawalRequestsTable.id, req.params.id)).returning();

  await logAudit({ userId: req.userId, action: "withdrawal_approved", entity: "withdrawal", entityId: req.params.id, meta: { amount: wr.amount, coin: wr.coin }, ip: req.ip ?? undefined });
  res.json(updated);
});

// ─── Reject Withdrawal ────────────────────────────────────────────────────────

router.post("/:id/reject", async (req: AuthRequest, res: Response): Promise<void> => {
  const { reason } = req.body;
  const [wr] = await db.select().from(withdrawalRequestsTable).where(eq(withdrawalRequestsTable.id, req.params.id)).limit(1);
  if (!wr) { res.status(404).json({ error: "Not found" }); return; }
  if (["completed", "rejected", "cancelled"].includes(wr.status)) {
    res.status(400).json({ error: `Cannot reject withdrawal in status: ${wr.status}` }); return;
  }

  // Release locked balance back to available
  await db.transaction(async (tx) => {
    const amount = parseFloat(wr.amount);
    if (amount > 0) {
      await tx.execute(sql`
        UPDATE wallets SET
          locked    = GREATEST(0, locked - ${amount.toFixed(18)}::numeric),
          available = available + ${amount.toFixed(18)}::numeric,
          updated_at = NOW()
        WHERE user_id = ${wr.userId} AND coin = ${wr.coin} AND wallet_type = 'spot'
      `);

      const [wallet] = await tx.select().from(walletsTable)
        .where(and(eq(walletsTable.userId, wr.userId), eq(walletsTable.coin, wr.coin), eq(walletsTable.walletType, "spot"))).limit(1);

      await tx.insert(ledgerTable).values({
        userId: wr.userId, coin: wr.coin, walletType: "spot",
        type: "refund" as any, entryType: "credit",
        amount: amount.toFixed(18),
        balanceBefore: Math.max(0, parseFloat(wallet?.available ?? "0") - amount).toFixed(18),
        balanceAfter: (parseFloat(wallet?.available ?? "0")).toFixed(18),
        referenceId: wr.id, referenceType: "withdrawal_rejection",
        description: `Withdrawal rejected: ${reason ?? "Admin rejection"}`,
        createdBy: req.userId as any,
      });
    }

    await tx.update(withdrawalRequestsTable)
      .set({ status: "rejected" as any, rejectedReason: reason ?? "Admin rejection", reviewedBy: req.userId as any, reviewedAt: new Date(), updatedAt: new Date() })
      .where(eq(withdrawalRequestsTable.id, req.params.id));
  });

  await logAudit({ userId: req.userId, action: "withdrawal_rejected", entity: "withdrawal", entityId: req.params.id, meta: { reason, amount: wr.amount, coin: wr.coin }, ip: req.ip ?? undefined, severity: "warning" });
  res.json({ message: "Withdrawal rejected, balance restored" });
});

// ─── Mark Completed ───────────────────────────────────────────────────────────

router.post("/:id/complete", async (req: AuthRequest, res: Response): Promise<void> => {
  const { txHash } = req.body;
  const [updated] = await db.update(withdrawalRequestsTable)
    .set({ status: "completed" as any, txHash, completedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(withdrawalRequestsTable.id, req.params.id), eq(withdrawalRequestsTable.status, "approved" as any)))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found or not in approved status" }); return; }
  await logAudit({ userId: req.userId, action: "withdrawal_completed", entity: "withdrawal", entityId: req.params.id, meta: { txHash }, ip: req.ip ?? undefined });
  res.json(updated);
});

// ─── Manual Create ────────────────────────────────────────────────────────────

router.post("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const { userId, coin, network, amount, fee, networkFee, toAddress, tag, notes } = req.body;
  if (!userId || !coin || !amount || !toAddress) { res.status(400).json({ error: "userId, coin, amount, toAddress required" }); return; }

  const feeNum = parseFloat(fee ?? "0");
  const netFeeNum = parseFloat(networkFee ?? "0");
  const netAmount = parseFloat(amount) - feeNum - netFeeNum;

  const [wr] = await db.insert(withdrawalRequestsTable).values({
    userId, coin: coin.toUpperCase(), network: network ?? "mainnet",
    amount: String(amount), fee: feeNum.toFixed(18), networkFee: netFeeNum.toFixed(18),
    netAmount: netAmount.toFixed(18), toAddress, tag, notes,
    status: "admin_review" as any, requiresAdminApproval: true,
    ipAddress: req.ip,
  }).returning();

  await logAudit({ userId: req.userId, action: "withdrawal_created_manual", entity: "withdrawal", entityId: wr!.id, meta: { userId, coin, amount }, ip: req.ip ?? undefined });
  res.status(201).json(wr);
});

// ─── Withdrawal Config ────────────────────────────────────────────────────────

router.get("/config/global", async (_req: AuthRequest, res: Response): Promise<void> => {
  const s = await settingsCache.get();
  res.json({ walletConfig: s.walletConfig, riskConfig: s.riskConfig });
});

router.patch("/config/global", async (req: AuthRequest, res: Response): Promise<void> => {
  const [existing] = await db.select().from(exchangeSettingsTable).limit(1);
  if (!existing) { res.status(500).json({ error: "Settings not found" }); return; }
  const { walletConfig, riskConfig } = req.body;
  const updates: Record<string, any> = { updatedAt: new Date() };
  if (walletConfig) updates.walletConfig = { ...(existing.walletConfig ?? {}), ...walletConfig };
  if (riskConfig) updates.riskConfig = { ...(existing.riskConfig ?? {}), ...riskConfig };
  await db.update(exchangeSettingsTable).set(updates).where(eq(exchangeSettingsTable.id, existing.id));
  settingsCache.invalidate();
  res.json({ message: "Withdrawal config updated" });
});

export default router;
