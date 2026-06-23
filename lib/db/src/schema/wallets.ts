import { pgTable, text, timestamp, uuid, decimal, pgEnum, uniqueIndex, index, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const walletTypeEnum = pgEnum("wallet_type", ["spot", "funding"]);
export const txTypeEnum = pgEnum("tx_type", ["deposit", "withdrawal", "transfer", "fee", "trade", "referral_reward", "admin_credit", "admin_debit", "internal_transfer", "refund", "adjustment", "settlement"]);
export const txStatusEnum = pgEnum("tx_status", ["pending", "completed", "failed", "cancelled"]);
export const depositStatusEnum = pgEnum("deposit_status", ["pending", "confirming", "credited", "failed", "cancelled", "manual_review"]);
export const withdrawalStatusEnum = pgEnum("withdrawal_status", ["pending", "security_check", "admin_review", "approved", "processing", "completed", "rejected", "cancelled", "failed"]);
export const internalTransferStatusEnum = pgEnum("internal_transfer_status", ["pending", "completed", "failed"]);

// ─── Wallets ──────────────────────────────────────────────────────────────────

export const walletsTable = pgTable("wallets", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  coin: text("coin").notNull(),
  walletType: walletTypeEnum("wallet_type").notNull().default("spot"),
  available: decimal("available", { precision: 36, scale: 18 }).notNull().default("0"),
  locked: decimal("locked", { precision: 36, scale: 18 }).notNull().default("0"),
  frozen: decimal("frozen", { precision: 36, scale: 18 }).notNull().default("0"),
  reserved: decimal("reserved", { precision: 36, scale: 18 }).notNull().default("0"),
  pending: decimal("pending", { precision: 36, scale: 18 }).notNull().default("0"),
  settlement: decimal("settlement", { precision: 36, scale: 18 }).notNull().default("0"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("wallets_user_coin_type_idx").on(t.userId, t.coin, t.walletType),
  index("wallets_user_id_idx").on(t.userId),
  index("wallets_coin_idx").on(t.coin),
]);

// ─── Ledger (double-entry) ────────────────────────────────────────────────────

export const ledgerTable = pgTable("ledger", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  walletId: uuid("wallet_id").references(() => walletsTable.id),
  coin: text("coin").notNull(),
  walletType: walletTypeEnum("wallet_type").notNull().default("spot"),
  type: txTypeEnum("type").notNull(),
  entryType: text("entry_type").notNull().default("credit"), // debit | credit
  amount: decimal("amount", { precision: 36, scale: 18 }).notNull(),
  fee: decimal("fee", { precision: 36, scale: 18 }).notNull().default("0"),
  balanceBefore: decimal("balance_before", { precision: 36, scale: 18 }).notNull(),
  balanceAfter: decimal("balance_after", { precision: 36, scale: 18 }).notNull(),
  referenceId: uuid("reference_id"),
  referenceType: text("reference_type"),
  description: text("description"),
  status: text("status").notNull().default("completed"), // pending | completed | failed | reversed
  createdBy: uuid("created_by").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("ledger_user_id_idx").on(t.userId),
  index("ledger_coin_idx").on(t.coin),
  index("ledger_type_idx").on(t.type),
  index("ledger_created_at_idx").on(t.createdAt),
  index("ledger_reference_idx").on(t.referenceId),
]);

// ─── Wallet Transactions ──────────────────────────────────────────────────────

export const walletTransactionsTable = pgTable("wallet_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  coin: text("coin").notNull(),
  type: txTypeEnum("type").notNull(),
  amount: decimal("amount", { precision: 36, scale: 18 }).notNull(),
  fee: decimal("fee", { precision: 36, scale: 18 }).notNull().default("0"),
  status: txStatusEnum("status").notNull().default("pending"),
  txHash: text("tx_hash"),
  address: text("address"),
  network: text("network"),
  walletType: walletTypeEnum("wallet_type").notNull().default("spot"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("wt_user_id_idx").on(t.userId),
  index("wt_coin_idx").on(t.coin),
  index("wt_type_idx").on(t.type),
  index("wt_status_idx").on(t.status),
]);

// ─── Deposit Requests ─────────────────────────────────────────────────────────

