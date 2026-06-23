import {
  pgTable, text, boolean, timestamp, uuid, integer, jsonb,
  index, numeric, pgEnum
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";

// ─── Enums ───────────────────────────────────────────────────────────────────

export const ticketStatusEnum = pgEnum("ticket_status", ["open", "pending", "in_progress", "resolved", "closed"]);
export const ticketPriorityEnum = pgEnum("ticket_priority", ["low", "medium", "high", "critical"]);
export const campaignStatusEnum = pgEnum("campaign_status", ["draft", "scheduled", "active", "paused", "completed", "cancelled"]);
export const campaignTypeEnum = pgEnum("campaign_type", ["email", "sms", "push", "banner", "popup", "referral", "deposit_bonus", "trading_competition"]);
export const loyaltyLevelEnum = pgEnum("loyalty_level_tier", ["bronze", "silver", "gold", "platinum", "diamond"]);
export const segmentOperatorEnum = pgEnum("segment_operator", ["eq", "neq", "gt", "gte", "lt", "lte", "in", "not_in", "contains", "starts_with"]);
export const announcementTypeEnum = pgEnum("announcement_type", ["banner", "popup", "notice", "maintenance"]);

// ─── CRM ─────────────────────────────────────────────────────────────────────

export const crmCustomersTable = pgTable("crm_customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }).unique(),
  // Lifecycle
  lifecycleStage: text("lifecycle_stage").notNull().default("lead"),
  acquisitionChannel: text("acquisition_channel"),
  acquisitionCampaign: text("acquisition_campaign"),
  // Scoring
  riskScore: integer("risk_score").notNull().default(0),
  valueScore: integer("value_score").notNull().default(0),
  engagementScore: integer("engagement_score").notNull().default(0),
  // Lists
  isBlacklisted: boolean("is_blacklisted").notNull().default(false),
  isWhitelisted: boolean("is_whitelisted").notNull().default(false),
  blacklistReason: text("blacklist_reason"),
  // Custom fields
  customFields: jsonb("custom_fields").default({}),
  // Agent assignment
  assignedAgentId: uuid("assigned_agent_id").references(() => usersTable.id, { onDelete: "set null" }),
  // Metadata
  lastContactAt: timestamp("last_contact_at", { withTimezone: true }),
  nextFollowUpAt: timestamp("next_follow_up_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [index("crm_customers_user_id_idx").on(t.userId)]);

export const crmNotesTable = pgTable("crm_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").notNull().references(() => crmCustomersTable.id, { onDelete: "cascade" }),
  authorId: uuid("author_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  isPinned: boolean("is_pinned").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [index("crm_notes_customer_id_idx").on(t.customerId)]);

export const crmTagsTable = pgTable("crm_tags", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  color: text("color").notNull().default("#6366f1"),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const crmCustomerTagsTable = pgTable("crm_customer_tags", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").notNull().references(() => crmCustomersTable.id, { onDelete: "cascade" }),
  tagId: uuid("tag_id").notNull().references(() => crmTagsTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("crm_customer_tags_customer_id_idx").on(t.customerId)]);

export const crmSegmentsTable = pgTable("crm_segments", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  conditions: jsonb("conditions").notNull().default([]),
  isActive: boolean("is_active").notNull().default(true),
  isDynamic: boolean("is_dynamic").notNull().default(true),
  memberCount: integer("member_count").notNull().default(0),
  lastComputedAt: timestamp("last_computed_at", { withTimezone: true }),
  createdById: uuid("created_by_id").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const crmSegmentMembersTable = pgTable("crm_segment_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  segmentId: uuid("segment_id").notNull().references(() => crmSegmentsTable.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("crm_segment_members_segment_idx").on(t.segmentId),
  index("crm_segment_members_user_idx").on(t.userId),
]);

export const customerEventsTable = pgTable("customer_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => usersTable.id, { onDelete: "cascade" }),
  eventType: text("event_type").notNull(),
  category: text("category").notNull().default("behavior"),
  properties: jsonb("properties").default({}),
  sessionId: text("session_id"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  country: text("country"),
  device: text("device"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("customer_events_user_id_idx").on(t.userId),
  index("customer_events_type_idx").on(t.eventType),
  index("customer_events_created_at_idx").on(t.createdAt),
]);

// ─── Support Tickets ─────────────────────────────────────────────────────────

export const supportDepartmentsTable = pgTable("support_departments", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  description: text("description"),
  email: text("email"),
  slaHours: integer("sla_hours").notNull().default(24),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const supportTicketsTable = pgTable("support_tickets", {
  id: uuid("id").primaryKey().defaultRandom(),
  ticketNumber: text("ticket_number").notNull().unique(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  departmentId: uuid("department_id").references(() => supportDepartmentsTable.id, { onDelete: "set null" }),
  assignedToId: uuid("assigned_to_id").references(() => usersTable.id, { onDelete: "set null" }),
  subject: text("subject").notNull(),
  status: ticketStatusEnum("status").notNull().default("open"),
  priority: ticketPriorityEnum("priority").notNull().default("medium"),
  category: text("category"),
  tags: text("tags").array().notNull().default([]),
  slaDeadline: timestamp("sla_deadline", { withTimezone: true }),
  firstResponseAt: timestamp("first_response_at", { withTimezone: true }),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  satisfactionRating: integer("satisfaction_rating"),
  satisfactionComment: text("satisfaction_comment"),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("support_tickets_user_id_idx").on(t.userId),
  index("support_tickets_status_idx").on(t.status),
  index("support_tickets_assigned_to_idx").on(t.assignedToId),
]);

export const supportTicketMessagesTable = pgTable("support_ticket_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  ticketId: uuid("ticket_id").notNull().references(() => supportTicketsTable.id, { onDelete: "cascade" }),
  senderId: uuid("sender_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  isInternal: boolean("is_internal").notNull().default(false),
  attachments: jsonb("attachments").default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [index("support_ticket_messages_ticket_id_idx").on(t.ticketId)]);

export const knowledgeBaseArticlesTable = pgTable("knowledge_base_articles", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  content: text("content").notNull(),
  category: text("category").notNull(),
  tags: text("tags").array().notNull().default([]),
  isPublished: boolean("is_published").notNull().default(false),
  viewCount: integer("view_count").notNull().default(0),
  helpfulCount: integer("helpful_count").notNull().default(0),
  notHelpfulCount: integer("not_helpful_count").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
  authorId: uuid("author_id").references(() => usersTable.id, { onDelete: "set null" }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

// ─── Campaigns & Marketing ────────────────────────────────────────────────────

export const campaignsTable = pgTable("campaigns", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  type: campaignTypeEnum("type").notNull(),
  status: campaignStatusEnum("status").notNull().default("draft"),
  targetSegmentId: uuid("target_segment_id").references(() => crmSegmentsTable.id, { onDelete: "set null" }),
  targetCountries: text("target_countries").array().notNull().default([]),
  targetUserRoles: text("target_user_roles").array().notNull().default([]),
  // Content
  subjectLine: text("subject_line"),
  previewText: text("preview_text"),
  templateId: uuid("template_id"),
  contentData: jsonb("content_data").default({}),
  // Schedule
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  // Stats
  totalSent: integer("total_sent").notNull().default(0),
  totalDelivered: integer("total_delivered").notNull().default(0),
  totalOpened: integer("total_opened").notNull().default(0),
  totalClicked: integer("total_clicked").notNull().default(0),
  totalConverted: integer("total_converted").notNull().default(0),
  // Config
  budget: numeric("budget", { precision: 18, scale: 8 }),
  createdById: uuid("created_by_id").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("campaigns_status_idx").on(t.status),
  index("campaigns_type_idx").on(t.type),
]);

export const campaignLogsTable = pgTable("campaign_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  campaignId: uuid("campaign_id").notNull().references(() => campaignsTable.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => usersTable.id, { onDelete: "set null" }),
  event: text("event").notNull(),
  channel: text("channel"),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("campaign_logs_campaign_id_idx").on(t.campaignId),
  index("campaign_logs_user_id_idx").on(t.userId),
]);

export const emailTemplatesTable = pgTable("email_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  subject: text("subject").notNull(),
  previewText: text("preview_text"),
  htmlContent: text("html_content").notNull(),
  textContent: text("text_content"),
  variables: text("variables").array().notNull().default([]),
  category: text("category").notNull().default("transactional"),
  isActive: boolean("is_active").notNull().default(true),
  isSystem: boolean("is_system").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const smsTemplatesTable = pgTable("sms_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  content: text("content").notNull(),
  variables: text("variables").array().notNull().default([]),
  category: text("category").notNull().default("transactional"),
  isActive: boolean("is_active").notNull().default(true),
  isSystem: boolean("is_system").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const pushTemplatesTable = pgTable("push_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  imageUrl: text("image_url"),
  actionUrl: text("action_url"),
  variables: text("variables").array().notNull().default([]),
  category: text("category").notNull().default("transactional"),
  isActive: boolean("is_active").notNull().default(true),
  isSystem: boolean("is_system").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Marketing Banners ───────────────────────────────────────────────────────

export const marketingBannersTable = pgTable("marketing_banners", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  type: text("type").notNull().default("banner"),
  placement: text("placement").notNull().default("homepage"),
  title: text("title"),
  subtitle: text("subtitle"),
  description: text("description"),
  imageUrl: text("image_url"),
  ctaText: text("cta_text"),
  ctaUrl: text("cta_url"),
  backgroundColor: text("background_color"),
  targetSegmentId: uuid("target_segment_id").references(() => crmSegmentsTable.id, { onDelete: "set null" }),
  targetCountries: text("target_countries").array().notNull().default([]),
  isActive: boolean("is_active").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  viewCount: integer("view_count").notNull().default(0),
  clickCount: integer("click_count").notNull().default(0),
  startDate: timestamp("start_date", { withTimezone: true }),
  endDate: timestamp("end_date", { withTimezone: true }),
  createdById: uuid("created_by_id").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [index("marketing_banners_placement_idx").on(t.placement)]);

// ─── Loyalty & Rewards ───────────────────────────────────────────────────────

export const loyaltyLevelsTable = pgTable("loyalty_levels", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  tier: loyaltyLevelEnum("tier").notNull().unique(),
  minPoints: integer("min_points").notNull().default(0),
  maxPoints: integer("max_points"),
  pointsMultiplier: numeric("points_multiplier", { precision: 6, scale: 4 }).notNull().default("1.0"),
  tradingFeeDiscount: numeric("trading_fee_discount", { precision: 6, scale: 4 }).notNull().default("0"),
  withdrawalFeeDiscount: numeric("withdrawal_fee_discount", { precision: 6, scale: 4 }).notNull().default("0"),
  benefits: jsonb("benefits").default([]),
  badgeImageUrl: text("badge_image_url"),
  color: text("color").notNull().default("#6366f1"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rewardPointsTable = pgTable("reward_points", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }).unique(),
  totalEarned: integer("total_earned").notNull().default(0),
  totalSpent: integer("total_spent").notNull().default(0),
  balance: integer("balance").notNull().default(0),
  loyaltyLevelId: uuid("loyalty_level_id").references(() => loyaltyLevelsTable.id, { onDelete: "set null" }),
  streakDays: integer("streak_days").notNull().default(0),
  lastActivityAt: timestamp("last_activity_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("reward_points_user_id_idx").on(t.userId)]);

export const rewardTransactionsTable = pgTable("reward_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  points: integer("points").notNull(),
  type: text("type").notNull(),
  action: text("action").notNull(),
  description: text("description"),
  referenceId: text("reference_id"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("reward_transactions_user_id_idx").on(t.userId)]);

export const achievementsTable = pgTable("achievements", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
  badgeImageUrl: text("badge_image_url"),
  category: text("category").notNull().default("trading"),
  condition: jsonb("condition").notNull().default({}),
  rewardPoints: integer("reward_points").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const userAchievementsTable = pgTable("user_achievements", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  achievementId: uuid("achievement_id").notNull().references(() => achievementsTable.id, { onDelete: "cascade" }),
  earnedAt: timestamp("earned_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("user_achievements_user_id_idx").on(t.userId)]);

// ─── Referral Engine ─────────────────────────────────────────────────────────

export const referralTreeTable = pgTable("referral_tree", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  referrerId: uuid("referrer_id").references(() => usersTable.id, { onDelete: "set null" }),
  level: integer("level").notNull().default(1),
  path: text("path").array().notNull().default([]),
  teamVolume: numeric("team_volume", { precision: 28, scale: 8 }).notNull().default("0"),
  directCount: integer("direct_count").notNull().default(0),
  totalCount: integer("total_count").notNull().default(0),
  rank: text("rank").notNull().default("member"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("referral_tree_user_id_idx").on(t.userId),
  index("referral_tree_referrer_id_idx").on(t.referrerId),
]);

export const referralCommissionRulesTable = pgTable("referral_commission_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  level: integer("level").notNull(),
  commissionType: text("commission_type").notNull().default("percentage"),
  commissionValue: numeric("commission_value", { precision: 10, scale: 4 }).notNull(),
  tradingType: text("trading_type").notNull().default("spot"),
  minVolume: numeric("min_volume", { precision: 28, scale: 8 }).notNull().default("0"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const referralCommissionsTable = pgTable("referral_commissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  beneficiaryId: uuid("beneficiary_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  sourceUserId: uuid("source_user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  tradeId: uuid("trade_id"),
  level: integer("level").notNull().default(1),
  commissionCoin: text("commission_coin").notNull(),
  commissionAmount: numeric("commission_amount", { precision: 28, scale: 8 }).notNull(),
  tradingFee: numeric("trading_fee", { precision: 28, scale: 8 }).notNull(),
  commissionRate: numeric("commission_rate", { precision: 10, scale: 4 }).notNull(),
  status: text("status").notNull().default("pending"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("referral_commissions_beneficiary_idx").on(t.beneficiaryId),
  index("referral_commissions_source_user_idx").on(t.sourceUserId),
]);

// ─── Promotions ───────────────────────────────────────────────────────────────

export const promotionRulesTable = pgTable("promotion_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull().default("deposit_bonus"),
  conditions: jsonb("conditions").notNull().default({}),
  rewards: jsonb("rewards").notNull().default({}),
  maxUsageTotal: integer("max_usage_total"),
  maxUsagePerUser: integer("max_usage_per_user").notNull().default(1),
  usageCount: integer("usage_count").notNull().default(0),
  isActive: boolean("is_active").notNull().default(false),
  startDate: timestamp("start_date", { withTimezone: true }),
  endDate: timestamp("end_date", { withTimezone: true }),
  createdById: uuid("created_by_id").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const promoCodesTable = pgTable("promo_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  promotionRuleId: uuid("promotion_rule_id").references(() => promotionRulesTable.id, { onDelete: "cascade" }),
  discountType: text("discount_type").notNull().default("percentage"),
  discountValue: numeric("discount_value", { precision: 10, scale: 4 }).notNull(),
  minOrderValue: numeric("min_order_value", { precision: 28, scale: 8 }),
  maxDiscount: numeric("max_discount", { precision: 28, scale: 8 }),
  maxUsage: integer("max_usage"),
  usageCount: integer("usage_count").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdById: uuid("created_by_id").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("promo_codes_code_idx").on(t.code)]);

export const promoCodeUsagesTable = pgTable("promo_code_usages", {
  id: uuid("id").primaryKey().defaultRandom(),
  promoCodeId: uuid("promo_code_id").notNull().references(() => promoCodesTable.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  discountApplied: numeric("discount_applied", { precision: 28, scale: 8 }).notNull(),
  referenceType: text("reference_type"),
  referenceId: text("reference_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("promo_code_usages_promo_code_id_idx").on(t.promoCodeId),
  index("promo_code_usages_user_id_idx").on(t.userId),
]);

// ─── SEO ─────────────────────────────────────────────────────────────────────

export const seoSettingsTable = pgTable("seo_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  pageKey: text("page_key").notNull().unique(),
  pagePath: text("page_path").notNull(),
  title: text("title"),
  description: text("description"),
  keywords: text("keywords"),
  ogTitle: text("og_title"),
  ogDescription: text("og_description"),
  ogImage: text("og_image"),
  twitterCard: text("twitter_card").notNull().default("summary_large_image"),
  twitterTitle: text("twitter_title"),
  twitterDescription: text("twitter_description"),
  canonicalUrl: text("canonical_url"),
  noIndex: boolean("no_index").notNull().default(false),
  noFollow: boolean("no_follow").notNull().default(false),
  schemaMarkup: jsonb("schema_markup"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Business Metrics ─────────────────────────────────────────────────────────

export const businessMetricsTable = pgTable("business_metrics", {
  id: uuid("id").primaryKey().defaultRandom(),
  date: text("date").notNull().unique(),
  // Revenue
  dailyRevenue: numeric("daily_revenue", { precision: 28, scale: 8 }).notNull().default("0"),
  tradingFeeRevenue: numeric("trading_fee_revenue", { precision: 28, scale: 8 }).notNull().default("0"),
  withdrawalFeeRevenue: numeric("withdrawal_fee_revenue", { precision: 28, scale: 8 }).notNull().default("0"),
  referralRevenue: numeric("referral_revenue", { precision: 28, scale: 8 }).notNull().default("0"),
  vipRevenue: numeric("vip_revenue", { precision: 28, scale: 8 }).notNull().default("0"),
  // Volume
  tradingVolume: numeric("trading_volume", { precision: 28, scale: 8 }).notNull().default("0"),
  depositVolume: numeric("deposit_volume", { precision: 28, scale: 8 }).notNull().default("0"),
  withdrawalVolume: numeric("withdrawal_volume", { precision: 28, scale: 8 }).notNull().default("0"),
  // Users
  newUsers: integer("new_users").notNull().default(0),
  activeUsers: integer("active_users").notNull().default(0),
  tradingUsers: integer("trading_users").notNull().default(0),
  kycApprovedUsers: integer("kyc_approved_users").notNull().default(0),
  // Trades
  totalTrades: integer("total_trades").notNull().default(0),
  totalOrders: integer("total_orders").notNull().default(0),
  // Rates
  conversionRate: numeric("conversion_rate", { precision: 8, scale: 4 }).notNull().default("0"),
  retentionRate: numeric("retention_rate", { precision: 8, scale: 4 }).notNull().default("0"),
  // Countries
  topCountries: jsonb("top_countries").default([]),
  topCoins: jsonb("top_coins").default([]),
  topMarkets: jsonb("top_markets").default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("business_metrics_date_idx").on(t.date)]);

export const analyticsReportsTable = pgTable("analytics_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull().default("custom"),
  config: jsonb("config").notNull().default({}),
  lastResult: jsonb("last_result"),
  isScheduled: boolean("is_scheduled").notNull().default(false),
  scheduleExpression: text("schedule_expression"),
  lastRunAt: timestamp("last_run_at", { withTimezone: true }),
  nextRunAt: timestamp("next_run_at", { withTimezone: true }),
  createdById: uuid("created_by_id").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

// ─── Announcements ────────────────────────────────────────────────────────────

export const announcementsTable = pgTable("announcements", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  type: announcementTypeEnum("type").notNull().default("notice"),
  category: text("category").notNull().default("general"),
  priority: integer("priority").notNull().default(0),
  isActive: boolean("is_active").notNull().default(false),
  targetSegmentId: uuid("target_segment_id").references(() => crmSegmentsTable.id, { onDelete: "set null" }),
  targetCountries: text("target_countries").array().notNull().default([]),
  targetUserRoles: text("target_user_roles").array().notNull().default([]),
  imageUrl: text("image_url"),
  ctaText: text("cta_text"),
  ctaUrl: text("cta_url"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  viewCount: integer("view_count").notNull().default(0),
  createdById: uuid("created_by_id").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [index("announcements_is_active_idx").on(t.isActive)]);

// ─── Types ────────────────────────────────────────────────────────────────────

export type CrmCustomer = typeof crmCustomersTable.$inferSelect;
export type CrmNote = typeof crmNotesTable.$inferSelect;
export type CrmTag = typeof crmTagsTable.$inferSelect;
export type CrmSegment = typeof crmSegmentsTable.$inferSelect;
export type SupportTicket = typeof supportTicketsTable.$inferSelect;
export type SupportTicketMessage = typeof supportTicketMessagesTable.$inferSelect;
export type SupportDepartment = typeof supportDepartmentsTable.$inferSelect;
export type KnowledgeBaseArticle = typeof knowledgeBaseArticlesTable.$inferSelect;
export type Campaign = typeof campaignsTable.$inferSelect;
export type EmailTemplate = typeof emailTemplatesTable.$inferSelect;
export type SmsTemplate = typeof smsTemplatesTable.$inferSelect;
export type PushTemplate = typeof pushTemplatesTable.$inferSelect;
export type MarketingBanner = typeof marketingBannersTable.$inferSelect;
export type LoyaltyLevel = typeof loyaltyLevelsTable.$inferSelect;
export type RewardPoints = typeof rewardPointsTable.$inferSelect;
export type Achievement = typeof achievementsTable.$inferSelect;
export type ReferralTree = typeof referralTreeTable.$inferSelect;
export type ReferralCommission = typeof referralCommissionsTable.$inferSelect;
export type PromotionRule = typeof promotionRulesTable.$inferSelect;
export type PromoCode = typeof promoCodesTable.$inferSelect;
export type SeoSetting = typeof seoSettingsTable.$inferSelect;
export type BusinessMetric = typeof businessMetricsTable.$inferSelect;
export type Announcement = typeof announcementsTable.$inferSelect;
