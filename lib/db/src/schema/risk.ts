import {
  pgTable, text, timestamp, uuid, decimal, integer, boolean, jsonb, index,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";

// ─── Market Surveillance ──────────────────────────────────────────────────────

export const marketSurveillanceTable = pgTable("market_surveillance", {
  id: uuid("id").primaryKey().defaultRandom(),
  symbol: text("symbol").notNull(),
  patternType: text("pattern_type").notNull(),
  // wash_trading | spoofing | layering | quote_stuffing | pump_dump
  // suspicious_trading | abnormal_volume | abnormal_price | hf_abuse | manipulation
  severity: text("severity").notNull().default("medium"), // low | medium | high | critical
  userId: uuid("user_id").references(() => usersTable.id, { onDelete: "set null" }),
  userEmail: text("user_email"),
  description: text("description").notNull(),
  evidence: jsonb("evidence").$type<{
    orderIds?: string[];
    tradeIds?: string[];
    priceDeviation?: number;
    volumeDeviation?: number;
    orderCount?: number;
    timeWindowSec?: number;
    metric?: string;
    threshold?: number;
    actual?: number;
    [key: string]: unknown;
  }>().default({}),
  status: text("status").notNull().default("open"), // open | investigating | resolved | dismissed
  assignedTo: uuid("assigned_to").references(() => usersTable.id, { onDelete: "set null" }),
  resolvedBy: uuid("resolved_by").references(() => usersTable.id, { onDelete: "set null" }),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  resolution: text("resolution"),
  notes: text("notes"),
  autoDetected: boolean("auto_detected").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("msurv_symbol_idx").on(t.symbol),
  index("msurv_pattern_type_idx").on(t.patternType),
  index("msurv_severity_idx").on(t.severity),
  index("msurv_status_idx").on(t.status),
  index("msurv_user_id_idx").on(t.userId),
  index("msurv_created_at_idx").on(t.createdAt),
]);

// ─── Compliance Cases ─────────────────────────────────────────────────────────

export const complianceCasesTable = pgTable("compliance_cases", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  userEmail: text("user_email"),
  caseType: text("case_type").notNull(),
  // aml | pep | sanctions | travel_rule | kyc | risk_review | suspicious_activity | other
  status: text("status").notNull().default("open"),
  // open | in_review | pending_documents | escalated | cleared | flagged | closed
  riskScore: integer("risk_score").notNull().default(0), // 0-100
  riskLevel: text("risk_level").notNull().default("low"), // low | medium | high | critical
  priority: text("priority").notNull().default("normal"), // low | normal | high | urgent
  title: text("title").notNull(),
  description: text("description"),
  evidence: jsonb("evidence").$type<{
    transactionIds?: string[];
    depositIds?: string[];
    withdrawalIds?: string[];
    ipAddresses?: string[];
    countries?: string[];
    amount?: string;
    currency?: string;
    flags?: string[];
    [key: string]: unknown;
  }>().default({}),
  assignedTo: uuid("assigned_to").references(() => usersTable.id, { onDelete: "set null" }),
  assignedAt: timestamp("assigned_at", { withTimezone: true }),
  reviewedBy: uuid("reviewed_by").references(() => usersTable.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  resolution: text("resolution"),
  resolutionNotes: text("resolution_notes"),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  closedBy: uuid("closed_by").references(() => usersTable.id, { onDelete: "set null" }),
  dueAt: timestamp("due_at", { withTimezone: true }),
  regulatoryRef: text("regulatory_ref"),
  tags: jsonb("tags").$type<string[]>().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("cc_user_id_idx").on(t.userId),
  index("cc_case_type_idx").on(t.caseType),
  index("cc_status_idx").on(t.status),
  index("cc_risk_level_idx").on(t.riskLevel),
  index("cc_priority_idx").on(t.priority),
  index("cc_created_at_idx").on(t.createdAt),
]);

// ─── System Health Snapshots ──────────────────────────────────────────────────

export const systemHealthTable = pgTable("system_health", {
  id: uuid("id").primaryKey().defaultRandom(),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
  cpuPercent: decimal("cpu_percent", { precision: 6, scale: 2 }).notNull().default("0"),
  ramUsedMb: decimal("ram_used_mb", { precision: 10, scale: 2 }).notNull().default("0"),
  ramTotalMb: decimal("ram_total_mb", { precision: 10, scale: 2 }).notNull().default("0"),
  ramPercent: decimal("ram_percent", { precision: 6, scale: 2 }).notNull().default("0"),
  dbHealthy: boolean("db_healthy").notNull().default(true),
  dbLatencyMs: integer("db_latency_ms").notNull().default(0),
  wsConnections: integer("ws_connections").notNull().default(0),
  activeSessions: integer("active_sessions").notNull().default(0),
  ordersPerSec: decimal("orders_per_sec", { precision: 10, scale: 2 }).notNull().default("0"),
  tradesPerSec: decimal("trades_per_sec", { precision: 10, scale: 2 }).notNull().default("0"),
  matchingLatencyUs: decimal("matching_latency_us", { precision: 10, scale: 2 }).notNull().default("0"),
  apiRequestsPerSec: decimal("api_requests_per_sec", { precision: 10, scale: 2 }).notNull().default("0"),
  engineStatus: text("engine_status").notNull().default("running"),
  overallHealth: text("overall_health").notNull().default("healthy"), // healthy | degraded | critical | down
  healthScore: integer("health_score").notNull().default(100), // 0-100
  details: jsonb("details").$type<Record<string, unknown>>().default({}),
}, (t) => [
  index("sh_timestamp_idx").on(t.timestamp),
  index("sh_overall_health_idx").on(t.overallHealth),
]);

// ─── System Alerts ────────────────────────────────────────────────────────────

export const systemAlertsTable = pgTable("system_alerts", {
  id: uuid("id").primaryKey().defaultRandom(),
  alertType: text("alert_type").notNull(),
  // high_cpu | high_ram | db_down | api_down | ws_down | engine_failure
  // smtp_failure | sms_failure | worker_failure | wallet_failure | disk_full | price_anomaly
  severity: text("severity").notNull().default("warning"), // info | warning | critical | emergency
  title: text("title").notNull(),
  message: text("message").notNull(),
  details: jsonb("details").$type<Record<string, unknown>>().default({}),
  status: text("status").notNull().default("active"), // active | acknowledged | resolved | suppressed
  acknowledgedBy: uuid("acknowledged_by").references(() => usersTable.id, { onDelete: "set null" }),
  acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  autoResolved: boolean("auto_resolved").notNull().default(false),
  notificationSent: boolean("notification_sent").notNull().default(false),
  metric: text("metric"),
  threshold: decimal("threshold", { precision: 10, scale: 2 }),
  actual: decimal("actual", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("sa_alert_type_idx").on(t.alertType),
  index("sa_severity_idx").on(t.severity),
  index("sa_status_idx").on(t.status),
  index("sa_created_at_idx").on(t.createdAt),
]);

// ─── Performance Metrics (time-series) ───────────────────────────────────────

export const performanceMetricsTable = pgTable("performance_metrics", {
  id: uuid("id").primaryKey().defaultRandom(),
  metricName: text("metric_name").notNull(),
  // api_latency_p50 | api_latency_p99 | db_latency | matching_latency_us
  // orders_per_sec | trades_per_sec | ws_messages_per_sec | active_users
  value: decimal("value", { precision: 20, scale: 6 }).notNull(),
  unit: text("unit").notNull().default("ms"), // ms | µs | % | count | mb | rps
  tags: jsonb("tags").$type<Record<string, string>>().default({}),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("pm_metric_name_idx").on(t.metricName),
  index("pm_timestamp_idx").on(t.timestamp),
]);

// ─── Backup History ───────────────────────────────────────────────────────────

export const backupHistoryTable = pgTable("backup_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  backupType: text("backup_type").notNull().default("manual"),
  // manual | automatic | daily | weekly | monthly
  scope: text("scope").notNull().default("full"),
  // full | schema | data | wallets | orders | trades
  status: text("status").notNull().default("pending"),
  // pending | running | completed | failed | verified
  fileName: text("file_name"),
  fileSizeMb: decimal("file_size_mb", { precision: 10, scale: 2 }),
  checksum: text("checksum"),
  location: text("location"), // local | s3 | gcs | azure
  retentionDays: integer("retention_days").notNull().default(30),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  durationSec: integer("duration_sec"),
  initiatedBy: uuid("initiated_by").references(() => usersTable.id, { onDelete: "set null" }),
  errorMessage: text("error_message"),
  notes: text("notes"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("bh_backup_type_idx").on(t.backupType),
  index("bh_status_idx").on(t.status),
  index("bh_created_at_idx").on(t.createdAt),
]);

// ─── Exchange Statistics (daily rollup) ───────────────────────────────────────

export const exchangeStatisticsTable = pgTable("exchange_statistics", {
  id: uuid("id").primaryKey().defaultRandom(),
  date: text("date").notNull().unique(), // YYYY-MM-DD
  totalUsers: integer("total_users").notNull().default(0),
  newUsers: integer("new_users").notNull().default(0),
  activeUsers: integer("active_users").notNull().default(0),
  vipUsers: integer("vip_users").notNull().default(0),
  totalOrders: integer("total_orders").notNull().default(0),
  filledOrders: integer("filled_orders").notNull().default(0),
  cancelledOrders: integer("cancelled_orders").notNull().default(0),
  totalTrades: integer("total_trades").notNull().default(0),
  tradingVolumeUsdt: decimal("trading_volume_usdt", { precision: 36, scale: 2 }).notNull().default("0"),
  totalDepositsUsdt: decimal("total_deposits_usdt", { precision: 36, scale: 2 }).notNull().default("0"),
  totalWithdrawalsUsdt: decimal("total_withdrawals_usdt", { precision: 36, scale: 2 }).notNull().default("0"),
  totalFeeRevenue: decimal("total_fee_revenue", { precision: 36, scale: 8 }).notNull().default("0"),
  riskEventsCount: integer("risk_events_count").notNull().default(0),
  surveillanceAlertsCount: integer("surveillance_alerts_count").notNull().default(0),
  kycApproved: integer("kyc_approved").notNull().default(0),
  kycPending: integer("kyc_pending").notNull().default(0),
  topPair: text("top_pair"),
  topCoin: text("top_coin"),
  peakOnlineUsers: integer("peak_online_users").notNull().default(0),
  avgMatchingLatencyUs: decimal("avg_matching_latency_us", { precision: 10, scale: 2 }).notNull().default("0"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("es_date_idx").on(t.date),
]);

// ─── Types ────────────────────────────────────────────────────────────────────

export type MarketSurveillanceAlert = typeof marketSurveillanceTable.$inferSelect;
export type ComplianceCase = typeof complianceCasesTable.$inferSelect;
export type SystemHealth = typeof systemHealthTable.$inferSelect;
export type SystemAlert = typeof systemAlertsTable.$inferSelect;
export type PerformanceMetric = typeof performanceMetricsTable.$inferSelect;
export type BackupHistory = typeof backupHistoryTable.$inferSelect;
export type ExchangeStatistic = typeof exchangeStatisticsTable.$inferSelect;
