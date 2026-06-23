import {
  pgTable, text, boolean, timestamp, uuid, decimal,
  integer, index, uniqueIndex, pgEnum, jsonb
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { coinsTable } from "./markets";
import { depositRequestsTable, withdrawalRequestsTable } from "./wallets";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const networkTypeEnum = pgEnum("network_type", [
  "evm", "bitcoin", "solana", "xrp", "tron", "ton",
  "aptos", "sui", "cosmos", "custom",
]);

export const nodeStatusEnum = pgEnum("node_status", [
  "online", "offline", "degraded", "maintenance", "unknown",
]);

export const walletAddressTypeEnum = pgEnum("wallet_address_type", [
  "deposit", "hot", "cold", "warm", "treasury", "reserve", "emergency",
]);

export const addressBookStatusEnum = pgEnum("address_book_status", [
  "active", "whitelist", "blacklist",
]);

export const listingStatusEnum = pgEnum("listing_status", [
  "submitted", "under_review", "approved", "rejected", "listed", "delisted",
]);

export const treasuryWalletTypeEnum = pgEnum("treasury_wallet_type", [
  "hot", "cold", "warm", "reserve", "emergency",
]);

export const blockchainLogLevelEnum = pgEnum("blockchain_log_level", [
  "info", "warn", "error", "debug",
]);

// ─── Coin Details (extended blockchain metadata per coin) ─────────────────────

export const coinDetailsTable = pgTable("coin_details", {
  id: uuid("id").primaryKey().defaultRandom(),
  coinSymbol: text("coin_symbol").notNull().unique().references(() => coinsTable.symbol, { onDelete: "cascade" }),
  // Metadata
  description: text("description"),
  bannerUrl: text("banner_url"),
  website: text("website"),
  explorerUrl: text("explorer_url"),
  whitepaper: text("whitepaper"),
  twitter: text("twitter"),
  telegram: text("telegram"),
  discord: text("discord"),
  github: text("github"),
  coingeckoId: text("coingecko_id"),
  // Technical
  precision: integer("precision").notNull().default(8),
  decimals: integer("decimals").notNull().default(18),
  maxSupply: decimal("max_supply", { precision: 36, scale: 0 }),
  circulatingSupply: decimal("circulating_supply", { precision: 36, scale: 0 }),
  totalSupply: decimal("total_supply", { precision: 36, scale: 0 }),
  // Classification
  tags: text("tags").array().default([]),
  categories: text("categories").array().default([]),
  // State
  isVisible: boolean("is_visible").notNull().default(true),
  isDepositEnabled: boolean("is_deposit_enabled").notNull().default(true),
  isWithdrawalEnabled: boolean("is_withdrawal_enabled").notNull().default(true),
  isTradingEnabled: boolean("is_trading_enabled").notNull().default(true),
  // Audit
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("cd_coin_symbol_idx").on(t.coinSymbol),
]);

// ─── Blockchain Networks ───────────────────────────────────────────────────────

export const blockchainNetworksTable = pgTable("blockchain_networks", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),           // e.g. "ethereum", "bsc", "polygon"
  name: text("name").notNull(),
  displayName: text("display_name").notNull(),
  networkType: networkTypeEnum("network_type").notNull().default("evm"),
  chainId: integer("chain_id"),                    // EVM chain IDs
  // Node / RPC
  rpcUrl: text("rpc_url").notNull().default(""),
  rpcUrlBackup: text("rpc_url_backup"),
  rpcUrlTertiary: text("rpc_url_tertiary"),
  wsRpcUrl: text("ws_rpc_url"),
  explorerUrl: text("explorer_url"),
  explorerApiUrl: text("explorer_api_url"),
  explorerApiKey: text("explorer_api_key"),
  // Gas / Fees
  nativeCurrencySymbol: text("native_currency_symbol").notNull().default("ETH"),
  nativeCurrencyDecimals: integer("native_currency_decimals").notNull().default(18),
  gasPrice: decimal("gas_price", { precision: 36, scale: 0 }),
  gasLimit: integer("gas_limit").notNull().default(21000),
  maxFeePerGas: decimal("max_fee_per_gas", { precision: 36, scale: 0 }),
  maxPriorityFeePerGas: decimal("max_priority_fee_per_gas", { precision: 36, scale: 0 }),
  gasMultiplier: decimal("gas_multiplier", { precision: 5, scale: 2 }).notNull().default("1.2"),
  // Confirmations
  requiredConfirmations: integer("required_confirmations").notNull().default(12),
  safeConfirmations: integer("safe_confirmations").notNull().default(6),
  // State
  isActive: boolean("is_active").notNull().default(true),
  isMaintenanceMode: boolean("is_maintenance_mode").notNull().default(false),
  isDepositEnabled: boolean("is_deposit_enabled").notNull().default(true),
  isWithdrawalEnabled: boolean("is_withdrawal_enabled").notNull().default(true),
  // Status (live from monitoring)
  nodeStatus: nodeStatusEnum("node_status").notNull().default("unknown"),
  lastBlockHeight: integer("last_block_height"),
  lastBlockAt: timestamp("last_block_at", { withTimezone: true }),
  lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
  nodeVersion: text("node_version"),
  // Config
  addressFormat: text("address_format"),           // regex or format hint
  tagRequired: boolean("tag_required").notNull().default(false),
  tagName: text("tag_name"),                        // "Memo", "Tag", "Destination Tag"
  extraConfig: jsonb("extra_config"),
  // Audit
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("bn_slug_idx").on(t.slug),
  index("bn_network_type_idx").on(t.networkType),
  index("bn_is_active_idx").on(t.isActive),
]);

