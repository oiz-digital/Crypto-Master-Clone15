import { Router } from "express";
import { db } from "@workspace/db";
import {
  usersTable, tickersTable, walletsTable,
  walletTransactionsTable, ordersTable,
  mobileSettingsTable, qrLoginSessionsTable, mobileDevicesTable,
} from "@workspace/db/schema";
import { eq, desc, asc, and, sql } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middlewares/auth.middleware";
import { verifyPassword } from "../lib/auth";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET ?? "zebvix-secret-key";
const JWT_EXPIRY = "15m";
const JWT_REFRESH_EXPIRY = "30d";

function signAccess(userId: string, role: string) {
  return jwt.sign({ sub: userId, role }, JWT_SECRET, { expiresIn: JWT_EXPIRY });
}
function signRefresh(userId: string) {
  return jwt.sign({ sub: userId, type: "refresh" }, JWT_SECRET, { expiresIn: JWT_REFRESH_EXPIRY });
}

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password, deviceToken, fcmToken, deviceInfo } = req.body as any;
    if (!email || !password) return void res.status(400).json({ error: "Email and password required" });
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));
    if (!user) return void res.status(401).json({ error: "Invalid credentials" });
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) return void res.status(401).json({ error: "Invalid credentials" });
    if (user.status === "suspended" || user.status === "banned") {
      return void res.status(403).json({ error: "Account suspended" });
    }
    const accessToken = signAccess(user.id, user.role);
    const refreshToken = signRefresh(user.id);
    if (deviceToken) {
      const existing = await db.select().from(mobileDevicesTable).where(eq(mobileDevicesTable.deviceToken, deviceToken));
      const deviceData: any = {
        userId: user.id,
        pushToken: fcmToken ?? null,
        fcmToken: fcmToken ?? null,
        deviceName: (deviceInfo as any)?.name ?? null,
        deviceModel: (deviceInfo as any)?.model ?? null,
        manufacturer: (deviceInfo as any)?.manufacturer ?? null,
        osType: (deviceInfo as any)?.os ?? "unknown",
        osVersion: (deviceInfo as any)?.osVersion ?? null,
        appVersion: (deviceInfo as any)?.appVersion ?? null,
        lastSeenAt: new Date(),
        lastIp: req.ip ?? null,
        updatedAt: new Date(),
      };
      if (existing.length > 0) {
        await db.update(mobileDevicesTable).set(deviceData).where(eq(mobileDevicesTable.deviceToken, deviceToken));
      } else {
        await db.insert(mobileDevicesTable).values({ ...deviceData, deviceToken });
      }
    }
    res.json({
      accessToken, refreshToken,
      user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role, avatarUrl: user.avatarUrl },
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/auth/refresh", async (req, res) => {
  try {
    const { refreshToken } = req.body as any;
    if (!refreshToken) return void res.status(400).json({ error: "Refresh token required" });
    const payload = jwt.verify(refreshToken, JWT_SECRET) as any;
    if (payload.type !== "refresh") return void res.status(401).json({ error: "Invalid token type" });
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, payload.sub));
    if (!user) return void res.status(401).json({ error: "User not found" });
    const accessToken = signAccess(user.id, user.role);
    const newRefreshToken = signRefresh(user.id);
    res.json({ accessToken, refreshToken: newRefreshToken });
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
});

router.post("/auth/qr-generate", async (req, res) => {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
  await db.insert(qrLoginSessionsTable).values({ token, status: "pending", expiresAt });
  res.json({ token, expiresAt, qrUrl: `zebvix://qr-login?token=${token}` });
});

router.post("/auth/qr-scan", requireAuth as any, async (req: AuthRequest, res) => {
  const { token } = req.body as any;
  if (!token) return void res.status(400).json({ error: "Token required" });
  const [session] = await db.select().from(qrLoginSessionsTable).where(eq(qrLoginSessionsTable.token, token));
  if (!session) return void res.status(404).json({ error: "QR session not found" });
  if (session.status !== "pending") return void res.status(400).json({ error: "QR already used" });
  if (new Date() > session.expiresAt) return void res.status(400).json({ error: "QR expired" });
  await db.update(qrLoginSessionsTable).set({ userId: req.userId!, status: "confirmed", confirmedAt: new Date() }).where(eq(qrLoginSessionsTable.token, token));
  res.json({ success: true });
});

