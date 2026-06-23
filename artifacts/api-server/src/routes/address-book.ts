/**
 * /api/v1/address — user address book management.
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { addressBookTable, blockchainNetworksTable } from "@workspace/db";
import { eq, and, isNull, desc } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { validateAddress } from "../blockchain/utils/address";
import { z } from "zod";

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  label: z.string().min(1).max(100),
  address: z.string().min(1).max(200),
  tag: z.string().max(100).optional(),
  networkSlug: z.string().optional(),
  coinSymbol: z.string().max(20).optional().transform(s => s?.toUpperCase()),
  isFavorite: z.boolean().optional(),
  notes: z.string().max(500).optional(),
});

const updateSchema = createSchema.partial();

// GET /api/v1/address — list user addresses
router.get("/", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const addresses = await db
      .select({
        id: addressBookTable.id,
        label: addressBookTable.label,
        address: addressBookTable.address,
        tag: addressBookTable.tag,
        coinSymbol: addressBookTable.coinSymbol,
        status: addressBookTable.status,
        isFavorite: addressBookTable.isFavorite,
        isVerified: addressBookTable.isVerified,
        lastUsedAt: addressBookTable.lastUsedAt,
        notes: addressBookTable.notes,
        createdAt: addressBookTable.createdAt,
        networkSlug: blockchainNetworksTable.slug,
        networkName: blockchainNetworksTable.displayName,
      })
      .from(addressBookTable)
      .leftJoin(blockchainNetworksTable, eq(blockchainNetworksTable.id, addressBookTable.networkId))
      .where(and(eq(addressBookTable.userId, userId), isNull(addressBookTable.deletedAt)))
      .orderBy(desc(addressBookTable.isFavorite), desc(addressBookTable.createdAt));

    res.json({ addresses });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch addresses" });
  }
});

// POST /api/v1/address — add address
router.post("/", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Validation error", details: parsed.error.issues }); return; }
    const { label, address, tag, networkSlug, coinSymbol, isFavorite, notes } = parsed.data;

    // Optionally validate address against network adapter
    let networkId: string | undefined;
    if (networkSlug) {
      const [net] = await db
        .select()
        .from(blockchainNetworksTable)
        .where(and(eq(blockchainNetworksTable.slug, networkSlug), isNull(blockchainNetworksTable.deletedAt)));
      if (!net) { res.status(400).json({ error: "Network not found" }); return; }
      networkId = net.id;

      const validation = await validateAddress(networkSlug, address, tag);
      if (!validation.isValid) {
        res.status(400).json({ error: validation.error ?? "Invalid address for this network" }); return;
      }
    }

    const [saved] = await db.insert(addressBookTable).values({
      userId,
      networkId,
      coinSymbol,
      label,
      address,
      tag,
      isFavorite: isFavorite ?? false,
      notes,
      status: "active",
    }).returning();

    res.status(201).json({ address: saved });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to save address" });
  }
});

// PUT /api/v1/address/:id — update
router.put("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Validation error", details: parsed.error.issues }); return; }

    const [existing] = await db
      .select()
      .from(addressBookTable)
      .where(and(eq(addressBookTable.id, req.params.id), eq(addressBookTable.userId, userId), isNull(addressBookTable.deletedAt)));
    if (!existing) { res.status(404).json({ error: "Address not found" }); return; }

    const [updated] = await db.update(addressBookTable)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(addressBookTable.id, req.params.id))
      .returning();

    res.json({ address: updated });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to update address" });
  }
});

// DELETE /api/v1/address/:id — soft delete
router.delete("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const [existing] = await db
      .select()
      .from(addressBookTable)
      .where(and(eq(addressBookTable.id, req.params.id), eq(addressBookTable.userId, userId), isNull(addressBookTable.deletedAt)));
    if (!existing) { res.status(404).json({ error: "Address not found" }); return; }

    await db.update(addressBookTable)
      .set({ deletedAt: new Date() })
      .where(eq(addressBookTable.id, req.params.id));

    res.json({ message: "Address deleted" });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to delete address" });
  }
});

// POST /api/v1/address/:id/favorite — toggle favorite
router.post("/:id/favorite", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const [existing] = await db
      .select()
      .from(addressBookTable)
      .where(and(eq(addressBookTable.id, req.params.id), eq(addressBookTable.userId, userId), isNull(addressBookTable.deletedAt)));
    if (!existing) { res.status(404).json({ error: "Address not found" }); return; }

    const [updated] = await db.update(addressBookTable)
      .set({ isFavorite: !existing.isFavorite, updatedAt: new Date() })
      .where(eq(addressBookTable.id, req.params.id))
      .returning();

    res.json({ isFavorite: updated.isFavorite });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to toggle favorite" });
  }
});

export default router;
