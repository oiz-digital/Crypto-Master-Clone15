import { pgTable, text, timestamp, uuid, decimal, integer, jsonb, boolean, index, uniqueIndex } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

// ─── Treasury Wallets ─────────────────────────────────────────────────────────

export type TreasuryWalletType = "hot" | "warm" | "cold" | "reserve" | "insurance" | "revenue" | "fee" | "settlement" | "liquidity" | "admin";
export type TreasuryTxType = "deposit" | "withdrawal" | "transfer" | "sweep" | "rotation" | "settlement" | "fee_collection" | "admin_credit" | "admin_debit";

export const treasuryWalletsTable = pgTable("treasury_wallets", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  walletType: text("wallet_type").notNull(), // hot | warm | cold | reserve | insurance | revenue | fee | settlement | liquidity | admin
  coin: text("coin").notNull(),
  network: text("network").notNull().default("ethereum"),
  address: text("address"),
  balance: decimal("balance", { precision: 36, scale: 18 }).notNull().default("0"),
  lockedBalance: decimal("locked_balance", { precision: 36, scale: 18 }).notNull().default("0"),
  targetBalance: decimal("target_balance", { precision: 36, scale: 18 }),
  minBalance: decimal("min_balance", { precision: 36, scale: 18 }),
  maxBalance: decimal("max_balance", { precision: 36, scale: 18 }),
  isFrozen: boolean("is_frozen").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  description: text("description"),
  tags: jsonb("tags").$type<string[]>().default([]),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
  lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
  createdBy: uuid("created_by").references(() => usersTable.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("tw_wallet_type_idx").on(t.walletType),
  index("tw_coin_idx").on(t.coin),
  index("tw_is_active_idx").on(t.isActive),
]);

// ─── Treasury Transactions ────────────────────────────────────────────────────

export const treasuryTransactionsTable = pgTable("treasury_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  fromWalletId: uuid("from_wallet_id").references(() => treasuryWalletsTable.id, { onDelete: "set null" }),
  toWalletId: uuid("to_wallet_id").references(() => treasuryWalletsTable.id, { onDelete: "set null" }),
  coin: text("coin").notNull(),
  amount: decimal("amount", { precision: 36, scale: 18 }).notNull(),
  fee: decimal("fee", { precision: 36, scale: 18 }).notNull().default("0"),
  txHash: text("tx_hash"),
  txType: text("tx_type").notNull(), // deposit | withdrawal | transfer | sweep | rotation | settlement | fee_collection
  status: text("status").notNull().default("pending"), // pending | approved | processing | completed | rejected | failed
  description: text("description"),
  notes: text("notes"),
  requiresApproval: boolean("requires_approval").notNull().default(false),
  approvedBy: uuid("approved_by").references(() => usersTable.id, { onDelete: "set null" }),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  rejectedBy: uuid("rejected_by").references(() => usersTable.id, { onDelete: "set null" }),
  rejectedAt: timestamp("rejected_at", { withTimezone: true }),
  rejectedReason: text("rejected_reason"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  initiatedBy: uuid("initiated_by").references(() => usersTable.id, { onDelete: "set null" }),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("tt_from_wallet_idx").on(t.fromWalletId),
  index("tt_to_wallet_idx").on(t.toWalletId),
  index("tt_coin_idx").on(t.coin),
  index("tt_status_idx").on(t.status),
  index("tt_created_at_idx").on(t.createdAt),
]);

// ─── VIP Levels ───────────────────────────────────────────────────────────────

