/**
 * /api/v1/admin/blockchain — admin blockchain control center.
 * Dashboard stats, network overview, deposit/withdrawal queues, treasury, gas monitor.
 */
import { Router } from "express";
import { db } from "@workspace/db";
import {
  blockchainNetworksTable, blockchainNodesTable, coinNetworksTable, coinsTable,
  walletAddressesTable, depositRequestsTable, withdrawalRequestsTable,
  blockConfirmationsTable, blockchainLogsTable, blockchainTreasuryWalletsTable,
  gasSettingsTable, rpcLogsTable, nodeHealthTable, listingRequestsTable,
  coinDetailsTable,
} from "@workspace/db";
import { eq, and, isNull, desc, count, sql, lt, gt, inArray } from "drizzle-orm";
import { requireAuth, requireAdmin, AuthRequest } from "../middlewares/auth.middleware";
import { BlockchainGateway } from "../blockchain/gateway";
import { z } from "zod";

const router = Router();
router.use(requireAuth, requireAdmin);

// GET /api/v1/admin/blockchain/dashboard — full overview
router.get("/dashboard", async (req, res) => {
  try {
    const [
      networksRows, depositRows, withdrawalRows, pendingConfRows,
      listingRows, treasuryRows, logRows,
    ] = await Promise.all([
      db.select({
        total: count(),
        active: sql<number>`sum(case when ${blockchainNetworksTable.isActive} then 1 else 0 end)`,
        maintenance: sql<number>`sum(case when ${blockchainNetworksTable.isMaintenanceMode} then 1 else 0 end)`,
      }).from(blockchainNetworksTable).where(isNull(blockchainNetworksTable.deletedAt)),
      db.select({
        total: count(),
        pending: sql<number>`sum(case when ${depositRequestsTable.status} = 'pending' then 1 else 0 end)`,
        confirming: sql<number>`sum(case when ${depositRequestsTable.status} = 'confirming' then 1 else 0 end)`,
        manualReview: sql<number>`sum(case when ${depositRequestsTable.status} = 'manual_review' then 1 else 0 end)`,
      }).from(depositRequestsTable),
      db.select({
        total: count(),
        pending: sql<number>`sum(case when ${withdrawalRequestsTable.status} = 'pending' then 1 else 0 end)`,
        adminReview: sql<number>`sum(case when ${withdrawalRequestsTable.status} = 'admin_review' then 1 else 0 end)`,
        processing: sql<number>`sum(case when ${withdrawalRequestsTable.status} = 'processing' then 1 else 0 end)`,
      }).from(withdrawalRequestsTable),
      db.select({ count: count() }).from(blockConfirmationsTable).where(eq(blockConfirmationsTable.isConfirmed, false)),
      db.select({ count: count() }).from(listingRequestsTable).where(eq(listingRequestsTable.status, "submitted")),
      db.select().from(blockchainTreasuryWalletsTable).where(and(eq(blockchainTreasuryWalletsTable.isActive, true), isNull(blockchainTreasuryWalletsTable.deletedAt))).limit(20),
      db.select().from(blockchainLogsTable).where(eq(blockchainLogsTable.level, "error")).orderBy(desc(blockchainLogsTable.createdAt)).limit(5),
    ]);

    res.json({
      networks: networksRows[0],
      deposits: depositRows[0],
      withdrawals: withdrawalRows[0],
      pendingConfirmations: pendingConfRows[0].count,
      pendingListings: listingRows[0].count,
      registeredAdapters: BlockchainGateway.listRegistered(),
      treasury: treasuryRows,
      recentErrors: logRows,
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch blockchain dashboard" });
  }
});

// GET /api/v1/admin/blockchain/networks — all networks
router.get("/networks", async (req, res) => {
  try {
    const networks = await db
      .select()
      .from(blockchainNetworksTable)
      .where(isNull(blockchainNetworksTable.deletedAt))
      .orderBy(desc(blockchainNetworksTable.isActive), blockchainNetworksTable.displayName);
    res.json({ networks });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch networks" });
  }
});

// POST /api/v1/admin/blockchain/networks — create network
router.post("/networks", async (req, res) => {
  try {
    const [network] = await db.insert(blockchainNetworksTable).values(req.body).returning();
    res.status(201).json({ network });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to create network" });
  }
});

// PUT /api/v1/admin/blockchain/networks/:id — update network
router.put("/networks/:id", async (req, res) => {
  try {
    const { id, createdAt, deletedAt, ...updates } = req.body;
    const [network] = await db.update(blockchainNetworksTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(blockchainNetworksTable.id, req.params.id), isNull(blockchainNetworksTable.deletedAt)))
      .returning();
    if (!network) return void res.status(404).json({ error: "Network not found" });
    res.json({ network });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to update network" });
  }
});

// DELETE /api/v1/admin/blockchain/networks/:id — soft delete
router.delete("/networks/:id", async (req, res) => {
  try {
    await db.update(blockchainNetworksTable)
      .set({ deletedAt: new Date(), isActive: false })
      .where(and(eq(blockchainNetworksTable.id, req.params.id), isNull(blockchainNetworksTable.deletedAt)));
    res.json({ message: "Network deleted" });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to delete network" });
  }
});

// POST /api/v1/admin/blockchain/networks/:id/toggle — enable/disable
router.post("/networks/:id/toggle", async (req, res) => {
  try {
    const [net] = await db.select().from(blockchainNetworksTable).where(eq(blockchainNetworksTable.id, req.params.id));
    if (!net) return void res.status(404).json({ error: "Not found" });
    const [updated] = await db.update(blockchainNetworksTable)
      .set({ isActive: !net.isActive, updatedAt: new Date() })
      .where(eq(blockchainNetworksTable.id, req.params.id))
      .returning();
    res.json({ isActive: updated.isActive });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to toggle network" });
  }
});

// POST /api/v1/admin/blockchain/networks/:id/maintenance — toggle maintenance
router.post("/networks/:id/maintenance", async (req, res) => {
  try {
    const [net] = await db.select().from(blockchainNetworksTable).where(eq(blockchainNetworksTable.id, req.params.id));
    if (!net) return void res.status(404).json({ error: "Not found" });
    const [updated] = await db.update(blockchainNetworksTable)
      .set({ isMaintenanceMode: !net.isMaintenanceMode, updatedAt: new Date() })
      .where(eq(blockchainNetworksTable.id, req.params.id))
      .returning();
    res.json({ isMaintenanceMode: updated.isMaintenanceMode });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to toggle maintenance" });
  }
});

// POST /api/v1/admin/blockchain/networks/:id/ping — check node health
router.post("/networks/:id/ping", async (req, res) => {
  try {
    const [net] = await db.select().from(blockchainNetworksTable)
      .where(and(eq(blockchainNetworksTable.id, req.params.id), isNull(blockchainNetworksTable.deletedAt)));
    if (!net) return void res.status(404).json({ error: "Network not found" });

    if (!BlockchainGateway.has(net.slug) || !net.rpcUrl) {
      return void res.json({ status: "unknown", message: "No adapter or RPC configured" });
    }

    const adapter = BlockchainGateway.get(net.slug)!;
    const info = await adapter.getNetworkInfo(net.rpcUrl);

    await db.update(blockchainNetworksTable).set({
      nodeStatus: info.status,
      lastBlockHeight: info.blockHeight || null,
      lastBlockAt: info.status === "online" ? new Date() : net.lastBlockAt,
      lastCheckedAt: new Date(),
      updatedAt: new Date(),
    }).where(eq(blockchainNetworksTable.id, net.id));

    // Record node health log
    const [node] = await db.select().from(blockchainNodesTable)
      .where(and(eq(blockchainNodesTable.networkId, net.id), eq(blockchainNodesTable.isPrimary, true)));
    if (node) {
      await db.insert(nodeHealthTable).values({
        nodeId: node.id,
        networkId: net.id,
        status: info.status,
        blockHeight: info.blockHeight || null,
        latencyMs: info.latencyMs,
      });
    }

    res.json({ status: info.status, blockHeight: info.blockHeight, latencyMs: info.latencyMs, gasPrice: info.gasPrice });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to ping network" });
  }
});

// ─── Deposit queue ───────────────────────────────────────────────────────────

router.get("/deposits", async (req, res) => {
  try {
    const status = req.query.status as string | undefined;
    const limit = Math.min(parseInt(String(req.query.limit ?? "50")), 200);
    const offset = parseInt(String(req.query.offset ?? "0"));
    const whereClause = status ? eq(depositRequestsTable.status, status as any) : undefined;
    const deposits = await db.select().from(depositRequestsTable)
      .where(whereClause)
      .orderBy(desc(depositRequestsTable.createdAt))
      .limit(limit).offset(offset);
    const [{ total }] = await db.select({ total: count() }).from(depositRequestsTable).where(whereClause);
    res.json({ deposits, total, limit, offset });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch deposits" });
  }
});

// POST /api/v1/admin/blockchain/deposits/:id/credit — manual credit
router.post("/deposits/:id/credit", async (req, res) => {
  try {
    const adminId = (req as any).userId;
    const [deposit] = await db.select().from(depositRequestsTable).where(eq(depositRequestsTable.id, req.params.id));
    if (!deposit) return void res.status(404).json({ error: "Deposit not found" });

    await db.update(depositRequestsTable).set({
      status: "credited",
      creditedAt: new Date(),
      reviewedBy: adminId,
      reviewedAt: new Date(),
      notes: req.body.notes ?? "Manual credit by admin",
      updatedAt: new Date(),
    }).where(eq(depositRequestsTable.id, deposit.id));

    await db.insert(blockchainLogsTable).values({
      level: "info",
      category: "deposit",
      message: `Manual credit for deposit ${deposit.id} by admin ${adminId}`,
      referenceId: deposit.id,
      referenceType: "deposit_request",
    });

    res.json({ message: "Deposit manually credited" });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to credit deposit" });
  }
});

// ─── Withdrawal queue ────────────────────────────────────────────────────────

router.get("/withdrawals", async (req, res) => {
  try {
    const status = req.query.status as string | undefined;
    const limit = Math.min(parseInt(String(req.query.limit ?? "50")), 200);
    const offset = parseInt(String(req.query.offset ?? "0"));
    const whereClause = status ? eq(withdrawalRequestsTable.status, status as any) : undefined;
    const withdrawals = await db.select().from(withdrawalRequestsTable)
      .where(whereClause)
      .orderBy(desc(withdrawalRequestsTable.createdAt))
      .limit(limit).offset(offset);
    const [{ total }] = await db.select({ total: count() }).from(withdrawalRequestsTable).where(whereClause);
    res.json({ withdrawals, total, limit, offset });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch withdrawals" });
  }
});

// POST /api/v1/admin/blockchain/withdrawals/:id/approve
router.post("/withdrawals/:id/approve", async (req, res) => {
  try {
    const adminId = (req as any).userId;
    const [wr] = await db.select().from(withdrawalRequestsTable).where(eq(withdrawalRequestsTable.id, req.params.id));
    if (!wr) return void res.status(404).json({ error: "Withdrawal not found" });
    if (!["admin_review", "security_check"].includes(wr.status)) {
      return void res.status(400).json({ error: `Cannot approve withdrawal in status: ${wr.status}` });
    }
    await db.update(withdrawalRequestsTable).set({
      status: "approved",
      approvedBy: adminId,
      approvedAt: new Date(),
      updatedAt: new Date(),
    }).where(eq(withdrawalRequestsTable.id, wr.id));
    res.json({ message: "Withdrawal approved" });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to approve withdrawal" });
  }
});

// POST /api/v1/admin/blockchain/withdrawals/:id/reject
router.post("/withdrawals/:id/reject", async (req, res) => {
  try {
    const adminId = (req as any).userId;
    const [wr] = await db.select().from(withdrawalRequestsTable).where(eq(withdrawalRequestsTable.id, req.params.id));
    if (!wr) return void res.status(404).json({ error: "Withdrawal not found" });
    await db.update(withdrawalRequestsTable).set({
      status: "rejected",
      rejectedReason: req.body.reason ?? "Rejected by admin",
      reviewedBy: adminId,
      reviewedAt: new Date(),
      updatedAt: new Date(),
    }).where(eq(withdrawalRequestsTable.id, wr.id));
    res.json({ message: "Withdrawal rejected" });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to reject withdrawal" });
  }
});

// ─── Treasury ────────────────────────────────────────────────────────────────

router.get("/treasury", async (req, res) => {
  try {
    const wallets = await db.select({
      id: blockchainTreasuryWalletsTable.id,
      label: blockchainTreasuryWalletsTable.label,
      address: blockchainTreasuryWalletsTable.address,
      walletType: blockchainTreasuryWalletsTable.walletType,
      coinSymbol: blockchainTreasuryWalletsTable.coinSymbol,
      currentBalance: blockchainTreasuryWalletsTable.currentBalance,
      minBalance: blockchainTreasuryWalletsTable.minBalance,
      maxBalance: blockchainTreasuryWalletsTable.maxBalance,
      isActive: blockchainTreasuryWalletsTable.isActive,
      autoSweepEnabled: blockchainTreasuryWalletsTable.autoSweepEnabled,
      lastSyncAt: blockchainTreasuryWalletsTable.lastSyncAt,
      networkSlug: blockchainNetworksTable.slug,
      networkName: blockchainNetworksTable.displayName,
    })
      .from(blockchainTreasuryWalletsTable)
      .leftJoin(blockchainNetworksTable, eq(blockchainNetworksTable.id, blockchainTreasuryWalletsTable.networkId))
      .where(isNull(blockchainTreasuryWalletsTable.deletedAt))
      .orderBy(blockchainTreasuryWalletsTable.walletType);
    res.json({ wallets });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch treasury" });
  }
});

router.post("/treasury", async (req, res) => {
  try {
    const [wallet] = await db.insert(blockchainTreasuryWalletsTable).values(req.body).returning();
    res.status(201).json({ wallet });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to create treasury wallet" });
  }
});

router.put("/treasury/:id", async (req, res) => {
  try {
    const { id, createdAt, deletedAt, ...updates } = req.body;
    const [wallet] = await db.update(blockchainTreasuryWalletsTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(blockchainTreasuryWalletsTable.id, req.params.id), isNull(blockchainTreasuryWalletsTable.deletedAt)))
      .returning();
    if (!wallet) return void res.status(404).json({ error: "Wallet not found" });
    res.json({ wallet });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to update treasury wallet" });
  }
});

