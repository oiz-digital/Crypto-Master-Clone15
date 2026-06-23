/**
 * Admin: Support Ticket System + Knowledge Base
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  supportTicketsTable, supportTicketMessagesTable,
  supportDepartmentsTable, knowledgeBaseArticlesTable,
  usersTable, auditLogsTable,
} from "@workspace/db/schema";
import { eq, desc, sql, and, isNull, ilike, or } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

function genTicketNumber(): string {
  return `TKT-${Date.now().toString(36).toUpperCase()}`;
}

// ── Departments ───────────────────────────────────────────────────────────────

router.get("/departments", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const depts = await db.select().from(supportDepartmentsTable)
      .where(eq(supportDepartmentsTable.isActive, true))
      .orderBy(supportDepartmentsTable.sortOrder, supportDepartmentsTable.name);
    res.json(depts);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch departments" });
  }
});

router.post("/departments", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, email, slaHours = 24 } = req.body;
    if (!name) { res.status(400).json({ error: "name required" }); return; }
    const [dept] = await db.insert(supportDepartmentsTable).values({ name, description, email, slaHours })
      .onConflictDoNothing().returning();
    res.status(201).json(dept);
  } catch (e) {
    res.status(500).json({ error: "Failed to create department" });
  }
});

// ── Tickets ───────────────────────────────────────────────────────────────────

router.get("/", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
    const offset = (page - 1) * limit;
    const status = req.query.status as string;
    const priority = req.query.priority as string;

    const conditions: any[] = [isNull(supportTicketsTable.deletedAt)];
    if (status) conditions.push(eq(supportTicketsTable.status, status as any));
    if (priority) conditions.push(eq(supportTicketsTable.priority, priority as any));

    const rows = await db.select({
      id: supportTicketsTable.id,
      ticketNumber: supportTicketsTable.ticketNumber,
      userId: supportTicketsTable.userId,
      subject: supportTicketsTable.subject,
      status: supportTicketsTable.status,
      priority: supportTicketsTable.priority,
      category: supportTicketsTable.category,
      slaDeadline: supportTicketsTable.slaDeadline,
      firstResponseAt: supportTicketsTable.firstResponseAt,
      resolvedAt: supportTicketsTable.resolvedAt,
      createdAt: supportTicketsTable.createdAt,
      updatedAt: supportTicketsTable.updatedAt,
      userEmail: usersTable.email,
      userFirstName: usersTable.firstName,
      userLastName: usersTable.lastName,
    }).from(supportTicketsTable)
      .innerJoin(usersTable, eq(supportTicketsTable.userId, usersTable.id))
      .where(and(...conditions))
      .orderBy(desc(supportTicketsTable.createdAt))
      .limit(limit).offset(offset);

    const [{ total }] = await db.select({ total: sql<number>`count(*)` })
      .from(supportTicketsTable).where(and(...conditions));

    const statusCounts = await db.select({
      status: supportTicketsTable.status,
      count: sql<number>`count(*)`,
    }).from(supportTicketsTable)
      .where(isNull(supportTicketsTable.deletedAt))
      .groupBy(supportTicketsTable.status);

    res.json({ tickets: rows, total: Number(total), page, limit, statusCounts });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch tickets" });
  }
});

router.get("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [ticket] = await db.select().from(supportTicketsTable)
      .where(eq(supportTicketsTable.id, req.params.id)).limit(1);
    if (!ticket) { res.status(404).json({ error: "Not found" }); return; }

    const [user] = await db.select({ email: usersTable.email, firstName: usersTable.firstName, lastName: usersTable.lastName })
      .from(usersTable).where(eq(usersTable.id, ticket.userId)).limit(1);

    const messages = await db.select({
      id: supportTicketMessagesTable.id,
      content: supportTicketMessagesTable.content,
      isInternal: supportTicketMessagesTable.isInternal,
      attachments: supportTicketMessagesTable.attachments,
      createdAt: supportTicketMessagesTable.createdAt,
      senderEmail: usersTable.email,
      senderFirstName: usersTable.firstName,
      senderRole: usersTable.role,
    }).from(supportTicketMessagesTable)
      .innerJoin(usersTable, eq(supportTicketMessagesTable.senderId, usersTable.id))
      .where(and(
        eq(supportTicketMessagesTable.ticketId, ticket.id),
        isNull(supportTicketMessagesTable.deletedAt)
      ))
      .orderBy(supportTicketMessagesTable.createdAt);

    res.json({ ticket, user, messages });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch ticket" });
  }
});

router.post("/", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId, subject, initialMessage, departmentId, priority = "medium", category } = req.body;
    if (!userId || !subject || !initialMessage) { res.status(400).json({ error: "userId, subject, initialMessage required" }); return; }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(404).json({ error: "User not found" }); return; }

    const dept = departmentId ? (await db.select().from(supportDepartmentsTable)
      .where(eq(supportDepartmentsTable.id, departmentId)).limit(1))[0] : null;

    const slaHours = dept?.slaHours ?? 24;
    const slaDeadline = new Date(Date.now() + slaHours * 3600000);

    const [ticket] = await db.insert(supportTicketsTable).values({
      ticketNumber: genTicketNumber(),
      userId, subject, departmentId, priority, category,
      slaDeadline,
    }).returning();

    await db.insert(supportTicketMessagesTable).values({
      ticketId: ticket.id,
      senderId: userId,
      content: initialMessage,
      isInternal: false,
    });

    res.status(201).json(ticket);
  } catch (e) {
    res.status(500).json({ error: "Failed to create ticket" });
  }
});

router.put("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, priority, assignedToId, departmentId, tags } = req.body;
    const [before] = await db.select().from(supportTicketsTable)
      .where(eq(supportTicketsTable.id, req.params.id)).limit(1);
    if (!before) { res.status(404).json({ error: "Not found" }); return; }

    const updates: any = { updatedAt: new Date() };
    if (status) updates.status = status;
    if (priority) updates.priority = priority;
    if (assignedToId !== undefined) updates.assignedToId = assignedToId;
    if (departmentId !== undefined) updates.departmentId = departmentId;
    if (tags) updates.tags = tags;
    if (status === "resolved") updates.resolvedAt = new Date();
    if (status === "closed") updates.closedAt = new Date();

    const [updated] = await db.update(supportTicketsTable).set(updates)
      .where(eq(supportTicketsTable.id, req.params.id)).returning();

    await db.insert(auditLogsTable).values({
      userId: req.userId, action: "ticket_updated",
      entity: "support_tickets", entityId: req.params.id as any,
      before: before as any, after: updated as any, severity: "info",
    }).catch(() => {});

    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update ticket" });
  }
});

router.post("/:id/messages", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { content, isInternal = false, attachments = [] } = req.body;
    if (!content) { res.status(400).json({ error: "content required" }); return; }

    const [ticket] = await db.select().from(supportTicketsTable)
      .where(eq(supportTicketsTable.id, req.params.id)).limit(1);
    if (!ticket) { res.status(404).json({ error: "Ticket not found" }); return; }

    const [message] = await db.insert(supportTicketMessagesTable).values({
      ticketId: ticket.id,
      senderId: req.userId!,
      content, isInternal, attachments,
    }).returning();

    // Mark first response if not set
    if (!ticket.firstResponseAt && !isInternal) {
      await db.update(supportTicketsTable)
        .set({ firstResponseAt: new Date(), status: "in_progress", updatedAt: new Date() })
        .where(eq(supportTicketsTable.id, ticket.id));
    }

    res.status(201).json(message);
  } catch (e) {
    res.status(500).json({ error: "Failed to send message" });
  }
});

// ── Knowledge Base ─────────────────────────────────────────────────────────────

router.get("/kb/articles", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const articles = await db.select().from(knowledgeBaseArticlesTable)
      .where(isNull(knowledgeBaseArticlesTable.deletedAt))
      .orderBy(knowledgeBaseArticlesTable.category, knowledgeBaseArticlesTable.sortOrder);
    res.json(articles);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch articles" });
  }
});

router.post("/kb/articles", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, slug, content, category, tags = [], isPublished = false, sortOrder = 0 } = req.body;
    if (!title || !slug || !content || !category) { res.status(400).json({ error: "Required fields missing" }); return; }
    const [article] = await db.insert(knowledgeBaseArticlesTable).values({
      title, slug, content, category, tags, isPublished, sortOrder,
      authorId: req.userId,
      publishedAt: isPublished ? new Date() : undefined,
    }).returning();
    res.status(201).json(article);
  } catch (e) {
    res.status(500).json({ error: "Failed to create article" });
  }
});

router.put("/kb/articles/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, content, category, tags, isPublished, sortOrder } = req.body;
    const [updated] = await db.update(knowledgeBaseArticlesTable).set({
      title, content, category, tags, isPublished, sortOrder,
      publishedAt: isPublished ? new Date() : undefined,
      updatedAt: new Date(),
    }).where(eq(knowledgeBaseArticlesTable.id, req.params.id)).returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update article" });
  }
});

router.delete("/kb/articles/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.update(knowledgeBaseArticlesTable).set({ deletedAt: new Date() })
      .where(eq(knowledgeBaseArticlesTable.id, req.params.id));
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to delete article" });
  }
});

export default router;