router.get("/auth/qr-poll/:token", async (req, res) => {
  const [session] = await db.select().from(qrLoginSessionsTable).where(eq(qrLoginSessionsTable.token, req.params.token));
  if (!session) return void res.status(404).json({ error: "Not found" });
  if (new Date() > session.expiresAt) return void res.json({ status: "expired" });
  if (session.status === "confirmed" && session.userId) {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, session.userId));
    if (!user) return void res.json({ status: session.status });
    const accessToken = signAccess(user.id, user.role);
    const refreshToken = signRefresh(user.id);
    await db.update(qrLoginSessionsTable).set({ status: "used" }).where(eq(qrLoginSessionsTable.token, req.params.token));
    return void res.json({ status: "confirmed", accessToken, refreshToken, user: { id: user.id, email: user.email, firstName: user.firstName, role: user.role } });
  }
  res.json({ status: session.status });
});

router.use(requireAuth as any);

router.get("/user/me", async (req: AuthRequest, res) => {
  const [user] = await db.select({
    id: usersTable.id, email: usersTable.email, firstName: usersTable.firstName,
    lastName: usersTable.lastName, phone: usersTable.phone, role: usersTable.role,
    status: usersTable.status, kycStatus: usersTable.kycStatus, kycLevel: usersTable.kycLevel,
    twoFactorEnabled: usersTable.twoFactorEnabled, avatarUrl: usersTable.avatarUrl,
    emailVerified: usersTable.emailVerified, referralCode: usersTable.referralCode,
    createdAt: usersTable.createdAt,
  }).from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) return void res.status(404).json({ error: "User not found" });
  res.json({ user });
});

router.put("/user/profile", async (req: AuthRequest, res) => {
  const { firstName, lastName, phone, avatarUrl } = req.body as any;
  const updates: any = {};
  if (firstName) updates.firstName = firstName;
  if (lastName) updates.lastName = lastName;
  if (phone) updates.phone = phone;
  if (avatarUrl) updates.avatarUrl = avatarUrl;
  if (Object.keys(updates).length === 0) return void res.status(400).json({ error: "Nothing to update" });
  await db.update(usersTable).set(updates).where(eq(usersTable.id, req.userId!));
  res.json({ success: true });
});

router.get("/dashboard", async (req: AuthRequest, res) => {
  const [balances, recentOrders, recentTrades, tickers] = await Promise.all([
    db.select().from(walletsTable).where(eq(walletsTable.userId, req.userId!)),
    db.select().from(ordersTable).where(eq(ordersTable.userId, req.userId!)).orderBy(desc(ordersTable.createdAt)).limit(5),
    db.select().from(ordersTable).where(and(eq(ordersTable.userId, req.userId!), eq(ordersTable.status, "filled"))).orderBy(desc(ordersTable.updatedAt)).limit(5),
    db.select().from(tickersTable).orderBy(desc(tickersTable.volume)).limit(10),
  ]);
  const [settings] = await db.select().from(mobileSettingsTable).where(eq(mobileSettingsTable.userId, req.userId!));
  const hideBalance = settings?.hideBalance ?? false;
  res.json({ balances: hideBalance ? [] : balances, recentOrders, recentTrades, trendingMarkets: tickers });
});

router.get("/market/tickers", async (_req, res) => {
  const tickers = await db.select().from(tickersTable).orderBy(desc(tickersTable.volume));
  res.json({ tickers });
});

router.get("/market/trending", async (_req, res) => {
  const tickers = await db.select().from(tickersTable).orderBy(desc(tickersTable.volume)).limit(20);
  res.json({ tickers });
});

router.get("/market/gainers", async (_req, res) => {
  const tickers = await db.select().from(tickersTable).orderBy(desc(tickersTable.priceChangePercent)).limit(20);
  res.json({ tickers });
});

router.get("/market/losers", async (_req, res) => {
  const tickers = await db.select().from(tickersTable).orderBy(asc(tickersTable.priceChangePercent)).limit(20);
  res.json({ tickers });
});

router.get("/market/favorites", async (req: AuthRequest, res) => {
  const [settings] = await db.select().from(mobileSettingsTable).where(eq(mobileSettingsTable.userId, req.userId!));
  const favMarkets = settings?.favoriteMarkets ?? [];
  if (favMarkets.length === 0) return void res.json({ tickers: [] });
  const tickers = await db.select().from(tickersTable).where(sql`${tickersTable.symbol} = ANY(${favMarkets})`);
  res.json({ tickers });
});

