/**
 * /api/v1/listing — coin listing requests (user-facing).
 */
import { Router } from "express";
import { db } from "@workspace/db";
import { listingRequestsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();
router.use(requireAuth);

const listingSchema = z.object({
  coinSymbol: z.string().min(1).max(20).transform(s => s.toUpperCase()),
  coinName: z.string().min(1).max(100),
  primaryNetwork: z.string().min(1).max(50),
  contractAddress: z.string().max(200).optional(),
  tokenStandard: z.string().max(50).optional(),
  decimals: z.number().int().min(0).max(36).optional().default(18),
  website: z.string().url().optional(),
  whitepaper: z.string().url().optional(),
  description: z.string().max(2000).optional(),
  twitter: z.string().max(200).optional(),
  telegram: z.string().max(200).optional(),
  discord: z.string().max(200).optional(),
  github: z.string().max(200).optional(),
  coingeckoId: z.string().max(100).optional(),
  tags: z.array(z.string().max(50)).max(10).optional().default([]),
  categories: z.array(z.string().max(50)).max(10).optional().default([]),
  requestedPairs: z.array(z.string().max(20)).max(20).optional().default([]),
});

// POST /api/v1/listing/request — submit listing request
router.post("/request", async (req, res) => {
  try {
    const submittedBy = (req as any).userId;
    const parsed = listingSchema.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: "Validation error", details: parsed.error.issues });

    const [request] = await db.insert(listingRequestsTable).values({
      ...parsed.data,
      submittedBy,
      status: "submitted",
    }).returning();

    res.status(201).json({
      request: {
        id: request.id,
        coinSymbol: request.coinSymbol,
        coinName: request.coinName,
        status: request.status,
        createdAt: request.createdAt,
      },
      message: "Listing request submitted successfully. Our team will review within 3-5 business days.",
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to submit listing request" });
  }
});

// GET /api/v1/listing/my — user's listing requests
router.get("/my", async (req, res) => {
  try {
    const requests = await db
      .select({
        id: listingRequestsTable.id,
        coinSymbol: listingRequestsTable.coinSymbol,
        coinName: listingRequestsTable.coinName,
        status: listingRequestsTable.status,
        reviewNotes: listingRequestsTable.reviewNotes,
        rejectionReason: listingRequestsTable.rejectionReason,
        listedAt: listingRequestsTable.listedAt,
        createdAt: listingRequestsTable.createdAt,
      })
      .from(listingRequestsTable)
      .where(eq(listingRequestsTable.submittedBy, (req as any).userId))
      .orderBy(desc(listingRequestsTable.createdAt));

    res.json({ requests });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch listing requests" });
  }
});

// GET /api/v1/listing/:id — single listing request
router.get("/:id", async (req, res) => {
  try {
    const [request] = await db
      .select()
      .from(listingRequestsTable)
      .where(and(eq(listingRequestsTable.id, req.params.id), eq(listingRequestsTable.submittedBy, (req as any).userId)));
    if (!request) return void res.status(404).json({ error: "Listing request not found" });
    res.json({ request });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch listing request" });
  }
});

export default router;