// ─── Coin Networks (many-to-many: coin ↔ network with per-coin config) ─────────

export const coinNetworksTable = pgTable("coin_networks", {
  id: uuid("id").primaryKey().defaultRandom(),
  coinSymbol: text("coin_symbol").notNull().references(() => coinsTable.symbol, { onDelete: "cascade" }),
  networkId: uuid("network_id").notNull().references(() => blockchainNetworksTable.id, { onDelete: "cascade" }),
  // Contract / Token
  contractAddress: text("contract_address"),       // ERC-20/BEP-20/TRC-20 address
  tokenStandard: text("token_standard"),            // ERC20, BEP20, TRC20, SPL, etc.
  decimals: integer("decimals").notNull().default(18),
  precision: integer("precision").notNull().default(8),
  // Fees
  depositMinAmount: decimal("deposit_min_amount", { precision: 36, scale: 18 }).notNull().default("0"),
  depositFee: decimal("deposit_fee", { precision: 36, scale: 18 }).notNull().default("0"),
  withdrawalMinAmount: decimal("withdrawal_min_amount", { precision: 36, scale: 18 }).notNull().default("0.001"),
  withdrawalMaxAmount: decimal("withdrawal_max_amount", { precision: 36, scale: 18 }),
  withdrawalFee: decimal("withdrawal_fee", { precision: 36, scale: 18 }).notNull().default("0"),
  withdrawalFeeType: text("withdrawal_fee_type").notNull().default("fixed"), // fixed | percent
  // Confirmations (overrides network default)
  requiredConfirmations: integer("required_confirmations"),
  // State
  isActive: boolean("is_active").notNull().default(true),
  isDepositEnabled: boolean("is_deposit_enabled").notNull().default(true),
  isWithdrawalEnabled: boolean("is_withdrawal_enabled").notNull().default(true),
  // Audit
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  uniqueIndex("cn_coin_network_idx").on(t.coinSymbol, t.networkId),
  index("cn_coin_symbol_idx").on(t.coinSymbol),
  index("cn_network_id_idx").on(t.networkId),
]);

// ─── Blockchain Nodes ──────────────────────────────────────────────────────────

