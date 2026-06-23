/**
 * Admin: Compliance Center
 * AML/KYC/Risk-score case management, compliance dashboard.
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  complianceCasesTable, kycTable, usersTable, auditLogsTable, userFeeOverridesTable,
} from "@workspace/db/schema";
import { eq, desc, and, sql, gte, lte, ne } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";

const router = Router();
router.use(requireAdmin as any);

async function logAudit(p: { userId?: string; action: string; entity: string; entityId?: string; before?: object; after?: object; ip?: string }) {
  await db.insert(auditLogsTable).values({
    userId: p.userId, action: p.action, entity: p.entity,
    entityId: p.entityId as any, before: p.before as any, after: p.after as any,
    ipAddress: p.ip, severity: "warning",
  }).catch(() => {});
}

// ─── Compliance Dashboard ─────────────────────────────────────────────────────

router.get("/dashboard", async (_req: AuthRequest, res: Response): Promise<void> => {
  const [totalCases] = await db.select({ count: sql<number>`count(*)::int` }).from(complianceCasesTable);
  const [openCases] = await db.select({ count: sql<number>`count(*)::int` }).from(complianceCasesTable).where(eq(complianceCasesTable.status, "open"));
  const [highRisk] = await db.select({ count: sql<number>`count(*)::int` }).from(complianceCasesTable)
    .where(and(eq(complianceCasesTable.riskLevel, "high"), ne(complianceCasesTable.status, "closed" as any)));
  const [critical] = await db.select({ count: sql<number>`count(*)::int` }).from(complianceCasesTable)
    .where(and(eq(complianceCasesTable.riskLevel, "critical"), ne(complianceCasesTable.status, "closed" as any)));

  // KYC queue (valid statuses: none | pending | approved | rejected)
  const [pendingKyc] = await db.select({ count: sql<number>`count(*)::int` }).from(kycTable).where(eq(kycTable.status, "pending"));
  const [reviewKyc] = await db.select({ count: sql<number>`count(*)::int` }).from(kycTable).where(eq(kycTable.status, "rejected"));

  // By type
  const byType = await db.select({
    caseType: complianceCasesTable.caseType,
    count: sql<number>`count(*)::int`,
    open: sql<number>`count(*) filter (where status != 'closed')::int`,
  }).from(complianceCasesTable)
    .groupBy(complianceCasesTable.caseType)
    .orderBy(desc(sql`count(*)`));

  // Recent
  const recent = await db.select({
    case: complianceCasesTable, email: usersTable.email,
  }).from(complianceCasesTable)
    .leftJoin(usersTable, eq(complianceCasesTable.userId, usersTable.id))
    .orderBy(desc(complianceCasesTable.updatedAt)).limit(5);

  res.json({
    stats: {
      totalCases: totalCases?.count ?? 0,
      openCases: openCases?.count ?? 0,
      highRisk: highRisk?.count ?? 0,
      critical: critical?.count ?? 0,
      pendingKyc: pendingKyc?.count ?? 0,
      reviewKyc: reviewKyc?.count ?? 0,
    },
    byType, recent,
  });
});

// ─── List Cases ───────────────────────────────────────────────────────────────

router.get("/cases", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const { status, caseType, riskLevel, priority, userId } = req.query as Record<string, string>;

  const conds: any[] = [];
  if (status) conds.push(eq(complianceCasesTable.status, status));
  if (caseType) conds.push(eq(complianceCasesTable.caseType, caseType));
  if (riskLevel) conds.push(eq(complianceCasesTable.riskLevel, riskLevel));
  if (priority) conds.push(eq(complianceCasesTable.priority, priority));
  if (userId) conds.push(eq(complianceCasesTable.userId, userId));

  const rows = await db.select({
    case: complianceCasesTable, email: usersTable.email,
    name: sql<string>`concat(${usersTable.firstName}, ' ', ${usersTable.lastName})`,
  }).from(complianceCasesTable)
    .leftJoin(usersTable, eq(complianceCasesTable.userId, usersTable.id))
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(desc(complianceCasesTable.updatedAt))
    .limit(limit).offset((page - 1) * limit);

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` })
    .from(complianceCasesTable).where(conds.length > 0 ? and(...conds) : undefined);

  res.json({ data: rows, total, page, limit });
});

// ─── Get Single Case ──────────────────────────────────────────────────────────

router.get("/cases/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  const [row] = await db.select({
    case: complianceCasesTable, email: usersTable.email,
  }).from(complianceCasesTable)
    .leftJoin(usersTable, eq(complianceCasesTable.userId, usersTable.id))
    .where(eq(complianceCasesTable.id, req.params.id)).limit(1);
  if (!row) { res.status(404).json({ error: "Case not found" }); return; }
  res.json(row);
});

// ─── Create Case ──────────────────────────────────────────────────────────────

router.post("/cases", async (req: AuthRequest, res: Response): Promise<void> => {
  const { userId, userEmail, caseType, title, description, riskScore, riskLevel, priority, evidence, tags, dueAt } = req.body;
  if (!userId || !caseType || !title) { res.status(400).json({ error: "userId, caseType, title required" }); return; }

  const [c] = await db.insert(complianceCasesTable).values({
    userId, userEmail, caseType, title, description,
    riskScore: riskScore ?? 0, riskLevel: riskLevel ?? "low",
    priority: priority ?? "normal", evidence: evidence ?? {},
    tags: tags ?? [], dueAt: dueAt ? new Date(dueAt) : undefined,
  }).returning();

  await logAudit({ userId: req.userId, action: "compliance_case_created", entity: "compliance_cases", entityId: c!.id, after: c as any, ip: req.ip ?? undefined });
  res.status(201).json(c);
});

// ─── Update Case ──────────────────────────────────────────────────────────────

router.patch("/cases/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  const [existing] = await db.select().from(complianceCasesTable).where(eq(complianceCasesTable.id, req.params.id)).limit(1);
  if (!existing) { res.status(404).json({ error: "Case not found" }); return; }

  const { status, riskScore, riskLevel, priority, assignedTo, resolution, resolutionNotes, notes, tags } = req.body;
  const updates: any = { updatedAt: new Date() };
  if (status !== undefined) {
    updates.status = status;
    if (status === "closed") { updates.closedAt = new Date(); updates.closedBy = req.userId; }
    if (["cleared", "flagged", "closed"].includes(status)) {
      updates.reviewedBy = req.userId; updates.reviewedAt = new Date();
    }
  }
  if (riskScore !== undefined) updates.riskScore = riskScore;
  if (riskLevel !== undefined) updates.riskLevel = riskLevel;
  if (priority !== undefined) updates.priority = priority;
  if (assignedTo !== undefined) { updates.assignedTo = assignedTo; updates.assignedAt = new Date(); }
  if (resolution !== undefined) updates.resolution = resolution;
  if (resolutionNotes !== undefined) updates.resolutionNotes = resolutionNotes;
  if (tags !== undefined) updates.tags = tags;

  const [updated] = await db.update(complianceCasesTable).set(updates).where(eq(complianceCasesTable.id, req.params.id)).returning();
  await logAudit({ userId: req.userId, action: "compliance_case_updated", entity: "compliance_cases", entityId: req.params.id, before: existing as any, after: updated as any, ip: req.ip ?? undefined });
  res.json(updated);
});

// ─── KYC Queue ────────────────────────────────────────────────────────────────

router.get("/kyc-queue", async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const { status } = req.query as Record<string, string>;

  const conds: any[] = [];
  const kycStatus = (status && ["none", "pending", "approved", "rejected"].includes(status)) ? status : "pending";
  conds.push(eq(kycTable.status, kycStatus as any));

  const rows = await db.select({
    kyc: kycTable, email: usersTable.email,
    name: sql<string>`concat(${usersTable.firstName}, ' ', ${usersTable.lastName})`,
  }).from(kycTable)
    .leftJoin(usersTable, eq(kycTable.userId, usersTable.id))
    .where(conds.length > 0 ? and(...conds) : undefined)
    .orderBy(desc(kycTable.submittedAt))
    .limit(limit).offset((page - 1) * limit);

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` })
    .from(kycTable).where(conds.length > 0 ? and(...conds) : undefined);

  res.json({ data: rows, total, page, limit });
});

// ─── User Risk Profile ────────────────────────────────────────────────────────

router.get("/users/:userId/risk-profile", async (req: AuthRequest, res: Response): Promise<void> => {
  const uid = req.params.userId;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, uid)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  const [kyc] = await db.select().from(kycTable).where(eq(kycTable.userId, uid)).orderBy(desc(kycTable.updatedAt)).limit(1);
  const cases = await db.select().from(complianceCasesTable).where(eq(complianceCasesTable.userId, uid)).orderBy(desc(complianceCasesTable.createdAt)).limit(5);
  const [feeOverride] = await db.select().from(userFeeOverridesTable).where(eq(userFeeOverridesTable.userId, uid)).limit(1);

  // Compute aggregate risk score
  const openCritical = cases.filter(c => c.riskLevel === "critical" && c.status !== "closed").length;
  const openHigh = cases.filter(c => c.riskLevel === "high" && c.status !== "closed").length;
  const riskScore = Math.min(100, openCritical * 30 + openHigh * 15 + (user.status === "suspended" || user.status === "banned" ? 50 : 0));

  res.json({ user, kyc, cases, feeOverride, computedRiskScore: riskScore });
});

export default router;