router.post("/market/favorites", async (req: AuthRequest, res) => {
  const { symbol } = req.body as any;
  if (!symbol) return void res.status(400).json({ error: "Symbol required" });
  const [existing] = await db.select().from(mobileSettingsTable).where(eq(mobileSettingsTable.userId, req.userId!));
  if (!existing) {
    await db.insert(mobileSettingsTable).values({ userId: req.userId!, favoriteMarkets: [symbol] });
  } else {
    const updated = Array.from(new Set([...existing.favoriteMarkets, symbol]));
    await db.update(mobileSettingsTable).set({ favoriteMarkets: updated }).where(eq(mobileSettingsTable.userId, req.userId!));
  }
  res.json({ success: true });
});

router.delete("/market/favorites/:symbol", async (req: AuthRequest, res) => {
  const { symbol } = req.params;
  const [existing] = await db.select().from(mobileSettingsTable).where(eq(mobileSettingsTable.userId, req.userId!));
  if (existing) {
    const updated = existing.favoriteMarkets.filter((s: string) => s !== symbol);
    await db.update(mobileSettingsTable).set({ favoriteMarkets: updated }).where(eq(mobileSettingsTable.userId, req.userId!));
  }
  res.json({ success: true });
});

router.get("/wallet/balances", async (req: AuthRequest, res) => {
  const balances = await db.select().from(walletsTable).where(eq(walletsTable.userId, req.userId!));
  res.json({ balances });
});

router.get("/wallet/transactions", async (req: AuthRequest, res) => {
  const limit = Number((req.query as any).limit) || 20;
  const offset = Number((req.query as any).offset) || 0;
  const txs = await db.select().from(walletTransactionsTable).where(eq(walletTransactionsTable.userId, req.userId!)).orderBy(desc(walletTransactionsTable.createdAt)).limit(limit).offset(offset);
  res.json({ transactions: txs });
});

router.get("/wallet/qr/:coin", async (req: AuthRequest, res) => {
  const { coin } = req.params;
  const [wallet] = await db.select().from(walletsTable).where(and(eq(walletsTable.userId, req.userId!), eq(walletsTable.coin, coin)));
  if (!wallet) return void res.status(404).json({ error: "Wallet not found" });
  const address = `${req.userId!}-${coin}`;
  res.json({ coin, address, qrUrl: `zebvix://deposit?coin=${coin}&address=${address}` });
});

router.get("/referral", async (req: AuthRequest, res) => {
  const [user] = await db.select({ referralCode: usersTable.referralCode, firstName: usersTable.firstName }).from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) return void res.status(404).json({ error: "User not found" });
  const referralUrl = `https://app.zebvix.com/register?ref=${user.referralCode}`;
  res.json({ referralCode: user.referralCode, referralUrl, qrUrl: `zebvix://referral?code=${user.referralCode}` });
});

router.get("/settings", async (req: AuthRequest, res) => {
  const [settings] = await db.select().from(mobileSettingsTable).where(eq(mobileSettingsTable.userId, req.userId!));
  res.json({ settings: settings ?? { userId: req.userId! } });
});

router.put("/settings", async (req: AuthRequest, res) => {
  const updates = req.body as any;
  const allowed = ["theme", "language", "currency", "timezone", "biometricEnabled", "pinEnabled", "autoLockMinutes", "hideBalance", "pushOrderFilled", "pushDeposit", "pushWithdrawal", "pushPriceAlert", "pushSecurity", "pushMarketing", "favoriteCoins"];
  const filtered: any = {};
  for (const key of allowed) { if (key in updates) filtered[key] = updates[key]; }
  filtered.updatedAt = new Date();
  const [existing] = await db.select().from(mobileSettingsTable).where(eq(mobileSettingsTable.userId, req.userId!));
  if (!existing) {
    await db.insert(mobileSettingsTable).values({ userId: req.userId!, ...filtered });
  } else {
    await db.update(mobileSettingsTable).set(filtered).where(eq(mobileSettingsTable.userId, req.userId!));
  }
  res.json({ success: true });
});

export default router;
