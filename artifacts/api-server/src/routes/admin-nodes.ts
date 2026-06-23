/**
 * /api/v1/admin/node — blockchain node management.
 */
import { Router } from "express";
import { db } from "@workspace/db";
import { blockchainNodesTable, blockchainNetworksTable, nodeHealthTable } from "@workspace/db";
import { eq, and, isNull, desc, asc } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middlewares/auth.middleware";
import { BlockchainGateway } from "../blockchain/gateway";

const router = Router();
router.use(requireAuth, requireAdmin);

// GET /api/v1/admin/node — list all nodes
router.get("/", async (req, res) => {
  try {
    const nodes = await db.select({
      id: blockchainNodesTable.id,
      name: blockchainNodesTable.name,
      rpcUrl: blockchainNodesTable.rpcUrl,
      wsUrl: blockchainNodesTable.wsUrl,
      isPrimary: blockchainNodesTable.isPrimary,
      isActive: blockchainNodesTable.isActive,
      priority: blockchainNodesTable.priority,
      status: blockchainNodesTable.status,
      blockHeight: blockchainNodesTable.blockHeight,
      latencyMs: blockchainNodesTable.latencyMs,
      lastCheckedAt: blockchainNodesTable.lastCheckedAt,
      failCount: blockchainNodesTable.failCount,
      successCount: blockchainNodesTable.successCount,
      errorMessage: blockchainNodesTable.errorMessage,
      networkId: blockchainNodesTable.networkId,
      networkSlug: blockchainNetworksTable.slug,
      networkName: blockchainNetworksTable.displayName,
    })
      .from(blockchainNodesTable)
      .leftJoin(blockchainNetworksTable, eq(blockchainNetworksTable.id, blockchainNodesTable.networkId))
      .where(isNull(blockchainNodesTable.deletedAt))
      .orderBy(asc(blockchainNodesTable.priority));
    res.json({ nodes });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch nodes" });
  }
});

// POST /api/v1/admin/node — create node
router.post("/", async (req, res) => {
  try {
    const [node] = await db.insert(blockchainNodesTable).values(req.body).returning();
    res.status(201).json({ node });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to create node" });
  }
});

// PUT /api/v1/admin/node/:id
router.put("/:id", async (req, res) => {
  try {
    const { id, createdAt, deletedAt, ...updates } = req.body;
    const [node] = await db.update(blockchainNodesTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(blockchainNodesTable.id, req.params.id), isNull(blockchainNodesTable.deletedAt)))
      .returning();
    if (!node) return void res.status(404).json({ error: "Node not found" });
    res.json({ node });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to update node" });
  }
});

// DELETE /api/v1/admin/node/:id — soft delete
router.delete("/:id", async (req, res) => {
  try {
    await db.update(blockchainNodesTable)
      .set({ deletedAt: new Date(), isActive: false })
      .where(eq(blockchainNodesTable.id, req.params.id));
    res.json({ message: "Node deleted" });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to delete node" });
  }
});

// POST /api/v1/admin/node/:id/ping — health check
router.post("/:id/ping", async (req, res) => {
  try {
    const [node] = await db.select({
      id: blockchainNodesTable.id,
      rpcUrl: blockchainNodesTable.rpcUrl,
      networkId: blockchainNodesTable.networkId,
      networkSlug: blockchainNetworksTable.slug,
    })
      .from(blockchainNodesTable)
      .leftJoin(blockchainNetworksTable, eq(blockchainNetworksTable.id, blockchainNodesTable.networkId))
      .where(and(eq(blockchainNodesTable.id, req.params.id), isNull(blockchainNodesTable.deletedAt)));

    if (!node) return void res.status(404).json({ error: "Node not found" });

    if (!node.networkSlug || !BlockchainGateway.has(node.networkSlug)) {
      return void res.json({ status: "unknown", message: "No adapter registered for this network" });
    }

    const adapter = BlockchainGateway.get(node.networkSlug)!;
    const info = await adapter.getNetworkInfo(node.rpcUrl);

    await db.update(blockchainNodesTable).set({
      status: info.status,
      blockHeight: info.blockHeight || null,
      latencyMs: info.latencyMs,
      lastCheckedAt: new Date(),
      failCount: info.status === "offline" ? blockchainNodesTable.failCount : blockchainNodesTable.failCount,
      successCount: info.status === "online" ? blockchainNodesTable.successCount : blockchainNodesTable.successCount,
      errorMessage: info.status === "offline" ? "Node did not respond" : null,
      updatedAt: new Date(),
    }).where(eq(blockchainNodesTable.id, node.id));

    await db.insert(nodeHealthTable).values({
      nodeId: node.id,
      networkId: node.networkId,
      status: info.status,
      blockHeight: info.blockHeight || null,
      latencyMs: info.latencyMs,
    });

    res.json({ status: info.status, blockHeight: info.blockHeight, latencyMs: info.latencyMs });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to ping node" });
  }
});

// GET /api/v1/admin/node/:id/health — health history
router.get("/:id/health", async (req, res) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit ?? "50")), 200);
    const history = await db.select().from(nodeHealthTable)
      .where(eq(nodeHealthTable.nodeId, req.params.id))
      .orderBy(desc(nodeHealthTable.checkedAt))
      .limit(limit);
    res.json({ history });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch node health history" });
  }
});

export default router;
