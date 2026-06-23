import { Router } from "express";
import { db } from "@workspace/db";
import { vipLevelsTable, userVipTable, usersTable } from "@workspace/db/schema";
import { eq, asc, desc } from "drizzle-orm";
import { requireAuth, requireAdmin, AuthRequest } from "../middlewares/auth.middleware";

const router = Router();

router.get("/levels", async (req, res) => {
  const levels = await db.select().from(vipLevelsTable).orderBy(asc(vipLevelsTable.level));
  res.json({ levels });
});

router.get("/leaderboard", async (req, res) => {
  const limit = Number((req.query as any).limit) || 50;
  const rows = await db
    .select({
      userId: userVipTable.userId,
      vipLevel: userVipTable.vipLevel,
      thirtyDayVolume: userVipTable.thirtyDayVolume,
      lifetimeVolume: userVipTable.lifetimeVolume,
      email: usersTable.email,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
    })
    .from(userVipTable)
    .leftJoin(usersTable, eq(userVipTable.userId, usersTable.id))
    .orderBy(desc(userVipTable.lifetimeVolume))
    .limit(limit);
  res.json({ leaderboard: rows });
});

router.use(requireAuth as any);

router.get("/my-vip", async (req: AuthRequest, res) => {
  const [vip] = await db.select().from(userVipTable).where(eq(userVipTable.userId, req.userId!));
  const levels = await db.select().from(vipLevelsTable).orderBy(asc(vipLevelsTable.level));
  const currentLevel = levels.find(l => l.level === (vip?.vipLevel ?? 0));
  const nextLevel = levels.find(l => l.level === (vip?.vipLevel ?? 0) + 1);
  res.json({
    vip: vip ?? { userId: req.userId!, vipLevel: 0, thirtyDayVolume: "0", lifetimeVolume: "0" },
    currentLevel,
    nextLevel: nextLevel ?? null,
    levels,
  });
});

router.get("/benefits/:level", async (req: AuthRequest, res) => {
  const level = Number(req.params.level);
  const [lvl] = await db.select().from(vipLevelsTable).where(eq(vipLevelsTable.level, level));
  if (!lvl) return void res.status(404).json({ error: "Level not found" });
  res.json({ level: lvl });
});

router.get("/my-rank", async (req: AuthRequest, res) => {
  const all = await db
    .select({ userId: userVipTable.userId, lifetimeVolume: userVipTable.lifetimeVolume })
    .from(userVipTable)
    .orderBy(desc(userVipTable.lifetimeVolume));
  const rank = all.findIndex(r => r.userId === req.userId!) + 1;
  res.json({ rank: rank > 0 ? rank : null, total: all.length });
});

router.use(requireAdmin as any);

router.post("/upgrade/:userId", async (req: AuthRequest, res) => {
  const { userId } = req.params;
  const { level } = req.body as { level: number };
  const [lvl] = await db.select().from(vipLevelsTable).where(eq(vipLevelsTable.level, level));
  if (!lvl) return void res.status(400).json({ error: "Invalid VIP level" });
  const existing = await db.select().from(userVipTable).where(eq(userVipTable.userId, userId));
  if (existing.length > 0) {
    await db.update(userVipTable).set({ vipLevel: level }).where(eq(userVipTable.userId, userId));
  } else {
    await db.insert(userVipTable).values({ userId, vipLevel: level } as any);
  }
  res.json({ success: true, userId, level });
});

export default router;