export const depositRequestsTable = pgTable("deposit_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  coin: text("coin").notNull(),
  network: text("network").notNull(),
  amount: decimal("amount", { precision: 36, scale: 18 }).notNull().default("0"),
  fee: decimal("fee", { precision: 36, scale: 18 }).notNull().default("0"),
  netAmount: decimal("net_amount", { precision: 36, scale: 18 }).notNull().default("0"),
  depositAddress: text("deposit_address"),
  txHash: text("tx_hash"),
  confirmations: integer("confirmations").notNull().default(0),
  requiredConfirmations: integer("required_confirmations").notNull().default(1),
  status: depositStatusEnum("status").notNull().default("pending"),
  autoCredit: boolean("auto_credit").notNull().default(true),
  creditedAt: timestamp("credited_at", { withTimezone: true }),
  failedReason: text("failed_reason"),
  notes: text("notes"),
  reviewedBy: uuid("reviewed_by").references(() => usersTable.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  walletId: uuid("wallet_id").references(() => walletsTable.id),
  ledgerId: uuid("ledger_id").references(() => ledgerTable.id),
  metadata: text("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("dr_user_id_idx").on(t.userId),
  index("dr_coin_idx").on(t.coin),
  index("dr_status_idx").on(t.status),
  index("dr_tx_hash_idx").on(t.txHash),
  index("dr_created_at_idx").on(t.createdAt),
]);

// ─── Withdrawal Requests ──────────────────────────────────────────────────────

export const withdrawalRequestsTable = pgTable("withdrawal_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  coin: text("coin").notNull(),
  network: text("network").notNull(),
  amount: decimal("amount", { precision: 36, scale: 18 }).notNull(),
  fee: decimal("fee", { precision: 36, scale: 18 }).notNull().default("0"),
  networkFee: decimal("network_fee", { precision: 36, scale: 18 }).notNull().default("0"),
  netAmount: decimal("net_amount", { precision: 36, scale: 18 }).notNull(),
  toAddress: text("to_address").notNull(),
  tag: text("tag"),
  txHash: text("tx_hash"),
  status: withdrawalStatusEnum("status").notNull().default("pending"),
  // Security
  otpVerified: boolean("otp_verified").notNull().default(false),
  twoFaVerified: boolean("two_fa_verified").notNull().default(false),
  kycVerified: boolean("kyc_verified").notNull().default(false),
  riskScore: integer("risk_score").notNull().default(0),
  isWhitelisted: boolean("is_whitelisted").notNull().default(false),
  // Thresholds
  autoApproveThreshold: decimal("auto_approve_threshold", { precision: 36, scale: 18 }),
  requiresAdminApproval: boolean("requires_admin_approval").notNull().default(false),
  // Workflow
  rejectedReason: text("rejected_reason"),
  notes: text("notes"),
  reviewedBy: uuid("reviewed_by").references(() => usersTable.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  approvedBy: uuid("approved_by").references(() => usersTable.id, { onDelete: "set null" }),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  walletId: uuid("wallet_id").references(() => walletsTable.id),
  ledgerId: uuid("ledger_id").references(() => ledgerTable.id),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  metadata: text("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("wr_user_id_idx").on(t.userId),
  index("wr_user_status_idx").on(t.userId, t.status),
  index("wr_coin_idx").on(t.coin),
  index("wr_status_idx").on(t.status),
  index("wr_created_at_idx").on(t.createdAt),
  index("wr_to_address_idx").on(t.toAddress),
]);

// ─── Internal Transfers ───────────────────────────────────────────────────────

export const internalTransfersTable = pgTable("internal_transfers", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  coin: text("coin").notNull(),
  amount: decimal("amount", { precision: 36, scale: 18 }).notNull(),
  fee: decimal("fee", { precision: 36, scale: 18 }).notNull().default("0"),
  fromWalletType: walletTypeEnum("from_wallet_type").notNull(),
  toWalletType: walletTypeEnum("to_wallet_type").notNull(),
  status: internalTransferStatusEnum("status").notNull().default("pending"),
  fromWalletId: uuid("from_wallet_id").references(() => walletsTable.id),
  toWalletId: uuid("to_wallet_id").references(() => walletsTable.id),
  ledgerDebitId: uuid("ledger_debit_id").references(() => ledgerTable.id),
  ledgerCreditId: uuid("ledger_credit_id").references(() => ledgerTable.id),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("it_user_id_idx").on(t.userId),
  index("it_coin_idx").on(t.coin),
  index("it_created_at_idx").on(t.createdAt),
]);

// ─── Types ────────────────────────────────────────────────────────────────────

export type Wallet = typeof walletsTable.$inferSelect;
export type LedgerEntry = typeof ledgerTable.$inferSelect;
export type WalletTransaction = typeof walletTransactionsTable.$inferSelect;
export type DepositRequest = typeof depositRequestsTable.$inferSelect;
export type WithdrawalRequest = typeof withdrawalRequestsTable.$inferSelect;
export type InternalTransfer = typeof internalTransfersTable.$inferSelect;

export const insertWalletSchema = createInsertSchema(walletsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertWallet = z.infer<typeof insertWalletSchema>;
