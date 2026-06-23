/**
 * Theme API — public read + admin write
 * GET  /api/v1/theme              → returns current themeConfig (public)
 * PUT  /api/v1/admin/theme        → saves themeConfig (admin only)
 * DELETE /api/v1/admin/theme/reset → resets to default
 */
import { Router, Response, Request } from "express";
import { db } from "@workspace/db";
import { exchangeSettingsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { settingsCache } from "../lib/settings-cache";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

export const themePublicRouter = Router();
export const themeAdminRouter = Router();

const DEFAULT_THEME = {
  mode: "dark",
  preset: "Zebvix Dark",
  primaryHsl: "221 83% 53%",
  secondaryHsl: "222 47% 18%",
  accentHsl: "262 80% 60%",
  successHsl: "142 71% 45%",
  warningHsl: "42 95% 58%",
  dangerHsl: "348 83% 47%",
  infoHsl: "200 95% 50%",
  buyHsl: "142 71% 45%",
  sellHsl: "348 83% 47%",
  radius: 8,
  glassOpacity: 80,
  blurStrength: 8,
  animationSpeed: 200,
  fontFamily: "Inter",
  sidebarStyle: "glass",
  cardStyle: "glass",
  tableStyle: "default",
};

// GET /api/v1/theme  — public
themePublicRouter.get("/", async (_req: Request, res: Response): Promise<void> => {
  const settings = await settingsCache.get();
  res.json({
    theme: settings.theme,
    themeConfig: (settings as any).themeConfig ?? DEFAULT_THEME,
    exchangeName: settings.exchangeName,
    logoUrl: settings.logoUrl,
    faviconUrl: settings.faviconUrl,
  });
});

// PUT /api/v1/admin/theme  — admin only
themeAdminRouter.use(requireAdmin as any);

themeAdminRouter.get("/", async (_req: AuthRequest, res: Response): Promise<void> => {
  const settings = await settingsCache.get();
  res.json({
    theme: settings.theme,
    themeConfig: (settings as any).themeConfig ?? DEFAULT_THEME,
    exchangeName: settings.exchangeName,
    logoUrl: settings.logoUrl,
    faviconUrl: settings.faviconUrl,
  });
});

themeAdminRouter.put("/", async (req: AuthRequest, res: Response): Promise<void> => {
  const { themeConfig, exchangeName, logoUrl, faviconUrl } = req.body;

  if (!themeConfig || typeof themeConfig !== "object") {
    res.status(400).json({ error: "themeConfig is required" });
    return;
  }

  const settings = await settingsCache.get();
  const updates: Record<string, any> = { themeConfig };
  if (exchangeName !== undefined) updates.exchangeName = exchangeName;
  if (logoUrl !== undefined) updates.logoUrl = logoUrl;
  if (faviconUrl !== undefined) updates.faviconUrl = faviconUrl;
  if (themeConfig.mode) updates.theme = themeConfig.mode === "light" ? "light" : "dark";

  await db.update(exchangeSettingsTable)
    .set({ ...updates, updatedAt: new Date() } as any)
    .where(eq(exchangeSettingsTable.id, settings.id));

  settingsCache.invalidate();
  res.json({ ok: true, themeConfig });
});

themeAdminRouter.delete("/reset", async (req: AuthRequest, res: Response): Promise<void> => {
  const settings = await settingsCache.get();
  await db.update(exchangeSettingsTable)
    .set({ themeConfig: DEFAULT_THEME as any, theme: "dark", updatedAt: new Date() })
    .where(eq(exchangeSettingsTable.id, settings.id));
  settingsCache.invalidate();
  res.json({ ok: true, themeConfig: DEFAULT_THEME });
});
