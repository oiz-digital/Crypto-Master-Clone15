/**
 * Admin: CRM — Customer Relationship Management
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  crmCustomersTable, crmNotesTable, crmTagsTable,
  crmCustomerTagsTable, crmSegmentsTable, crmSegmentMembersTable,
  usersTable, auditLogsTable,
} from "@workspace/db/schema";
import { eq, desc, and, ilike, isNull, sql } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

// GET /api/v1/admin/crm — list customers with user data
router.get("/", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const search = req.query.search as string;
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
    const offset = (page - 1) * limit;

    let query = db.select({
      id: crmCustomersTable.id,
      userId: crmCustomersTable.userId,
      lifecycleStage: crmCustomersTable.lifecycleStage,
      riskScore: crmCustomersTable.riskScore,
      valueScore: crmCustomersTable.valueScore,
      isBlacklisted: crmCustomersTable.isBlacklisted,
      isWhitelisted: crmCustomersTable.isWhitelisted,
      customFields: crmCustomersTable.customFields,
      lastContactAt: crmCustomersTable.lastContactAt,
      createdAt: crmCustomersTable.createdAt,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      country: usersTable.country,
      kycStatus: usersTable.kycStatus,
      status: usersTable.status,
      role: usersTable.role,
    }).from(crmCustomersTable)
      .innerJoin(usersTable, eq(crmCustomersTable.userId, usersTable.id))
      .where(isNull(crmCustomersTable.deletedAt))
      .orderBy(desc(crmCustomersTable.createdAt))
      .limit(limit)
      .offset(offset) as any;

    const rows = await query;
    const [{ count }] = await db.select({ count: sql<number>`count(*)` })
      .from(crmCustomersTable).where(isNull(crmCustomersTable.deletedAt));
    res.json({ customers: rows, total: Number(count), page, limit });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch CRM customers" });
  }
});

// GET /api/v1/admin/crm/:userId — get customer by userId
router.get("/:userId", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [customer] = await db.select().from(crmCustomersTable)
      .where(and(eq(crmCustomersTable.userId, req.params.userId), isNull(crmCustomersTable.deletedAt)))
      .limit(1);
    if (!customer) { res.status(404).json({ error: "Not found" }); return; }

    const [user] = await db.select().from(usersTable)
      .where(eq(usersTable.id, customer.userId)).limit(1);

    const notes = await db.select().from(crmNotesTable)
      .where(and(eq(crmNotesTable.customerId, customer.id), isNull(crmNotesTable.deletedAt)))
      .orderBy(desc(crmNotesTable.createdAt));

    const tags = await db.select({
      id: crmTagsTable.id,
      name: crmTagsTable.name,
      color: crmTagsTable.color,
    }).from(crmCustomerTagsTable)
      .innerJoin(crmTagsTable, eq(crmCustomerTagsTable.tagId, crmTagsTable.id))
      .where(eq(crmCustomerTagsTable.customerId, customer.id));

    res.json({ customer, user, notes, tags });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch customer" });
  }
});

// PUT /api/v1/admin/crm/:userId — update customer
router.put("/:userId", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      lifecycleStage, riskScore, valueScore, isBlacklisted, isWhitelisted,
      blacklistReason, customFields, nextFollowUpAt
    } = req.body;
    const [existing] = await db.select().from(crmCustomersTable)
      .where(eq(crmCustomersTable.userId, req.params.userId)).limit(1);
    if (!existing) { res.status(404).json({ error: "Not found" }); return; }

    const [updated] = await db.update(crmCustomersTable)
      .set({
        lifecycleStage, riskScore, valueScore,
        isBlacklisted, isWhitelisted, blacklistReason,
        customFields, nextFollowUpAt: nextFollowUpAt ? new Date(nextFollowUpAt) : undefined,
        updatedAt: new Date(),
      })
      .where(eq(crmCustomersTable.id, existing.id))
      .returning();

    await db.insert(auditLogsTable).values({
      userId: req.userId, action: "crm_customer_updated",
      entity: "crm_customers", entityId: existing.id as any,
      before: existing as any, after: updated as any, ipAddress: req.ip, severity: "info",
    }).catch(() => {});

    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update customer" });
  }
});

// POST /api/v1/admin/crm/:userId/notes — add note
router.post("/:userId/notes", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { content, isPinned = false } = req.body;
    if (!content) { res.status(400).json({ error: "content required" }); return; }
    const [customer] = await db.select().from(crmCustomersTable)
      .where(eq(crmCustomersTable.userId, req.params.userId)).limit(1);
    if (!customer) { res.status(404).json({ error: "Customer not found" }); return; }

    const [note] = await db.insert(crmNotesTable).values({
      customerId: customer.id, authorId: req.userId!, content, isPinned,
    }).returning();
    res.status(201).json(note);
  } catch (e) {
    res.status(500).json({ error: "Failed to add note" });
  }
});

// DELETE /api/v1/admin/crm/notes/:id — delete note
router.delete("/notes/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.update(crmNotesTable).set({ deletedAt: new Date() })
      .where(eq(crmNotesTable.id, req.params.id));
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to delete note" });
  }
});

// GET /api/v1/admin/crm/tags — list all tags
router.get("/tags/list", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const tags = await db.select().from(crmTagsTable).orderBy(crmTagsTable.name);
    res.json(tags);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch tags" });
  }
});

// POST /api/v1/admin/crm/tags — create tag
router.post("/tags", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, color = "#6366f1", description } = req.body;
    if (!name) { res.status(400).json({ error: "name required" }); return; }
    const [tag] = await db.insert(crmTagsTable).values({ name, color, description })
      .onConflictDoNothing().returning();
    res.status(201).json(tag);
  } catch (e) {
    res.status(500).json({ error: "Failed to create tag" });
  }
});

// GET /api/v1/admin/crm/segments — list segments
router.get("/segments/list", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const segments = await db.select().from(crmSegmentsTable).orderBy(desc(crmSegmentsTable.createdAt));
    res.json(segments);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch segments" });
  }
});

// POST /api/v1/admin/crm/segments — create segment
router.post("/segments", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, conditions = [], isDynamic = true } = req.body;
    if (!name) { res.status(400).json({ error: "name required" }); return; }
    const [segment] = await db.insert(crmSegmentsTable).values({
      name, description, conditions, isDynamic,
      createdById: req.userId,
    }).returning();
    res.status(201).json(segment);
  } catch (e) {
    res.status(500).json({ error: "Failed to create segment" });
  }
});

// PUT /api/v1/admin/crm/segments/:id — update segment
router.put("/segments/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, conditions, isActive } = req.body;
    const [updated] = await db.update(crmSegmentsTable)
      .set({ name, description, conditions, isActive, updatedAt: new Date() })
      .where(eq(crmSegmentsTable.id, req.params.id))
      .returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update segment" });
  }
});

export default router;
