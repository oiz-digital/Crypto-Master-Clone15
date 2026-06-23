/**
 * Admin: Marketing Center — Banners, Popups, Announcements, SEO
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  marketingBannersTable, announcementsTable, seoSettingsTable, auditLogsTable,
} from "@workspace/db/schema";
import { eq, desc, isNull, and, eq as eqOp } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

// ── Banners ──────────────────────────────────────────────────────────────────

router.get("/banners", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const banners = await db.select().from(marketingBannersTable)
      .where(isNull(marketingBannersTable.deletedAt))
      .orderBy(marketingBannersTable.sortOrder, desc(marketingBannersTable.createdAt));
    res.json(banners);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch banners" });
  }
});

router.post("/banners", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name, type = "banner", placement = "homepage", title, subtitle, description,
      imageUrl, ctaText, ctaUrl, backgroundColor, targetCountries = [],
      isActive = false, sortOrder = 0, startDate, endDate,
    } = req.body;
    if (!name) { res.status(400).json({ error: "name required" }); return; }
    const [banner] = await db.insert(marketingBannersTable).values({
      name, type, placement, title, subtitle, description,
      imageUrl, ctaText, ctaUrl, backgroundColor, targetCountries,
      isActive, sortOrder,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      createdById: req.userId,
    }).returning();
    res.status(201).json(banner);
  } catch (e) {
    res.status(500).json({ error: "Failed to create banner" });
  }
});

router.put("/banners/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const before = await db.select().from(marketingBannersTable).where(eq(marketingBannersTable.id, req.params.id)).limit(1);
    if (!before[0]) { res.status(404).json({ error: "Not found" }); return; }
    const { name, type, placement, title, subtitle, description, imageUrl, ctaText, ctaUrl,
      backgroundColor, isActive, sortOrder, startDate, endDate } = req.body;
    const [updated] = await db.update(marketingBannersTable).set({
      name, type, placement, title, subtitle, description,
      imageUrl, ctaText, ctaUrl, backgroundColor, isActive, sortOrder,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      updatedAt: new Date(),
    }).where(eq(marketingBannersTable.id, req.params.id)).returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update banner" });
  }
});

router.delete("/banners/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.update(marketingBannersTable).set({ deletedAt: new Date() })
      .where(eq(marketingBannersTable.id, req.params.id));
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to delete banner" });
  }
});

// ── Announcements ────────────────────────────────────────────────────────────

router.get("/announcements", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rows = await db.select().from(announcementsTable)
      .where(isNull(announcementsTable.deletedAt))
      .orderBy(desc(announcementsTable.priority), desc(announcementsTable.createdAt));
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch announcements" });
  }
});

router.post("/announcements", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      title, content, type = "notice", category = "general", priority = 0,
      imageUrl, ctaText, ctaUrl, targetCountries = [], targetUserRoles = [],
      scheduledAt, expiresAt,
    } = req.body;
    if (!title || !content) { res.status(400).json({ error: "title and content required" }); return; }
    const [row] = await db.insert(announcementsTable).values({
      title, content, type, category, priority,
      imageUrl, ctaText, ctaUrl, targetCountries, targetUserRoles,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      createdById: req.userId,
    }).returning();
    res.status(201).json(row);
  } catch (e) {
    res.status(500).json({ error: "Failed to create announcement" });
  }
});

router.put("/announcements/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, content, type, category, priority, isActive, imageUrl, ctaText, ctaUrl,
      targetCountries, targetUserRoles, scheduledAt, expiresAt } = req.body;
    const [updated] = await db.update(announcementsTable).set({
      title, content, type, category, priority, isActive,
      imageUrl, ctaText, ctaUrl, targetCountries, targetUserRoles,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      updatedAt: new Date(),
    }).where(eq(announcementsTable.id, req.params.id)).returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update announcement" });
  }
});

router.delete("/announcements/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.update(announcementsTable).set({ deletedAt: new Date() })
      .where(eq(announcementsTable.id, req.params.id));
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Failed to delete announcement" });
  }
});

// ── SEO Settings ─────────────────────────────────────────────────────────────

router.get("/seo", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rows = await db.select().from(seoSettingsTable).orderBy(seoSettingsTable.pageKey);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch SEO settings" });
  }
});

router.get("/seo/:pageKey", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [row] = await db.select().from(seoSettingsTable)
      .where(eq(seoSettingsTable.pageKey, req.params.pageKey)).limit(1);
    if (!row) { res.status(404).json({ error: "Not found" }); return; }
    res.json(row);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch SEO setting" });
  }
});

router.put("/seo/:pageKey", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      pagePath, title, description, keywords, ogTitle, ogDescription, ogImage,
      twitterCard, twitterTitle, twitterDescription, canonicalUrl,
      noIndex, noFollow, schemaMarkup,
    } = req.body;

    const existing = await db.select().from(seoSettingsTable)
      .where(eq(seoSettingsTable.pageKey, req.params.pageKey)).limit(1);

    let result;
    if (existing[0]) {
      [result] = await db.update(seoSettingsTable).set({
        pagePath, title, description, keywords, ogTitle, ogDescription, ogImage,
        twitterCard, twitterTitle, twitterDescription, canonicalUrl,
        noIndex, noFollow, schemaMarkup, updatedAt: new Date(),
      }).where(eq(seoSettingsTable.pageKey, req.params.pageKey)).returning();
    } else {
      [result] = await db.insert(seoSettingsTable).values({
        pageKey: req.params.pageKey, pagePath: pagePath || `/${req.params.pageKey}`,
        title, description, keywords, ogTitle, ogDescription, ogImage,
        twitterCard, twitterTitle, twitterDescription, canonicalUrl,
        noIndex, noFollow, schemaMarkup,
      }).returning();
    }

    await db.insert(auditLogsTable).values({
      userId: req.userId, action: "seo_updated",
      entity: "seo_settings", entityId: result.id as any,
      severity: "info",
    }).catch(() => {});

    res.json(result);
  } catch (e) {
    res.status(500).json({ error: "Failed to update SEO settings" });
  }
});

export default router;