export const blockchainNodesTable = pgTable("blockchain_nodes", {
  id: uuid("id").primaryKey().defaultRandom(),
  networkId: uuid("network_id").notNull().references(() => blockchainNetworksTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  rpcUrl: text("rpc_url").notNull(),
  wsUrl: text("ws_url"),
  isPrimary: boolean("is_primary").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  priority: integer("priority").notNull().default(0),
  // Health
  status: nodeStatusEnum("status").notNull().default("unknown"),
  blockHeight: integer("block_height"),
  latencyMs: integer("latency_ms"),
  lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
  errorMessage: text("error_message"),
  failCount: integer("fail_count").notNull().default(0),
  successCount: integer("success_count").notNull().default(0),
  // Audit
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("bnode_network_id_idx").on(t.networkId),
  index("bnode_status_idx").on(t.status),
]);

// ─── Node Health Logs ─────────────────────────────────────────────────────────

export const nodeHealthTable = pgTable("node_health", {
  id: uuid("id").primaryKey().defaultRandom(),
  nodeId: uuid("node_id").notNull().references(() => blockchainNodesTable.id, { onDelete: "cascade" }),
  networkId: uuid("network_id").notNull().references(() => blockchainNetworksTable.id, { onDelete: "cascade" }),
  status: nodeStatusEnum("status").notNull(),
  blockHeight: integer("block_height"),
  latencyMs: integer("latency_ms"),
  errorMessage: text("error_message"),
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("nh_node_id_idx").on(t.nodeId),
  index("nh_network_id_idx").on(t.networkId),
  index("nh_checked_at_idx").on(t.checkedAt),
]);

// ─── Wallet Addresses ─────────────────────────────────────────────────────────

export const walletAddressesTable = pgTable("wallet_addresses", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => usersTable.id, { onDelete: "set null" }), // null = system wallet
  networkId: uuid("network_id").notNull().references(() => blockchainNetworksTable.id),
  coinSymbol: text("coin_symbol"),                  // null = native currency
  address: text("address").notNull(),
  tag: text("tag"),                                 // XRP tag, TON memo, etc.
  addressType: walletAddressTypeEnum("address_type").notNull().default("deposit"),
  encryptedPrivateKey: text("encrypted_private_key"), // null for view-only / cold
  encryptedMnemonic: text("encrypted_mnemonic"),
  hdPath: text("hd_path"),
  isActive: boolean("is_active").notNull().default(true),
  isUsed: boolean("is_used").notNull().default(false),
  label: text("label"),
  notes: text("notes"),
  balance: decimal("balance", { precision: 36, scale: 18 }).notNull().default("0"),
  lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("wa_user_id_idx").on(t.userId),
  index("wa_network_id_idx").on(t.networkId),
  index("wa_address_idx").on(t.address),
  index("wa_address_type_idx").on(t.addressType),
  index("wa_is_active_idx").on(t.isActive),
]);

// ─── Block Confirmations ───────────────────────────────────────────────────────

export const blockConfirmationsTable = pgTable("block_confirmations", {
  id: uuid("id").primaryKey().defaultRandom(),
  txHash: text("tx_hash").notNull(),
  networkId: uuid("network_id").notNull().references(() => blockchainNetworksTable.id),
  depositId: uuid("deposit_id").references(() => depositRequestsTable.id, { onDelete: "set null" }),
  withdrawalId: uuid("withdrawal_id").references(() => withdrawalRequestsTable.id, { onDelete: "set null" }),
  blockHeight: integer("block_height"),
  blockHash: text("block_hash"),
  confirmations: integer("confirmations").notNull().default(0),
  requiredConfirmations: integer("required_confirmations").notNull().default(1),
  isConfirmed: boolean("is_confirmed").notNull().default(false),
  amount: decimal("amount", { precision: 36, scale: 18 }),
  fromAddress: text("from_address"),
  toAddress: text("to_address"),
  gasUsed: decimal("gas_used", { precision: 36, scale: 0 }),
  gasPrice: decimal("gas_price", { precision: 36, scale: 0 }),
  status: text("status").notNull().default("pending"), // pending | confirming | confirmed | failed | dropped
  rawTx: text("raw_tx"),
  firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("bc_tx_hash_network_idx").on(t.txHash, t.networkId),
  index("bc_network_id_idx").on(t.networkId),
  index("bc_deposit_id_idx").on(t.depositId),
  index("bc_withdrawal_id_idx").on(t.withdrawalId),
  index("bc_is_confirmed_idx").on(t.isConfirmed),
]);

