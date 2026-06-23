/**
 * Admin: Treasury Management
 * Hot/Warm/Cold wallet controls, treasury transfers, approvals.
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { treasuryWalletsTable, treasuryTransactionsTable, auditLogsTable } from "@workspace/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

async function logAudit(p: { userId?: string; action: string; entity: string; entityId?: string; before?: object; after?: object; meta?: object; ip?: string; severity?: string }) {
  await db.insert(auditLogsTable).values({
    userId: p.userId, action: p.action, entity: p.entity,
    entityId: p.entityId as any, before: p.before as any, after: p.after as any,
    meta: p.meta ? JSON.stringify(p.meta) : undefined,
    ipAddress: p.ip, severity: p.severity ?? "info",
  }).catch(() => {});
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

router.get("/dashboard", async (_req: AuthRequest, res: Response): Promise<void> => {
  const wallets = await db.select().from(treasuryWalletsTable).where(eq(treasuryWalletsTable.isActive, true)).orderBy(treasuryWalletsTable.walletType, treasuryWalletsTable.coin);

  const [{ pendingTx }] = await db.select({
    pendingTx: sql<number>`count(*)::int`,
  }).from(treasuryTransactionsTable).where(eq(treasuryTransactionsTable.status, "pending"));

  const byType = wallets.reduce((acc: Record<string, any[]>, w) => {
    if (!acc[w.walletType]) acc[w.walletType] = [];
    acc[w.walletType].push(w);
    return acc;
  }, {});

  const totalByCoin = wallets.reduce((acc: Record<string, number>, w) => {
    const key = w.coin;
    acc[key] = (acc[key] ?? 0) + parseFloat(w.balance);
    return acc;
  }, {});

  res.json({ wallets, byType, totalByCoin, pendingTxCount: pendingTx });
});

// ─── List Wallets ─────────────────────────────────────────────────────────────

router.get("/wallets", async (req: AuthRequest, res: Response): Promise<void> => {
  const { walletType, coin, isActive } = req.query as Record<string, string>;
  const conds: any[] = [];
  if (walletType) conds.push(eq(treasuryWalletsTable.walletType, walletType));
  if (coin) conds.push(eq(treasuryWalletsTable.coin, coin.toUpperCase()));
  if (isActive !== undefined) conds.push(eq(treasuryWalletsTable.isActive, isActive === "true"));

  const wallets = await db.select().from(treasuryWalletsTable)
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(treasuryWalletsTable.walletType, treasuryWalletsTable.coin);

  res.json(wallets);
});

// ─── Create Wallet ────────────────────────────────────────────────────────────

router.post("/wallets", async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, walletType, coin, network, address, targetBalance, minBalance, maxBalance, description, tags } = req.body;
  if (!name || !walletType || !coin) { res.status(400).json({ error: "name, walletType, coin required" }); return; }

  const [w] = await db.insert(treasuryWalletsTable).values({
    name, walletType, coin: coin.toUpperCase(), network: network ?? "mainnet",
    address, targetBalance, minBalance, maxBalance, description,
    tags: tags ?? [], createdBy: req.userId as any,
  }).returning();

  await logAudit({ userId: req.userId, action: "treasury_wallet_created", entity: "treasury_wallet", entityId: w!.id, after: w as any, ip: req.ip ?? undefined });
  res.status(201).json(w);
});

// ─── Update Wallet ────────────────────────────────────────────────────────────

router.patch("/wallets/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  const [existing] = await db.select().from(treasuryWalletsTable).where(eq(treasuryWalletsTable.id, req.params.id)).limit(1);
  if (!existing) { res.status(404).json({ error: "Wallet not found" }); return; }

  const allowed = ["name", "address", "targetBalance", "minBalance", "maxBalance", "description", "tags", "isActive", "metadata"];
  const updates: Record<string, any> = { updatedAt: new Date(), updatedBy: req.userId };
  for (const f of allowed) if (req.body[f] !== undefined) updates[f] = req.body[f];

  const [updated] = await db.update(treasuryWalletsTable).set(updates).where(eq(treasuryWalletsTable.id, req.params.id)).returning();
  await logAudit({ userId: req.userId, action: "treasury_wallet_updated", entity: "treasury_wallet", entityId: req.params.id, before: existing as any, after: updated as any, ip: req.ip ?? undefined });
  res.json(updated);
});

// ─── Freeze / Unfreeze Wallet ─────────────────────────────────────────────────

router.post("/wallets/:id/freeze", async (req: AuthRequest, res: Response): Promise<void> => {
  const [w] = await db.update(treasuryWalletsTable).set({ isFrozen: true, updatedAt: new Date(), updatedBy: req.userId as any }).where(eq(treasuryWalletsTable.id, req.params.id)).returning();
  await logAudit({ userId: req.userId, action: "treasury_wallet_frozen", entity: "treasury_wallet", entityId: req.params.id, ip: req.ip ?? undefined, severity: "warning" });
  res.json(w);
});

router.post("/wallets/:id/unfreeze", async (req: AuthRequest, res: Response): Promise<void> => {
  const [w] = await db.update(treasuryWalletsTable).set({ isFrozen: false, updatedAt: new Date(), updatedBy: req.userId as any }).where(eq(treasuryWalletsTable.id, req.params.id)).returning();
  await logAudit({ userId: req.userId, action: "treasury_wallet_unfrozen", entity: "treasury_wallet", entityId: req.params.id, ip: req.ip ?? undefined });
  res.json(w);
});

// ─── Treasury Transactions ────────────────────────────────────────────────────

router.get("/transactions", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const { status, txType } = req.query as Record<string, string>;
  const conds: any[] = [];
  if (status) conds.push(eq(treasuryTransactionsTable.status, status));
  if (txType) conds.push(eq(treasuryTransactionsTable.txType, txType));

  const rows = await db.select().from(treasuryTransactionsTable)
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(desc(treasuryTransactionsTable.createdAt))
    .limit(limit).offset((page - 1) * limit);

  res.json({ data: rows, page, limit });
});

// ─── Initiate Transfer ────────────────────────────────────────────────────────

router.post("/transactions", async (req: AuthRequest, res: Response): Promise<void> => {
  const { fromWalletId, toWalletId, coin, amount, txType, description, notes, requiresApproval } = req.body;
  if (!coin || !amount || !txType) { res.status(400).json({ error: "coin, amount, txType required" }); return; }

  const [tx] = await db.insert(treasuryTransactionsTable).values({
    fromWalletId, toWalletId, coin: coin.toUpperCase(),
    amount: String(amount), txType,
    status: requiresApproval ? "pending" : "processing",
    description, notes,
    requiresApproval: requiresApproval ?? false,
    initiatedBy: req.userId as any,
  }).returning();

  await logAudit({ userId: req.userId, action: "treasury_transfer_initiated", entity: "treasury_transaction", entityId: tx!.id, after: tx as any, ip: req.ip ?? undefined });
  res.status(201).json(tx);
});

// ─── Approve / Reject Treasury Transfer ──────────────────────────────────────

router.post("/transactions/:id/approve", async (req: AuthRequest, res: Response): Promise<void> => {
  const [tx] = await db.update(treasuryTransactionsTable)
    .set({ status: "approved", approvedBy: req.userId as any, approvedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(treasuryTransactionsTable.id, req.params.id), eq(treasuryTransactionsTable.status, "pending")))
    .returning();

  if (!tx) { res.status(404).json({ error: "Transaction not found or not pending" }); return; }
  await logAudit({ userId: req.userId, action: "treasury_transfer_approved", entity: "treasury_transaction", entityId: req.params.id, ip: req.ip ?? undefined });
  res.json(tx);
});

router.post("/transactions/:id/reject", async (req: AuthRequest, res: Response): Promise<void> => {
  const { reason } = req.body;
  const [tx] = await db.update(treasuryTransactionsTable)
    .set({ status: "rejected", rejectedBy: req.userId as any, rejectedAt: new Date(), rejectedReason: reason ?? "Rejected by admin", updatedAt: new Date() })
    .where(and(eq(treasuryTransactionsTable.id, req.params.id), eq(treasuryTransactionsTable.status, "pending")))
    .returning();

  if (!tx) { res.status(404).json({ error: "Transaction not found or not pending" }); return; }
  await logAudit({ userId: req.userId, action: "treasury_transfer_rejected", entity: "treasury_transaction", entityId: req.params.id, meta: { reason }, ip: req.ip ?? undefined, severity: "warning" });
  res.json(tx);
});

export default router;