// ─── Gas monitor ─────────────────────────────────────────────────────────────

router.get("/gas", async (req, res) => {
  try {
    const gasSettings = await db
      .select({
        id: gasSettingsTable.id,
        mode: gasSettingsTable.mode,
        gasPrice: gasSettingsTable.gasPrice,
        gasLimit: gasSettingsTable.gasLimit,
        gasMultiplier: gasSettingsTable.gasMultiplier,
        alertEnabled: gasSettingsTable.alertEnabled,
        lowBalanceAlertThreshold: gasSettingsTable.lowBalanceAlertThreshold,
        networkSlug: blockchainNetworksTable.slug,
        networkName: blockchainNetworksTable.displayName,
        nodeStatus: blockchainNetworksTable.nodeStatus,
      })
      .from(gasSettingsTable)
      .innerJoin(blockchainNetworksTable, eq(blockchainNetworksTable.id, gasSettingsTable.networkId));
    res.json({ gasSettings });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch gas settings" });
  }
});

// ─── RPC Monitor ─────────────────────────────────────────────────────────────

router.get("/rpc-logs", async (req, res) => {
  try {
    const networkId = req.query.networkId as string | undefined;
    const limit = Math.min(parseInt(String(req.query.limit ?? "100")), 500);
    const logs = await db.select()
      .from(rpcLogsTable)
      .where(networkId ? eq(rpcLogsTable.networkId, networkId) : undefined)
      .orderBy(desc(rpcLogsTable.calledAt))
      .limit(limit);
    res.json({ logs });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch RPC logs" });
  }
});

// ─── Blockchain logs ─────────────────────────────────────────────────────────

router.get("/logs", async (req, res) => {
  try {
    const level = req.query.level as string | undefined;
    const category = req.query.category as string | undefined;
    const limit = Math.min(parseInt(String(req.query.limit ?? "100")), 500);
    const logs = await db.select()
      .from(blockchainLogsTable)
      .where(and(
        level ? eq(blockchainLogsTable.level, level as any) : undefined,
        category ? eq(blockchainLogsTable.category, category) : undefined,
      ))
      .orderBy(desc(blockchainLogsTable.createdAt))
      .limit(limit);
    res.json({ logs });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch blockchain logs" });
  }
});

// ─── Confirmation queue ──────────────────────────────────────────────────────

router.get("/confirmations", async (req, res) => {
  try {
    const pending = await db.select().from(blockConfirmationsTable)
      .where(eq(blockConfirmationsTable.isConfirmed, false))
      .orderBy(desc(blockConfirmationsTable.firstSeenAt))
      .limit(100);
    res.json({ pending });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch confirmations" });
  }
});

export default router;
