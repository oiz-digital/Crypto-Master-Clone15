import { Router } from "express";
import { db } from "@workspace/db";
import { blockchainNetworksTable, coinNetworksTable } from "@workspace/db";
import { eq, and, isNull, asc } from "drizzle-orm";

const router = Router();

// GET /api/v1/networks — list active networks
router.get("/", async (req, res) => {
  try {
    const networks = await db
      .select()
      .from(blockchainNetworksTable)
      .where(and(eq(blockchainNetworksTable.isActive, true), isNull(blockchainNetworksTable.deletedAt)))
      .orderBy(asc(blockchainNetworksTable.displayName));
    res.json({ networks });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch networks" });
  }
});

// GET /api/v1/networks/:slug — single network
router.get("/:slug", async (req, res) => {
  try {
    const [network] = await db
      .select()
      .from(blockchainNetworksTable)
      .where(and(eq(blockchainNetworksTable.slug, req.params.slug), isNull(blockchainNetworksTable.deletedAt)));
    if (!network) return void res.status(404).json({ error: "Network not found" });
    res.json({ network });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch network" });
  }
});

// GET /api/v1/networks/:slug/coins — coins supported on this network
router.get("/:slug/coins", async (req, res) => {
  try {
    const [network] = await db
      .select({ id: blockchainNetworksTable.id })
      .from(blockchainNetworksTable)
      .where(eq(blockchainNetworksTable.slug, req.params.slug));
    if (!network) return void res.status(404).json({ error: "Network not found" });

    const coinNets = await db
      .select()
      .from(coinNetworksTable)
      .where(and(eq(coinNetworksTable.networkId, network.id), eq(coinNetworksTable.isActive, true), isNull(coinNetworksTable.deletedAt)));
    res.json({ coins: coinNets });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch network coins" });
  }
});

export default router;
