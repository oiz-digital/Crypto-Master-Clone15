/**
 * Admin: Notification Settings
 * SMTP, SMS, Push, Telegram, Discord, Webhook configuration.
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { notificationSettingsTable, smtpSettingsTable, auditLogsTable, exchangeSettingsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";
import { settingsCache } from "../lib/settings-cache";

const router = Router();
router.use(requireAdmin as any);

async function logAudit(p: { userId?: string; action: string; entity: string; entityId?: string; before?: object; after?: object; meta?: object; ip?: string }) {
  await db.insert(auditLogsTable).values({
    userId: p.userId, action: p.action, entity: p.entity,
    entityId: p.entityId as any, before: p.before as any, after: p.after as any,
    meta: p.meta ? JSON.stringify(p.meta) : undefined, ipAddress: p.ip, severity: "info",
  }).catch(() => {});
}

const CHANNELS = ["email", "sms", "browser", "push", "telegram", "discord", "webhook"];

// ─── List All Channels ────────────────────────────────────────────────────────

router.get("/channels", async (_req: AuthRequest, res: Response): Promise<void> => {
  const existing = await db.select().from(notificationSettingsTable).orderBy(notificationSettingsTable.channel);
  // Ensure all channels exist in response
  const map = new Map(existing.map(r => [r.channel, r]));
  const result = CHANNELS.map(ch => map.get(ch) ?? {
    channel: ch, isEnabled: false, config: {}, templates: {}, events: {}, rateLimitPerHour: 100,
  });
  res.json(result);
});

// ─── Get / Upsert Channel ─────────────────────────────────────────────────────

router.get("/channels/:channel", async (req: AuthRequest, res: Response): Promise<void> => {
  const [row] = await db.select().from(notificationSettingsTable).where(eq(notificationSettingsTable.channel, req.params.channel)).limit(1);
  res.json(row ?? { channel: req.params.channel, isEnabled: false, config: {}, templates: {}, events: {} });
});

router.put("/channels/:channel", async (req: AuthRequest, res: Response): Promise<void> => {
  const ch = req.params.channel;
  if (!CHANNELS.includes(ch)) { res.status(400).json({ error: `Unknown channel: ${ch}` }); return; }

  const [existing] = await db.select().from(notificationSettingsTable).where(eq(notificationSettingsTable.channel, ch)).limit(1);
  const { isEnabled, config, templates, events, rateLimitPerHour, notes } = req.body;

  const payload: any = {
    channel: ch,
    isEnabled: isEnabled ?? existing?.isEnabled ?? false,
    config: config ? { ...(existing?.config ?? {}), ...config } : (existing?.config ?? {}),
    templates: templates ? { ...(existing?.templates ?? {}), ...templates } : (existing?.templates ?? {}),
    events: events ? { ...(existing?.events ?? {}), ...events } : (existing?.events ?? {}),
    rateLimitPerHour: rateLimitPerHour ?? existing?.rateLimitPerHour ?? 100,
    notes: notes ?? existing?.notes,
    updatedBy: req.userId as any,
    updatedAt: new Date(),
  };

  let result;
  if (existing) {
    [result] = await db.update(notificationSettingsTable).set(payload).where(eq(notificationSettingsTable.channel, ch)).returning();
  } else {
    [result] = await db.insert(notificationSettingsTable).values(payload).returning();
  }

  await logAudit({ userId: req.userId, action: "notification_channel_updated", entity: "notification_settings", before: existing as any, after: result as any, ip: req.ip ?? undefined });
  res.json(result);
});

// ─── Toggle Channel ───────────────────────────────────────────────────────────

router.post("/channels/:channel/toggle", async (req: AuthRequest, res: Response): Promise<void> => {
  const ch = req.params.channel;
  const [existing] = await db.select().from(notificationSettingsTable).where(eq(notificationSettingsTable.channel, ch)).limit(1);

  if (!existing) {
    const [created] = await db.insert(notificationSettingsTable).values({
      channel: ch, isEnabled: true, updatedBy: req.userId as any,
    }).returning();
    res.json({ channel: ch, isEnabled: true });
    return;
  }

  const [updated] = await db.update(notificationSettingsTable)
    .set({ isEnabled: !existing.isEnabled, updatedAt: new Date(), updatedBy: req.userId as any })
    .where(eq(notificationSettingsTable.channel, ch)).returning();

  res.json({ channel: ch, isEnabled: updated!.isEnabled });
});

// ─── SMTP Settings ────────────────────────────────────────────────────────────

router.get("/smtp", async (_req: AuthRequest, res: Response): Promise<void> => {
  const rows = await db.select({
    id: smtpSettingsTable.id,
    name: smtpSettingsTable.name,
    host: smtpSettingsTable.host,
    port: smtpSettingsTable.port,
    secure: smtpSettingsTable.secure,
    useSsl: smtpSettingsTable.useSsl,
    username: smtpSettingsTable.username,
    fromName: smtpSettingsTable.fromName,
    fromEmail: smtpSettingsTable.fromEmail,
    replyEmail: smtpSettingsTable.replyEmail,
    isDefault: smtpSettingsTable.isDefault,
    isActive: smtpSettingsTable.isActive,
    lastTestedAt: smtpSettingsTable.lastTestedAt,
    lastTestResult: smtpSettingsTable.lastTestResult,
    createdAt: smtpSettingsTable.createdAt,
  }).from(smtpSettingsTable).orderBy(desc(smtpSettingsTable.isDefault));
  res.json(rows);
});

router.post("/smtp", async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, host, port, secure, useSsl, username, password, fromName, fromEmail, replyEmail, isDefault } = req.body;
  if (!host || !username || !password || !fromEmail) { res.status(400).json({ error: "host, username, password, fromEmail required" }); return; }

  if (isDefault) {
    await db.update(smtpSettingsTable).set({ isDefault: false }).where(eq(smtpSettingsTable.isDefault, true));
  }

  const [smtp] = await db.insert(smtpSettingsTable).values({
    name: name ?? "Primary SMTP", host, port: port ?? 587,
    secure: secure ?? false, useSsl: useSsl ?? false,
    username, password, fromName: fromName ?? "Zebvix Exchange",
    fromEmail, replyEmail, isDefault: isDefault ?? false,
    updatedBy: req.userId as any,
  }).returning();

  await logAudit({ userId: req.userId, action: "smtp_created", entity: "smtp_settings", entityId: smtp!.id, after: { ...smtp, password: "***" } as any, ip: req.ip ?? undefined });
  // Don't expose password
  res.status(201).json({ ...smtp, password: "***" });
});

router.patch("/smtp/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  const allowed = ["name", "host", "port", "secure", "useSsl", "username", "password", "fromName", "fromEmail", "replyEmail", "isDefault", "isActive"];
  const updates: Record<string, any> = { updatedAt: new Date(), updatedBy: req.userId };
  for (const f of allowed) if (req.body[f] !== undefined) updates[f] = req.body[f];

  if (updates.isDefault) {
    await db.update(smtpSettingsTable).set({ isDefault: false }).where(eq(smtpSettingsTable.isDefault, true));
  }

  const [updated] = await db.update(smtpSettingsTable).set(updates).where(eq(smtpSettingsTable.id, req.params.id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  await logAudit({ userId: req.userId, action: "smtp_updated", entity: "smtp_settings", entityId: req.params.id, ip: req.ip ?? undefined });
  res.json({ ...updated, password: "***" });
});

router.delete("/smtp/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  await db.delete(smtpSettingsTable).where(eq(smtpSettingsTable.id, req.params.id));
  await logAudit({ userId: req.userId, action: "smtp_deleted", entity: "smtp_settings", entityId: req.params.id, ip: req.ip ?? undefined });
  res.json({ message: "SMTP config deleted" });
});

// Test SMTP (mock — real impl needs nodemailer)
router.post("/smtp/:id/test", async (req: AuthRequest, res: Response): Promise<void> => {
  const { to } = req.body;
  const [smtp] = await db.select().from(smtpSettingsTable).where(eq(smtpSettingsTable.id, req.params.id)).limit(1);
  if (!smtp) { res.status(404).json({ error: "Not found" }); return; }

  // Update test timestamp
  await db.update(smtpSettingsTable)
    .set({ lastTestedAt: new Date(), lastTestResult: `Test sent to ${to} at ${new Date().toISOString()}`, updatedAt: new Date() })
    .where(eq(smtpSettingsTable.id, req.params.id));

  // Note: Actual email sending would use nodemailer here
  res.json({ message: `Test email initiated to ${to}`, note: "Configure nodemailer to send real test emails" });
});

// ─── SMS Settings ─────────────────────────────────────────────────────────────

router.get("/sms", async (_req: AuthRequest, res: Response): Promise<void> => {
  const s = await settingsCache.get();
  res.json({ smsConfig: s.smsConfig, otpConfig: s.otpConfig });
});

router.patch("/sms", async (req: AuthRequest, res: Response): Promise<void> => {
  const [existing] = await db.select().from(exchangeSettingsTable).limit(1);
  if (!existing) { res.status(500).json({ error: "Settings not found" }); return; }

  const { smsConfig, otpConfig } = req.body;
  const updates: Record<string, any> = { updatedAt: new Date() };
  if (smsConfig) updates.smsConfig = { ...(existing.smsConfig ?? {}), ...smsConfig };
  if (otpConfig) updates.otpConfig = { ...(existing.otpConfig ?? {}), ...otpConfig };

  await db.update(exchangeSettingsTable).set(updates).where(eq(exchangeSettingsTable.id, existing.id));
  settingsCache.invalidate();
  await logAudit({ userId: req.userId, action: "sms_config_updated", entity: "exchange_settings", ip: req.ip ?? undefined });
  res.json({ message: "SMS config updated" });
});

// Test SMS (mock)
router.post("/sms/test", async (req: AuthRequest, res: Response): Promise<void> => {
  const { phone } = req.body;
  if (!phone) { res.status(400).json({ error: "phone required" }); return; }
  res.json({ message: `Test SMS initiated to ${phone}`, note: "Configure your SMS provider API to send real messages" });
});

export default router;
