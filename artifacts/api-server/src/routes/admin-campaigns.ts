/**
 * Admin: Campaign Management (Email, SMS, Push, Promotions)
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  campaignsTable, campaignLogsTable,
  emailTemplatesTable, smsTemplatesTable, pushTemplatesTable,
  auditLogsTable,
} from "@workspace/db/schema";
import { eq, desc, isNull, sql } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

// ── Campaigns ────────────────────────────────────────────────────────────────

router.get("/", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const campaigns = await db.select().from(campaignsTable)
      .where(isNull(campaignsTable.deletedAt))
      .orderBy(desc(campaignsTable.createdAt));
    res.json(campaigns);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch campaigns" });
  }
});

router.get("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [campaign] = await db.select().from(campaignsTable)
      .where(eq(campaignsTable.id, req.params.id)).limit(1);
    if (!campaign) { res.status(404).json({ error: "Not found" }); return; }

    const logs = await db.select().from(campaignLogsTable)
      .where(eq(campaignLogsTable.campaignId, campaign.id))
      .orderBy(desc(campaignLogsTable.createdAt)).limit(100);

    res.json({ campaign, logs });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch campaign" });
  }
});

router.post("/", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name, description, type, targetSegmentId, targetCountries = [],
      targetUserRoles = [], subjectLine, previewText, contentData = {},
      scheduledAt, expiresAt, budget,
    } = req.body;
    if (!name || !type) { res.status(400).json({ error: "name and type required" }); return; }

    const [campaign] = await db.insert(campaignsTable).values({
      name, description, type, targetSegmentId, targetCountries,
      targetUserRoles, subjectLine, previewText, contentData,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      budget,
      createdById: req.userId,
    }).returning();
    res.status(201).json(campaign);
  } catch (e) {
    res.status(500).json({ error: "Failed to create campaign" });
  }
});

router.put("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, status, subjectLine, previewText, contentData, scheduledAt, expiresAt } = req.body;
    const [before] = await db.select().from(campaignsTable).where(eq(campaignsTable.id, req.params.id)).limit(1);
    if (!before) { res.status(404).json({ error: "Not found" }); return; }

    const [updated] = await db.update(campaignsTable).set({
      name, description, status, subjectLine, previewText, contentData,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      updatedAt: new Date(),
    }).where(eq(campaignsTable.id, req.params.id)).returning();

    await db.insert(auditLogsTable).values({
      userId: req.userId, action: "campaign_updated",
      entity: "campaigns", entityId: req.params.id as any,
      before: before as any, after: updated as any, severity: "info",
    }).catch(() => {});

    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update campaign" });
  }
});

router.post("/:id/activate", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [updated] = await db.update(campaignsTable)
      .set({ status: "active", startedAt: new Date(), updatedAt: new Date() })
      .where(eq(campaignsTable.id, req.params.id)).returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to activate campaign" });
  }
});

router.post("/:id/pause", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [updated] = await db.update(campaignsTable)
      .set({ status: "paused", updatedAt: new Date() })
      .where(eq(campaignsTable.id, req.params.id)).returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to pause campaign" });
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.update(campaignsTable)
      .set({ deletedAt: new Date() })
      .where(eq(campaignsTable.id, req.params.id));
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to delete campaign" });
  }
});

// ── Email Templates ──────────────────────────────────────────────────────────

router.get("/templates/email", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const templates = await db.select().from(emailTemplatesTable)
      .orderBy(emailTemplatesTable.name);
    res.json(templates);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch email templates" });
  }
});

router.post("/templates/email", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, slug, subject, previewText, htmlContent, textContent, variables = [], category = "transactional" } = req.body;
    if (!name || !slug || !subject || !htmlContent) { res.status(400).json({ error: "Required fields missing" }); return; }
    const [tmpl] = await db.insert(emailTemplatesTable).values({
      name, slug, subject, previewText, htmlContent, textContent, variables, category,
    }).onConflictDoNothing().returning();
    res.status(201).json(tmpl);
  } catch (e) {
    res.status(500).json({ error: "Failed to create email template" });
  }
});

router.put("/templates/email/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, subject, previewText, htmlContent, textContent, variables, category, isActive } = req.body;
    const [updated] = await db.update(emailTemplatesTable)
      .set({ name, subject, previewText, htmlContent, textContent, variables, category, isActive, updatedAt: new Date() })
      .where(eq(emailTemplatesTable.id, req.params.id)).returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update email template" });
  }
});

// ── SMS Templates ────────────────────────────────────────────────────────────

router.get("/templates/sms", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const templates = await db.select().from(smsTemplatesTable).orderBy(smsTemplatesTable.name);
    res.json(templates);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch SMS templates" });
  }
});

router.post("/templates/sms", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, slug, content, variables = [], category = "transactional" } = req.body;
    if (!name || !slug || !content) { res.status(400).json({ error: "Required fields missing" }); return; }
    const [tmpl] = await db.insert(smsTemplatesTable).values({ name, slug, content, variables, category })
      .onConflictDoNothing().returning();
    res.status(201).json(tmpl);
  } catch (e) {
    res.status(500).json({ error: "Failed to create SMS template" });
  }
});

// ── Push Templates ───────────────────────────────────────────────────────────

router.get("/templates/push", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const templates = await db.select().from(pushTemplatesTable).orderBy(pushTemplatesTable.name);
    res.json(templates);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch push templates" });
  }
});

router.post("/templates/push", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, slug, title, body, imageUrl, actionUrl, variables = [], category = "transactional" } = req.body;
    if (!name || !slug || !title || !body) { res.status(400).json({ error: "Required fields missing" }); return; }
    const [tmpl] = await db.insert(pushTemplatesTable).values({ name, slug, title, body, imageUrl, actionUrl, variables, category })
      .onConflictDoNothing().returning();
    res.status(201).json(tmpl);
  } catch (e) {
    res.status(500).json({ error: "Failed to create push template" });
  }
});

export default router;
