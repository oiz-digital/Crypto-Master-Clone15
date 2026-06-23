import { Router } from "express";
import { db } from "@workspace/db";
import { institutionAccountsTable, subAccountsTable } from "@workspace/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { z } from "zod";

const router = Router();
router.use(requireAuth as any);

router.get("/profile", async (req: AuthRequest, res) => {
  const [inst] = await db.select().from(institutionAccountsTable)
    .where(eq(institutionAccountsTable.userId, req.userId!));
  res.json({ institution: inst ?? null });
});

router.post("/register", async (req: AuthRequest, res) => {
  const body = z.object({
    companyName: z.string().min(2),
    companyType: z.string().optional(),
    registrationNumber: z.string().optional(),
    country: z.string().optional(),
    contactEmail: z.string().email(),
    contactPhone: z.string().optional(),
  }).parse(req.body);

  const exists = await db.select().from(institutionAccountsTable)
    .where(eq(institutionAccountsTable.userId, req.userId!));
  if (exists.length > 0) return void res.status(409).json({ error: "Institution account already registered" });

  const [inst] = await db.insert(institutionAccountsTable).values({
    userId: req.userId!, ...body,
  }).returning();
  res.json({ institution: inst });
});

// Sub-accounts
router.get("/sub-accounts", async (req: AuthRequest, res) => {
  const subs = await db.select().from(subAccountsTable)
    .where(eq(subAccountsTable.parentUserId, req.userId!))
    .orderBy(desc(subAccountsTable.createdAt));
  res.json({ subAccounts: subs });
});

router.post("/sub-accounts", async (req: AuthRequest, res) => {
  const body = z.object({
    label: z.string().min(1),
    email: z.string().email().optional(),
    canTrade: z.boolean().default(true),
    canWithdraw: z.boolean().default(false),
    canDeposit: z.boolean().default(true),
    canAccessApi: z.boolean().default(false),
  }).parse(req.body);

  const [sub] = await db.insert(subAccountsTable).values({
    parentUserId: req.userId!, ...body,
  }).returning();
  res.json({ subAccount: sub });
});

router.patch("/sub-accounts/:id", async (req: AuthRequest, res) => {
  const body = z.object({
    canTrade: z.boolean().optional(),
    canWithdraw: z.boolean().optional(),
    canDeposit: z.boolean().optional(),
    canAccessApi: z.boolean().optional(),
    status: z.enum(["active", "suspended"]).optional(),
  }).parse(req.body);

  const [updated] = await db.update(subAccountsTable).set({ ...body, updatedAt: new Date() })
    .where(and(eq(subAccountsTable.id, req.params.id), eq(subAccountsTable.parentUserId, req.userId!)))
    .returning();
  if (!updated) return void res.status(404).json({ error: "Sub-account not found" });
  res.json({ subAccount: updated });
});

router.delete("/sub-accounts/:id", async (req: AuthRequest, res) => {
  await db.update(subAccountsTable).set({ status: "deleted", deletedAt: new Date() })
    .where(and(eq(subAccountsTable.id, req.params.id), eq(subAccountsTable.parentUserId, req.userId!)));
  res.json({ success: true });
});

export default router;
