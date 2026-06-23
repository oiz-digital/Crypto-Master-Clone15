/**
 * Admin: Deposit Management
 * Review, approve, credit, reject deposits. Configure deposit settings per coin.
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { depositRequestsTable, walletsTable, ledgerTable, auditLogsTable, usersTable, exchangeSettingsTable } from "@workspace/db/schema";
import { eq, desc, and, sql, gte, lte, ilike } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";
import { settingsCache } from "../lib/settings-cache";

const router = Router();
router.use(requireAdmin as any);

async function logAudit(p: { userId?: string; action: string; entity: string; entityId?: string; before?: object; after?: object; meta?: object; ip?: string }) {
  await db.insert(auditLogsTable).values({
    userId: p.userId, action: p.action, entity: p.entity,
    entityId: p.entityId as any, before: p.before as any, after: p.after as any,
    meta: p.meta ? JSON.stringify(p.meta) : undefined, ipAddress: p.ip, severity: "info",
  }).catch(() => {});
}

// ─── List Deposits ────────────────────────────────────────────────────────────

router.get("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const { status, coin, userId, from, to, search } = req.query as Record<string, string>;

  const conds: any[] = [];
  if (status) conds.push(eq(depositRequestsTable.status, status as any));
  if (coin) conds.push(eq(depositRequestsTable.coin, coin.toUpperCase()));
  if (userId) conds.push(eq(depositRequestsTable.userId, userId));
  if (from) conds.push(gte(depositRequestsTable.createdAt, new Date(from)));
  if (to) conds.push(lte(depositRequestsTable.createdAt, new Date(to)));
  if (search) conds.push(ilike(usersTable.email, `%${search}%`));

  const rows = await db.select({
    deposit: depositRequestsTable,
    email: usersTable.email,
    userName: sql<string>`concat(${usersTable.firstName}, ' ', ${usersTable.lastName})`,
  }).from(depositRequestsTable)
    .leftJoin(usersTable, eq(depositRequestsTable.userId, usersTable.id))
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(desc(depositRequestsTable.createdAt))
    .limit(limit).offset((page - 1) * limit);

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` })
    .from(depositRequestsTable)
    .leftJoin(usersTable, eq(depositRequestsTable.userId, usersTable.id))
    .where(conds.length > 0 ? and(...conds) : undefined);

  res.json({ data: rows, total: count, page, limit });
});

// ─── Get Single Deposit ───────────────────────────────────────────────────────

router.get("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  const [row] = await db.select({
    deposit: depositRequestsTable,
    email: usersTable.email,
  }).from(depositRequestsTable)
    .leftJoin(usersTable, eq(depositRequestsTable.userId, usersTable.id))
    .where(eq(depositRequestsTable.id, req.params.id)).limit(1);

  if (!row) { res.status(404).json({ error: "Deposit not found" }); return; }
  res.json(row);
});

// ─── Manual Credit ────────────────────────────────────────────────────────────

router.post("/:id/credit", async (req: AuthRequest, res: Response): Promise<void> => {
  const [deposit] = await db.select().from(depositRequestsTable).where(eq(depositRequestsTable.id, req.params.id)).limit(1);
  if (!deposit) { res.status(404).json({ error: "Deposit not found" }); return; }
  if (deposit.status === "credited") { res.status(400).json({ error: "Already credited" }); return; }

  const amount = parseFloat(deposit.amount);
  if (amount <= 0) { res.status(400).json({ error: "Invalid amount" }); return; }

  await db.transaction(async (tx) => {
    // Upsert wallet
    await tx.execute(sql`
      INSERT INTO wallets (id, user_id, coin, wallet_type, available, locked, frozen, reserved, pending, settlement, created_at, updated_at)
      VALUES (gen_random_uuid(), ${deposit.userId}, ${deposit.coin}, 'spot', ${amount.toFixed(18)}::numeric, '0', '0', '0', '0', '0', NOW(), NOW())
      ON CONFLICT (user_id, coin, wallet_type) DO UPDATE SET
        available  = wallets.available + ${amount.toFixed(18)}::numeric,
        updated_at = NOW()
    `);

    // Ledger entry
    const [wallet] = await tx.select().from(walletsTable)
      .where(and(eq(walletsTable.userId, deposit.userId), eq(walletsTable.coin, deposit.coin), eq(walletsTable.walletType, "spot"))).limit(1);

    const balBefore = parseFloat(wallet?.available ?? "0") - amount;
    await tx.insert(ledgerTable).values({
      userId: deposit.userId, coin: deposit.coin, walletType: "spot",
      type: "deposit" as any, entryType: "credit",
      amount: amount.toFixed(18), balanceBefore: Math.max(0, balBefore).toFixed(18),
      balanceAfter: (parseFloat(wallet?.available ?? "0")).toFixed(18),
      referenceId: deposit.id, referenceType: "deposit",
      description: `Deposit credit: ${deposit.coin} via ${deposit.network}`,
      createdBy: req.userId as any,
    });

    // Mark credited
    await tx.update(depositRequestsTable).set({
      status: "credited" as any, creditedAt: new Date(), reviewedBy: req.userId as any,
      reviewedAt: new Date(), notes: req.body.notes, updatedAt: new Date(),
    }).where(eq(depositRequestsTable.id, req.params.id));
  });

  await logAudit({ userId: req.userId, action: "deposit_credited", entity: "deposit", entityId: req.params.id, meta: { amount: deposit.amount, coin: deposit.coin }, ip: req.ip ?? undefined });
  res.json({ message: "Deposit credited", id: req.params.id });
});

// ─── Reject Deposit ───────────────────────────────────────────────────────────

router.post("/:id/reject", async (req: AuthRequest, res: Response): Promise<void> => {
  const { reason } = req.body;
  const [d] = await db.update(depositRequestsTable)
    .set({ status: "failed" as any, failedReason: reason ?? "Rejected by admin", reviewedBy: req.userId as any, reviewedAt: new Date(), updatedAt: new Date() })
    .where(eq(depositRequestsTable.id, req.params.id)).returning();
  if (!d) { res.status(404).json({ error: "Not found" }); return; }
  await logAudit({ userId: req.userId, action: "deposit_rejected", entity: "deposit", entityId: req.params.id, meta: { reason }, ip: req.ip ?? undefined });
  res.json({ message: "Deposit rejected" });
});

// ─── Create Manual Deposit ────────────────────────────────────────────────────

router.post("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const { userId, coin, network, amount, txHash, notes } = req.body;
  if (!userId || !coin || !amount) { res.status(400).json({ error: "userId, coin, amount required" }); return; }

  const netAmount = parseFloat(amount);
  const [dep] = await db.insert(depositRequestsTable).values({
    userId, coin: coin.toUpperCase(), network: network ?? "manual",
    amount: String(amount), netAmount: netAmount.toFixed(18),
    txHash, notes, status: "manual_review" as any,
    autoCredit: false, requiredConfirmations: 0, confirmations: 0,
  }).returning();

  await logAudit({ userId: req.userId, action: "deposit_created_manual", entity: "deposit", entityId: dep!.id, meta: { userId, coin, amount }, ip: req.ip ?? undefined });
  res.status(201).json(dep);
});

// ─── Deposit Config (from exchange settings) ──────────────────────────────────

router.get("/config/global", async (_req: AuthRequest, res: Response): Promise<void> => {
  const s = await settingsCache.get();
  res.json({ walletConfig: s.walletConfig });
});

router.patch("/config/global", async (req: AuthRequest, res: Response): Promise<void> => {
  const [existing] = await db.select().from(exchangeSettingsTable).limit(1);
  if (!existing) { res.status(500).json({ error: "Settings not found" }); return; }
  const current = (existing.walletConfig ?? {}) as any;
  const updated = { ...current, ...req.body };
  await db.update(exchangeSettingsTable).set({ walletConfig: updated, updatedAt: new Date() }).where(eq(exchangeSettingsTable.id, existing.id));
  settingsCache.invalidate();
  res.json({ walletConfig: updated });
});

export default router;