// ─── Gas Settings ─────────────────────────────────────────────────────────────

export const gasSettingsTable = pgTable("gas_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  networkId: uuid("network_id").notNull().unique().references(() => blockchainNetworksTable.id, { onDelete: "cascade" }),
  mode: text("mode").notNull().default("auto"), // auto | manual
  gasPrice: decimal("gas_price", { precision: 36, scale: 0 }),
  gasLimit: integer("gas_limit").notNull().default(21000),
  maxFeePerGas: decimal("max_fee_per_gas", { precision: 36, scale: 0 }),
  maxPriorityFeePerGas: decimal("max_priority_fee_per_gas", { precision: 36, scale: 0 }),
  gasMultiplier: decimal("gas_multiplier", { precision: 5, scale: 2 }).notNull().default("1.2"),
  lowBalanceAlertThreshold: decimal("low_balance_alert_threshold", { precision: 36, scale: 18 }).notNull().default("0.1"),
  alertEnabled: boolean("alert_enabled").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("gs_network_id_idx").on(t.networkId),
]);

// ─── Treasury Wallets ─────────────────────────────────────────────────────────

export const blockchainTreasuryWalletsTable = pgTable("blockchain_treasury_wallets", {
  id: uuid("id").primaryKey().defaultRandom(),
  networkId: uuid("network_id").notNull().references(() => blockchainNetworksTable.id, { onDelete: "cascade" }),
  coinSymbol: text("coin_symbol"),
  label: text("label").notNull(),
  address: text("address").notNull(),
  walletType: treasuryWalletTypeEnum("wallet_type").notNull().default("hot"),
  isPrimary: boolean("is_primary").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  // Balance thresholds
  minBalance: decimal("min_balance", { precision: 36, scale: 18 }).notNull().default("0"),
  maxBalance: decimal("max_balance", { precision: 36, scale: 18 }),
  targetBalance: decimal("target_balance", { precision: 36, scale: 18 }),
  currentBalance: decimal("current_balance", { precision: 36, scale: 18 }).notNull().default("0"),
  // Sweep config
  autoSweepEnabled: boolean("auto_sweep_enabled").notNull().default(false),
  autoSweepThreshold: decimal("auto_sweep_threshold", { precision: 36, scale: 18 }),
  sweepToWalletId: uuid("sweep_to_wallet_id"),
  // Metadata
  notes: text("notes"),
  lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("tw_network_id_idx").on(t.networkId),
  index("btw_wallet_type_idx").on(t.walletType),
  index("tw_address_idx").on(t.address),
]);

// ─── Coin Listing Requests ────────────────────────────────────────────────────

export const listingRequestsTable = pgTable("listing_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  submittedBy: uuid("submitted_by").references(() => usersTable.id, { onDelete: "set null" }),
  // Coin info
  coinSymbol: text("coin_symbol").notNull(),
  coinName: text("coin_name").notNull(),
  logoUrl: text("logo_url"),
  bannerUrl: text("banner_url"),
  website: text("website"),
  whitepaper: text("whitepaper"),
  description: text("description"),
  // Network info
  primaryNetwork: text("primary_network").notNull(),
  contractAddress: text("contract_address"),
  tokenStandard: text("token_standard"),
  decimals: integer("decimals").notNull().default(18),
  // Social
  twitter: text("twitter"),
  telegram: text("telegram"),
  discord: text("discord"),
  github: text("github"),
  coingeckoId: text("coingecko_id"),
  // Tags / categories
  tags: text("tags").array().default([]),
  categories: text("categories").array().default([]),
  // Listing details
  listingFee: decimal("listing_fee", { precision: 36, scale: 18 }).notNull().default("0"),
  listingFeePaid: boolean("listing_fee_paid").notNull().default(false),
  listingFeeTxHash: text("listing_fee_tx_hash"),
  // Requested pairs
  requestedPairs: text("requested_pairs").array().default([]),
  // Status
  status: listingStatusEnum("status").notNull().default("submitted"),
  reviewNotes: text("review_notes"),
  rejectionReason: text("rejection_reason"),
  reviewedBy: uuid("reviewed_by").references(() => usersTable.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  listedAt: timestamp("listed_at", { withTimezone: true }),
  // Audit
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("lr_submitted_by_idx").on(t.submittedBy),
  index("lr_status_idx").on(t.status),
  index("lr_coin_symbol_idx").on(t.coinSymbol),
]);