export const vipLevelsTable = pgTable("vip_levels", {
  id: uuid("id").primaryKey().defaultRandom(),
  level: integer("level").notNull().unique(), // 0-9
  name: text("name").notNull(),
  makerFee: decimal("maker_fee", { precision: 10, scale: 6 }).notNull().default("0.001"),
  takerFee: decimal("taker_fee", { precision: 10, scale: 6 }).notNull().default("0.001"),
  minMonthlyVolume: decimal("min_monthly_volume", { precision: 36, scale: 2 }).notNull().default("0"),
  minZbxHolding: decimal("min_zbx_holding", { precision: 36, scale: 8 }).notNull().default("0"),
  withdrawalLimitUsdt: decimal("withdrawal_limit_usdt", { precision: 36, scale: 2 }).notNull().default("50000"),
  referralCommissionPercent: decimal("referral_commission_percent", { precision: 5, scale: 2 }).notNull().default("10"),
  benefits: jsonb("benefits").$type<{
    prioritySupport?: boolean;
    dedicatedManager?: boolean;
    zeroPlatformFee?: boolean;
    customFees?: boolean;
    apiRateLimit?: number;
    maxOpenOrders?: number;
  }>().default({}),
  badgeColor: text("badge_color").notNull().default("#6b7280"),
  badgeIcon: text("badge_icon"),
  isActive: boolean("is_active").notNull().default(true),
  createdBy: uuid("created_by").references(() => usersTable.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("vl_level_idx").on(t.level),
]);

// ─── Exchange Finance (daily snapshots) ───────────────────────────────────────

export const exchangeFinanceTable = pgTable("exchange_finance", {
  id: uuid("id").primaryKey().defaultRandom(),
  date: text("date").notNull(), // YYYY-MM-DD
  coin: text("coin").notNull().default("USDT"),

  // Revenue
  tradingFeeRevenue: decimal("trading_fee_revenue", { precision: 36, scale: 8 }).notNull().default("0"),
  withdrawalFeeRevenue: decimal("withdrawal_fee_revenue", { precision: 36, scale: 8 }).notNull().default("0"),
  depositFeeRevenue: decimal("deposit_fee_revenue", { precision: 36, scale: 8 }).notNull().default("0"),
  listingFeeRevenue: decimal("listing_fee_revenue", { precision: 36, scale: 8 }).notNull().default("0"),
  otherRevenue: decimal("other_revenue", { precision: 36, scale: 8 }).notNull().default("0"),
  totalRevenue: decimal("total_revenue", { precision: 36, scale: 8 }).notNull().default("0"),

  // Volume
  tradingVolumeUsdt: decimal("trading_volume_usdt", { precision: 36, scale: 2 }).notNull().default("0"),
  totalDepositsUsdt: decimal("total_deposits_usdt", { precision: 36, scale: 2 }).notNull().default("0"),
  totalWithdrawalsUsdt: decimal("total_withdrawals_usdt", { precision: 36, scale: 2 }).notNull().default("0"),

  // Counts
  tradeCount: integer("trade_count").notNull().default(0),
  depositCount: integer("deposit_count").notNull().default(0),
  withdrawalCount: integer("withdrawal_count").notNull().default(0),
  activeUsers: integer("active_users").notNull().default(0),
  newUsers: integer("new_users").notNull().default(0),

  // Expenses / Payouts
  referralPayouts: decimal("referral_payouts", { precision: 36, scale: 8 }).notNull().default("0"),
  networkFeesPaid: decimal("network_fees_paid", { precision: 36, scale: 8 }).notNull().default("0"),
  totalExpenses: decimal("total_expenses", { precision: 36, scale: 8 }).notNull().default("0"),

  // Net
  netRevenue: decimal("net_revenue", { precision: 36, scale: 8 }).notNull().default("0"),

  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("ef_date_coin_idx").on(t.date, t.coin),
  index("ef_date_idx").on(t.date),
]);

// ─── Notification Settings ────────────────────────────────────────────────────

export const notificationSettingsTable = pgTable("notification_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  channel: text("channel").notNull().unique(), // email | sms | browser | push | telegram | discord | webhook

  isEnabled: boolean("is_enabled").notNull().default(false),
  config: jsonb("config").$type<{
    // email
    fromName?: string; fromEmail?: string; replyTo?: string;
    // sms
    provider?: string; apiUrl?: string; apiKey?: string; senderId?: string;
    // push
    vapidPublicKey?: string; vapidPrivateKey?: string;
    // telegram
    botToken?: string; chatId?: string;
    // discord
    webhookUrl?: string;
    // webhook
    url?: string; secret?: string; headers?: Record<string, string>;
    // generic
    [key: string]: unknown;
  }>().default({}),

  // Templates (per event type)
  templates: jsonb("templates").$type<Record<string, {
    subject?: string;
    body: string;
    isEnabled: boolean;
  }>>().default({}),

  // Events this channel handles
  events: jsonb("events").$type<{
    depositCredit?: boolean;
    withdrawalSubmitted?: boolean;
    withdrawalApproved?: boolean;
    withdrawalRejected?: boolean;
    loginAlert?: boolean;
    newDevice?: boolean;
    kycApproved?: boolean;
    kycRejected?: boolean;
    tradeExecuted?: boolean;
    orderFilled?: boolean;
    priceAlert?: boolean;
    systemAlert?: boolean;
    adminAlert?: boolean;
  }>().default({}),

  rateLimitPerHour: integer("rate_limit_per_hour").notNull().default(100),
  notes: text("notes"),
  updatedBy: uuid("updated_by").references(() => usersTable.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("ns_channel_idx").on(t.channel),
]);

// ─── SMTP Settings (standalone, detailed) ────────────────────────────────────

export const smtpSettingsTable = pgTable("smtp_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().default("Primary SMTP"),
  host: text("host").notNull(),
  port: integer("port").notNull().default(587),
  secure: boolean("secure").notNull().default(false), // TLS
  useSsl: boolean("use_ssl").notNull().default(false),
  username: text("username").notNull(),
  password: text("password").notNull(), // encrypted at rest
  fromName: text("from_name").notNull(),
  fromEmail: text("from_email").notNull(),
  replyEmail: text("reply_email"),
  isDefault: boolean("is_default").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  lastTestedAt: timestamp("last_tested_at", { withTimezone: true }),
  lastTestResult: text("last_test_result"),
  updatedBy: uuid("updated_by").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Types ────────────────────────────────────────────────────────────────────

export type TreasuryWallet = typeof treasuryWalletsTable.$inferSelect;
export type TreasuryTransaction = typeof treasuryTransactionsTable.$inferSelect;
export type VipLevel = typeof vipLevelsTable.$inferSelect;
export type ExchangeFinance = typeof exchangeFinanceTable.$inferSelect;
export type NotificationSetting = typeof notificationSettingsTable.$inferSelect;
export type SmtpSetting = typeof smtpSettingsTable.$inferSelect;
