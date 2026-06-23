import {
  pgTable, text, timestamp, uuid, decimal, integer, jsonb,
  boolean, index, uniqueIndex
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";

// ─── Futures ──────────────────────────────────────────────────────────────────
export const futuresPositionsTable = pgTable("futures_positions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  symbol: text("symbol").notNull(),
  side: text("side").notNull(), // long | short
  marginType: text("margin_type").notNull().default("cross"), // cross | isolated
  positionMode: text("position_mode").notNull().default("one_way"), // one_way | hedge
  leverage: integer("leverage").notNull().default(10),
  size: decimal("size", { precision: 36, scale: 8 }).notNull().default("0"),
  entryPrice: decimal("entry_price", { precision: 36, scale: 8 }).notNull(),
  markPrice: decimal("mark_price", { precision: 36, scale: 8 }),
  liquidationPrice: decimal("liquidation_price", { precision: 36, scale: 8 }),
  margin: decimal("margin", { precision: 36, scale: 8 }).notNull(),
  initialMargin: decimal("initial_margin", { precision: 36, scale: 8 }),
  maintenanceMargin: decimal("maintenance_margin", { precision: 36, scale: 8 }),
  unrealizedPnl: decimal("unrealized_pnl", { precision: 36, scale: 8 }).default("0"),
  realizedPnl: decimal("realized_pnl", { precision: 36, scale: 8 }).default("0"),
  fundingFee: decimal("funding_fee", { precision: 36, scale: 8 }).default("0"),
  status: text("status").notNull().default("open"), // open | closed | liquidated
  closedAt: timestamp("closed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
}, t => [
  index("fp_user_idx").on(t.userId),
  index("fp_symbol_idx").on(t.symbol),
  index("fp_status_idx").on(t.status),
]);

export const fundingRatesTable = pgTable("funding_rates", {
  id: uuid("id").primaryKey().defaultRandom(),
  symbol: text("symbol").notNull(),
  rate: decimal("rate", { precision: 18, scale: 8 }).notNull(),
  fundingTime: timestamp("funding_time").notNull(),
  markPrice: decimal("mark_price", { precision: 36, scale: 8 }),
  indexPrice: decimal("index_price", { precision: 36, scale: 8 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, t => [
  index("fr_symbol_idx").on(t.symbol),
  index("fr_time_idx").on(t.fundingTime),
]);

// ─── Margin ───────────────────────────────────────────────────────────────────
export const marginAccountsTable = pgTable("margin_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  marginType: text("margin_type").notNull().default("cross"), // cross | isolated
  coin: text("coin").notNull(),
  totalAsset: decimal("total_asset", { precision: 36, scale: 8 }).notNull().default("0"),
  borrowed: decimal("borrowed", { precision: 36, scale: 8 }).notNull().default("0"),
  interest: decimal("interest", { precision: 36, scale: 8 }).notNull().default("0"),
  netAsset: decimal("net_asset", { precision: 36, scale: 8 }).notNull().default("0"),
  marginRatio: decimal("margin_ratio", { precision: 10, scale: 4 }),
  riskRatio: decimal("risk_ratio", { precision: 10, scale: 4 }),
  status: text("status").notNull().default("active"), // active | liquidated | closed
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
}, t => [
  index("ma_user_idx").on(t.userId),
  uniqueIndex("ma_user_coin_type_idx").on(t.userId, t.coin, t.marginType),
]);

export const borrowHistoryTable = pgTable("borrow_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  coin: text("coin").notNull(),
  amount: decimal("amount", { precision: 36, scale: 8 }).notNull(),
  interestRate: decimal("interest_rate", { precision: 10, scale: 6 }).notNull(),
  accruedInterest: decimal("accrued_interest", { precision: 36, scale: 8 }).default("0"),
  repaidAmount: decimal("repaid_amount", { precision: 36, scale: 8 }).default("0"),
  status: text("status").notNull().default("active"), // active | repaid | liquidated
  dueAt: timestamp("due_at"),
  repaidAt: timestamp("repaid_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, t => [
  index("brw_user_idx").on(t.userId),
  index("brw_status_idx").on(t.status),
]);

export const repaymentHistoryTable = pgTable("repayment_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  borrowId: uuid("borrow_id").notNull().references(() => borrowHistoryTable.id),
  coin: text("coin").notNull(),
  principalRepaid: decimal("principal_repaid", { precision: 36, scale: 8 }).notNull(),
  interestRepaid: decimal("interest_repaid", { precision: 36, scale: 8 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, t => [
  index("rh_user_idx").on(t.userId),
  index("rh_borrow_idx").on(t.borrowId),
]);

// ─── Copy Trading ─────────────────────────────────────────────────────────────
export const masterTradersTable = pgTable("master_traders", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  winRate: decimal("win_rate", { precision: 5, scale: 2 }).default("0"),
  totalPnl: decimal("total_pnl", { precision: 36, scale: 8 }).default("0"),
  monthlyReturn: decimal("monthly_return", { precision: 10, scale: 4 }).default("0"),
  maxDrawdown: decimal("max_drawdown", { precision: 10, scale: 4 }).default("0"),
  followersCount: integer("followers_count").default(0),
  aum: decimal("aum", { precision: 36, scale: 8 }).default("0"), // assets under management
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).default("10"),
  minCopyAmount: decimal("min_copy_amount", { precision: 36, scale: 8 }).default("100"),
  riskLevel: text("risk_level").default("medium"), // low | medium | high
  isVerified: boolean("is_verified").default(false),
  isActive: boolean("is_active").default(true),
  rank: integer("rank"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
}, t => [
  uniqueIndex("mt_user_idx").on(t.userId),
  index("mt_rank_idx").on(t.rank),
]);

export const copySubscriptionsTable = pgTable("copy_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  followerId: uuid("follower_id").notNull().references(() => usersTable.id),
  masterId: uuid("master_id").notNull().references(() => masterTradersTable.id),
  investAmount: decimal("invest_amount", { precision: 36, scale: 8 }).notNull(),
  maxInvestment: decimal("max_investment", { precision: 36, scale: 8 }),
  takeProfitPercent: decimal("take_profit_percent", { precision: 5, scale: 2 }),
  stopLossPercent: decimal("stop_loss_percent", { precision: 5, scale: 2 }),
  totalCopied: decimal("total_copied", { precision: 36, scale: 8 }).default("0"),
  totalPnl: decimal("total_pnl", { precision: 36, scale: 8 }).default("0"),
  status: text("status").notNull().default("active"), // active | paused | stopped
  startedAt: timestamp("started_at").notNull().defaultNow(),
  stoppedAt: timestamp("stopped_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, t => [
  index("cs_follower_idx").on(t.followerId),
  index("cs_master_idx").on(t.masterId),
  uniqueIndex("cs_follow_master_idx").on(t.followerId, t.masterId),
]);

// ─── AI Trading ───────────────────────────────────────────────────────────────
export const aiStrategiesTable = pgTable("ai_strategies", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  riskLevel: text("risk_level").notNull().default("medium"), // low | medium | high
  riskProfile: jsonb("risk_profile"),
  winRate: decimal("win_rate", { precision: 5, scale: 2 }).default("0"),
  monthlyReturn: decimal("monthly_return", { precision: 10, scale: 4 }).default("0"),
  maxDrawdown: decimal("max_drawdown", { precision: 10, scale: 4 }).default("0"),
  subscribersCount: integer("subscribers_count").default(0),
  minInvestment: decimal("min_investment", { precision: 36, scale: 8 }).default("100"),
  maxInvestment: decimal("max_investment", { precision: 36, scale: 8 }),
  subscriptionFee: decimal("subscription_fee", { precision: 36, scale: 8 }).default("0"),
  performanceFee: decimal("performance_fee", { precision: 5, scale: 2 }).default("20"),
  supportedPairs: jsonb("supported_pairs"),
  tags: jsonb("tags"),
  isSimulation: boolean("is_simulation").default(false),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
}, t => [
  index("as_active_idx").on(t.isActive),
  index("as_risk_idx").on(t.riskLevel),
]);

export const aiSubscriptionsTable = pgTable("ai_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  strategyId: uuid("strategy_id").notNull().references(() => aiStrategiesTable.id),
  investAmount: decimal("invest_amount", { precision: 36, scale: 8 }).notNull(),
  portfolioAllocation: decimal("portfolio_allocation", { precision: 5, scale: 2 }),
  totalPnl: decimal("total_pnl", { precision: 36, scale: 8 }).default("0"),
  status: text("status").notNull().default("active"), // active | paused | stopped
  startedAt: timestamp("started_at").notNull().defaultNow(),
  stoppedAt: timestamp("stopped_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, t => [
  index("ais_user_idx").on(t.userId),
  index("ais_strategy_idx").on(t.strategyId),
]);

// ─── Earn ─────────────────────────────────────────────────────────────────────
export const earnProductsTable = pgTable("earn_products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  coin: text("coin").notNull(),
  productType: text("product_type").notNull().default("flexible"), // flexible | fixed
  apy: decimal("apy", { precision: 8, scale: 4 }).notNull(),
  minAmount: decimal("min_amount", { precision: 36, scale: 8 }).default("0"),
  maxAmount: decimal("max_amount", { precision: 36, scale: 8 }),
  durationDays: integer("duration_days"),
  totalSubscribed: decimal("total_subscribed", { precision: 36, scale: 8 }).default("0"),
  quota: decimal("quota", { precision: 36, scale: 8 }),
  autoRenew: boolean("auto_renew").default(false),
  earlyRedemptionPenalty: decimal("early_redemption_penalty", { precision: 5, scale: 2 }).default("0"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
}, t => [
  index("ep_coin_idx").on(t.coin),
  index("ep_type_idx").on(t.productType),
  index("ep_active_idx").on(t.isActive),
]);

export const earnSubscriptionsTable = pgTable("earn_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  productId: uuid("product_id").notNull().references(() => earnProductsTable.id),
  amount: decimal("amount", { precision: 36, scale: 8 }).notNull(),
  accruedInterest: decimal("accrued_interest", { precision: 36, scale: 8 }).default("0"),
  totalEarned: decimal("total_earned", { precision: 36, scale: 8 }).default("0"),
  autoRenew: boolean("auto_renew").default(false),
  status: text("status").notNull().default("active"), // active | redeemed | expired
  maturityDate: timestamp("maturity_date"),
  redeemedAt: timestamp("redeemed_at"),
  lastRewardAt: timestamp("last_reward_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, t => [
  index("es_user_idx").on(t.userId),
  index("es_product_idx").on(t.productId),
  index("es_status_idx").on(t.status),
]);

// ─── Staking ──────────────────────────────────────────────────────────────────
export const stakingProductsTable = pgTable("staking_products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  coin: text("coin").notNull(),
  stakingType: text("staking_type").notNull().default("flexible"), // flexible | locked
  apy: decimal("apy", { precision: 8, scale: 4 }).notNull(),
  minAmount: decimal("min_amount", { precision: 36, scale: 8 }).default("0"),
  maxAmount: decimal("max_amount", { precision: 36, scale: 8 }),
  durationDays: integer("duration_days"),
  earlyRedemptionAllowed: boolean("early_redemption_allowed").default(false),
  earlyRedemptionPenalty: decimal("early_redemption_penalty", { precision: 5, scale: 2 }).default("0"),
  totalStaked: decimal("total_staked", { precision: 36, scale: 8 }).default("0"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
}, t => [
  index("sp_coin_idx").on(t.coin),
  index("sp_type_idx").on(t.stakingType),
]);

export const stakingPositionsTable = pgTable("staking_positions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  productId: uuid("product_id").notNull().references(() => stakingProductsTable.id),
  amount: decimal("amount", { precision: 36, scale: 8 }).notNull(),
  rewardEarned: decimal("reward_earned", { precision: 36, scale: 8 }).default("0"),
  lastRewardAt: timestamp("last_reward_at"),
  maturityDate: timestamp("maturity_date"),
  status: text("status").notNull().default("active"), // active | unstaked | expired
  redeemedAt: timestamp("redeemed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, t => [
  index("spos_user_idx").on(t.userId),
  index("spos_product_idx").on(t.productId),
  index("spos_status_idx").on(t.status),
]);

// ─── Launchpad ────────────────────────────────────────────────────────────────
export const launchpadProjectsTable = pgTable("launchpad_projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  symbol: text("symbol").notNull(),
  description: text("description"),
  logoUrl: text("logo_url"),
  websiteUrl: text("website_url"),
  whitepaperUrl: text("whitepaper_url"),
  totalSupply: decimal("total_supply", { precision: 36, scale: 8 }),
  saleSupply: decimal("sale_supply", { precision: 36, scale: 8 }),
  tokenPrice: decimal("token_price", { precision: 36, scale: 8 }).notNull(),
  quoteCoin: text("quote_coin").notNull().default("USDT"),
  hardCap: decimal("hard_cap", { precision: 36, scale: 8 }),
  softCap: decimal("soft_cap", { precision: 36, scale: 8 }),
  raisedAmount: decimal("raised_amount", { precision: 36, scale: 8 }).default("0"),
  minAllocation: decimal("min_allocation", { precision: 36, scale: 8 }),
  maxAllocation: decimal("max_allocation", { precision: 36, scale: 8 }),
  whitelistEnabled: boolean("whitelist_enabled").default(false),
  status: text("status").notNull().default("upcoming"), // upcoming | whitelist | sale | ended | claimed
  startAt: timestamp("start_at"),
  endAt: timestamp("end_at"),
  claimAt: timestamp("claim_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
}, t => [
  index("lp_status_idx").on(t.status),
  index("lp_symbol_idx").on(t.symbol),
]);

export const launchpadSubscriptionsTable = pgTable("launchpad_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  projectId: uuid("project_id").notNull().references(() => launchpadProjectsTable.id),
  amount: decimal("amount", { precision: 36, scale: 8 }).notNull(),
  tokenAllocation: decimal("token_allocation", { precision: 36, scale: 8 }),
  isWhitelisted: boolean("is_whitelisted").default(false),
  isClaimed: boolean("is_claimed").default(false),
  claimedAt: timestamp("claimed_at"),
  status: text("status").notNull().default("pending"), // pending | confirmed | claimed | refunded
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, t => [
  index("ls_user_idx").on(t.userId),
  index("ls_project_idx").on(t.projectId),
  uniqueIndex("ls_user_project_idx").on(t.userId, t.projectId),
]);

// ─── P2P ──────────────────────────────────────────────────────────────────────
export const p2pAdsTable = pgTable("p2p_ads", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  adType: text("ad_type").notNull(), // buy | sell
  coin: text("coin").notNull(),
  fiatCurrency: text("fiat_currency").notNull().default("USD"),
  price: decimal("price", { precision: 36, scale: 8 }).notNull(),
  priceType: text("price_type").notNull().default("fixed"), // fixed | floating
  floatingPercent: decimal("floating_percent", { precision: 5, scale: 2 }),
  minAmount: decimal("min_amount", { precision: 36, scale: 8 }).notNull(),
  maxAmount: decimal("max_amount", { precision: 36, scale: 8 }).notNull(),
  availableAmount: decimal("available_amount", { precision: 36, scale: 8 }).notNull(),
  paymentMethods: jsonb("payment_methods"),
  paymentWindow: integer("payment_window").default(15), // minutes
  terms: text("terms"),
  completionRate: decimal("completion_rate", { precision: 5, scale: 2 }).default("100"),
  totalTrades: integer("total_trades").default(0),
  rating: decimal("rating", { precision: 3, scale: 2 }).default("5"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
}, t => [
  index("p2p_user_idx").on(t.userId),
  index("p2p_type_idx").on(t.adType),
  index("p2p_coin_idx").on(t.coin),
  index("p2p_active_idx").on(t.isActive),
]);

export const p2pOrdersTable = pgTable("p2p_orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  adId: uuid("ad_id").notNull().references(() => p2pAdsTable.id),
  buyerId: uuid("buyer_id").notNull().references(() => usersTable.id),
  sellerId: uuid("seller_id").notNull().references(() => usersTable.id),
  coin: text("coin").notNull(),
  fiatCurrency: text("fiat_currency").notNull(),
  price: decimal("price", { precision: 36, scale: 8 }).notNull(),
  cryptoAmount: decimal("crypto_amount", { precision: 36, scale: 8 }).notNull(),
  fiatAmount: decimal("fiat_amount", { precision: 36, scale: 8 }).notNull(),
  paymentMethod: text("payment_method"),
  status: text("status").notNull().default("pending"), // pending | paid | released | disputed | cancelled | appealed | completed
  paymentDeadline: timestamp("payment_deadline"),
  paidAt: timestamp("paid_at"),
  releasedAt: timestamp("released_at"),
  disputeReason: text("dispute_reason"),
  buyerRating: integer("buyer_rating"),
  sellerRating: integer("seller_rating"),
  buyerFeedback: text("buyer_feedback"),
  sellerFeedback: text("seller_feedback"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, t => [
  index("p2po_buyer_idx").on(t.buyerId),
  index("p2po_seller_idx").on(t.sellerId),
  index("p2po_status_idx").on(t.status),
]);

// ─── OTC ──────────────────────────────────────────────────────────────────────
export const otcOrdersTable = pgTable("otc_orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  side: text("side").notNull(), // buy | sell
  baseCoin: text("base_coin").notNull(),
  quoteCoin: text("quote_coin").notNull().default("USDT"),
  quantity: decimal("quantity", { precision: 36, scale: 8 }).notNull(),
  quotedPrice: decimal("quoted_price", { precision: 36, scale: 8 }),
  totalValue: decimal("total_value", { precision: 36, scale: 8 }),
  fee: decimal("fee", { precision: 36, scale: 8 }).default("0"),
  status: text("status").notNull().default("pending"), // pending | quoted | accepted | settled | cancelled | expired
  quoteExpiresAt: timestamp("quote_expires_at"),
  settledAt: timestamp("settled_at"),
  notes: text("notes"),
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
}, t => [
  index("otc_user_idx").on(t.userId),
  index("otc_status_idx").on(t.status),
]);

// ─── VIP ──────────────────────────────────────────────────────────────────────
export const userVipTable = pgTable("user_vip", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  vipLevel: integer("vip_level").notNull().default(0),
  thirtyDayVolume: decimal("thirty_day_volume", { precision: 36, scale: 8 }).default("0"),
  lifetimeVolume: decimal("lifetime_volume", { precision: 36, scale: 8 }).default("0"),
  makerFeeRate: decimal("maker_fee_rate", { precision: 8, scale: 6 }),
  takerFeeRate: decimal("taker_fee_rate", { precision: 8, scale: 6 }),
  benefits: jsonb("benefits"),
  upgradeAt: timestamp("upgrade_at"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, t => [
  uniqueIndex("uv_user_idx").on(t.userId),
  index("uv_level_idx").on(t.vipLevel),
]);

// ─── Institutional / Sub-Accounts ─────────────────────────────────────────────
export const institutionAccountsTable = pgTable("institution_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  companyName: text("company_name").notNull(),
  companyType: text("company_type"),
  registrationNumber: text("registration_number"),
  country: text("country"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  kycStatus: text("kyc_status").notNull().default("pending"), // pending | approved | rejected
  tierLevel: text("tier_level").notNull().default("standard"), // standard | premium | vip
  maxSubAccounts: integer("max_sub_accounts").default(10),
  apiKeyLimit: integer("api_key_limit").default(5),
  notes: text("notes"),
  approvedAt: timestamp("approved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
}, t => [
  uniqueIndex("ia_user_idx").on(t.userId),
  index("ia_kyc_idx").on(t.kycStatus),
]);

export const subAccountsTable = pgTable("sub_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  parentUserId: uuid("parent_user_id").notNull().references(() => usersTable.id),
  subUserId: uuid("sub_user_id").references(() => usersTable.id),
  label: text("label").notNull(),
  email: text("email"),
  canTrade: boolean("can_trade").default(true),
  canWithdraw: boolean("can_withdraw").default(false),
  canDeposit: boolean("can_deposit").default(true),
  canAccessApi: boolean("can_access_api").default(false),
  permissions: jsonb("permissions"),
  status: text("status").notNull().default("active"), // active | suspended | deleted
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  deletedAt: timestamp("deleted_at"),
}, t => [
  index("sa_parent_idx").on(t.parentUserId),
  index("sa_sub_idx").on(t.subUserId),
]);

// ─── Portfolio Statistics ──────────────────────────────────────────────────────
export const portfolioStatisticsTable = pgTable("portfolio_statistics", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  totalValue: decimal("total_value", { precision: 36, scale: 8 }).default("0"),
  totalPnl: decimal("total_pnl", { precision: 36, scale: 8 }).default("0"),
  dailyPnl: decimal("daily_pnl", { precision: 36, scale: 8 }).default("0"),
  weeklyPnl: decimal("weekly_pnl", { precision: 36, scale: 8 }).default("0"),
  monthlyPnl: decimal("monthly_pnl", { precision: 36, scale: 8 }).default("0"),
  roi: decimal("roi", { precision: 10, scale: 4 }).default("0"),
  allocation: jsonb("allocation"),
  snapshotDate: timestamp("snapshot_date").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, t => [
  index("ps_user_idx").on(t.userId),
  index("ps_date_idx").on(t.snapshotDate),
]);

// ─── Price Alerts ─────────────────────────────────────────────────────────────
export const priceAlertsTable = pgTable("price_alerts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  symbol: text("symbol").notNull(),
  alertType: text("alert_type").notNull(), // price_above | price_below | volume_spike | liquidation | funding | position
  condition: text("condition").notNull(), // above | below | spike
  targetValue: decimal("target_value", { precision: 36, scale: 8 }),
  currentValue: decimal("current_value", { precision: 36, scale: 8 }),
  channels: jsonb("channels"), // ["email","browser","sms"]
  isRepeating: boolean("is_repeating").default(false),
  isTriggered: boolean("is_triggered").default(false),
  triggeredAt: timestamp("triggered_at"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, t => [
  index("pa_user_idx").on(t.userId),
  index("pa_symbol_idx").on(t.symbol),
  index("pa_active_idx").on(t.isActive),
]);