// ─── Address Book ─────────────────────────────────────────────────────────────

export const addressBookTable = pgTable("address_book", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  networkId: uuid("network_id").references(() => blockchainNetworksTable.id),
  coinSymbol: text("coin_symbol"),
  label: text("label").notNull(),
  address: text("address").notNull(),
  tag: text("tag"),                   // memo/tag for XRP, TON etc.
  status: addressBookStatusEnum("status").notNull().default("active"),
  isFavorite: boolean("is_favorite").notNull().default(false),
  isVerified: boolean("is_verified").notNull().default(false),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("ab_user_id_idx").on(t.userId),
  index("ab_address_idx").on(t.address),
  index("ab_status_idx").on(t.status),
]);

// ─── RPC Logs ─────────────────────────────────────────────────────────────────

export const rpcLogsTable = pgTable("rpc_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  networkId: uuid("network_id").notNull().references(() => blockchainNetworksTable.id, { onDelete: "cascade" }),
  nodeId: uuid("node_id").references(() => blockchainNodesTable.id, { onDelete: "set null" }),
  method: text("method").notNull(),
  latencyMs: integer("latency_ms"),
  success: boolean("success").notNull().default(true),
  errorMessage: text("error_message"),
  requestPayload: text("request_payload"),
  responsePayload: text("response_payload"),
  calledAt: timestamp("called_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("rl_network_id_idx").on(t.networkId),
  index("rl_called_at_idx").on(t.calledAt),
  index("rl_success_idx").on(t.success),
]);

// ─── Blockchain Logs ──────────────────────────────────────────────────────────

export const blockchainLogsTable = pgTable("blockchain_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  networkId: uuid("network_id").references(() => blockchainNetworksTable.id, { onDelete: "set null" }),
  level: blockchainLogLevelEnum("level").notNull().default("info"),
  category: text("category").notNull(),             // deposit | withdrawal | node | gas | sweep | listing
  message: text("message").notNull(),
  referenceId: uuid("reference_id"),
  referenceType: text("reference_type"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("bl_network_id_idx").on(t.networkId),
  index("bl_level_idx").on(t.level),
  index("bl_category_idx").on(t.category),
  index("bl_created_at_idx").on(t.createdAt),
]);

// ─── Types ────────────────────────────────────────────────────────────────────

export type BlockchainNetwork = typeof blockchainNetworksTable.$inferSelect;
export type InsertBlockchainNetwork = typeof blockchainNetworksTable.$inferInsert;
export type CoinNetwork = typeof coinNetworksTable.$inferSelect;
export type BlockchainNode = typeof blockchainNodesTable.$inferSelect;
export type WalletAddress = typeof walletAddressesTable.$inferSelect;
export type BlockConfirmation = typeof blockConfirmationsTable.$inferSelect;
export type BlockchainTreasuryWallet = typeof blockchainTreasuryWalletsTable.$inferSelect;
export type ListingRequest = typeof listingRequestsTable.$inferSelect;
export type AddressBook = typeof addressBookTable.$inferSelect;
export type CoinDetails = typeof coinDetailsTable.$inferSelect;
export type GasSettings = typeof gasSettingsTable.$inferSelect;

export const insertBlockchainNetworkSchema = createInsertSchema(blockchainNetworksTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCoinNetworkSchema = createInsertSchema(coinNetworksTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertListingRequestSchema = createInsertSchema(listingRequestsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAddressBookSchema = createInsertSchema(addressBookTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertBlockchainTreasuryWalletSchema = createInsertSchema(blockchainTreasuryWalletsTable).omit({ id: true, createdAt: true, updatedAt: true });

export type InsertListingRequest = z.infer<typeof insertListingRequestSchema>;
export type InsertAddressBook = z.infer<typeof insertAddressBookSchema>;
