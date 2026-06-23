/**
 * Infrastructure & DevOps Schema
 * system_config, system_metrics, health_checks, deployment_history,
 * restore_history, queue_jobs, worker_logs, scheduler_logs, server_status
 */
import {
  pgTable, uuid, varchar, text, integer, boolean, timestamp,
  jsonb, numeric, index, pgEnum,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ── Enums ─────────────────────────────────────────────────────────────────────

export const environmentEnum = pgEnum("environment", [
  "development", "testing", "qa", "uat", "staging",
  "production", "disaster_recovery", "sandbox",
]);

export const deploymentStatusEnum = pgEnum("deployment_status", [
  "pending", "in_progress", "success", "failed", "rolled_back", "cancelled",
]);

export const workerStatusEnum = pgEnum("worker_status", [
  "idle", "running", "paused", "stopped", "error", "draining",
]);

export const jobStatusEnum = pgEnum("job_status", [
  "waiting", "active", "completed", "failed", "delayed", "paused",
]);

export const healthStatusEnum = pgEnum("health_status", [
  "healthy", "degraded", "unhealthy", "unknown",
]);

export const alertSeverityEnum = pgEnum("infra_alert_severity", [
  "info", "warning", "critical", "emergency",
]);

// ── System Config ─────────────────────────────────────────────────────────────

export const systemConfigTable = pgTable("system_config", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: varchar("key", { length: 255 }).notNull().unique(),
  value: text("value"),
  valueType: varchar("value_type", { length: 50 }).default("string"),
  category: varchar("category", { length: 100 }).default("general"),
  description: text("description"),
  isSecret: boolean("is_secret").default(false),
  isReadOnly: boolean("is_read_only").default(false),
  environment: varchar("environment", { length: 50 }).default("all"),
  updatedById: uuid("updated_by_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, t => [
  index("idx_system_config_category").on(t.category),
  index("idx_system_config_env").on(t.environment),
]);

// ── System Metrics (time-series snapshots) ────────────────────────────────────

export const systemMetricsTable = pgTable("system_metrics", {
  id: uuid("id").primaryKey().defaultRandom(),
  nodeId: varchar("node_id", { length: 128 }).default("primary"),
  environment: environmentEnum("environment").default("production"),
  cpuPercent: numeric("cpu_percent", { precision: 5, scale: 2 }),
  ramUsedMb: numeric("ram_used_mb", { precision: 10, scale: 2 }),
  ramTotalMb: numeric("ram_total_mb", { precision: 10, scale: 2 }),
  heapUsedMb: numeric("heap_used_mb", { precision: 10, scale: 2 }),
  diskUsedGb: numeric("disk_used_gb", { precision: 10, scale: 2 }),
  diskTotalGb: numeric("disk_total_gb", { precision: 10, scale: 2 }),
  activeConnections: integer("active_connections").default(0),
  wsConnections: integer("ws_connections").default(0),
  requestsPerSec: numeric("requests_per_sec", { precision: 10, scale: 2 }),
  ordersPerSec: numeric("orders_per_sec", { precision: 10, scale: 2 }),
  tradesPerSec: numeric("trades_per_sec", { precision: 10, scale: 2 }),
  apiLatencyMs: numeric("api_latency_ms", { precision: 10, scale: 2 }),
  dbLatencyMs: numeric("db_latency_ms", { precision: 10, scale: 2 }),
  redisLatencyMs: numeric("redis_latency_ms", { precision: 10, scale: 2 }),
  queueDepth: integer("queue_depth").default(0),
  errorRate: numeric("error_rate", { precision: 5, scale: 4 }),
  uptimeSec: integer("uptime_sec"),
  meta: jsonb("meta"),
  recordedAt: timestamp("recorded_at").defaultNow(),
}, t => [
  index("idx_system_metrics_recorded").on(t.recordedAt),
  index("idx_system_metrics_node").on(t.nodeId),
]);

// ── Health Checks ──────────────────────────────────────────────────────────────

export const healthChecksTable = pgTable("health_checks", {
  id: uuid("id").primaryKey().defaultRandom(),
  checkName: varchar("check_name", { length: 128 }).notNull(),
  component: varchar("component", { length: 100 }).notNull(),
  status: healthStatusEnum("status").default("unknown"),
  latencyMs: integer("latency_ms"),
  message: text("message"),
  details: jsonb("details"),
  nodeId: varchar("node_id", { length: 128 }).default("primary"),
  environment: environmentEnum("environment").default("production"),
  checkedAt: timestamp("checked_at").defaultNow(),
}, t => [
  index("idx_health_checks_component").on(t.component),
  index("idx_health_checks_status").on(t.status),
  index("idx_health_checks_checked").on(t.checkedAt),
]);

// ── Deployment History ────────────────────────────────────────────────────────

export const deploymentHistoryTable = pgTable("deployment_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  version: varchar("version", { length: 64 }).notNull(),
  gitCommit: varchar("git_commit", { length: 64 }),
  gitBranch: varchar("git_branch", { length: 128 }),
  gitTag: varchar("git_tag", { length: 64 }),
  environment: environmentEnum("environment").notNull(),
  status: deploymentStatusEnum("status").default("pending"),
  deployedById: uuid("deployed_by_id"),
  deployedByName: varchar("deployed_by_name", { length: 128 }),
  changelog: text("changelog"),
  rollbackTarget: varchar("rollback_target", { length: 64 }),
  durationSec: integer("duration_sec"),
  artifactUrl: text("artifact_url"),
  healthCheckResults: jsonb("health_check_results"),
  meta: jsonb("meta"),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  rolledBackAt: timestamp("rolled_back_at"),
}, t => [
  index("idx_deployment_env").on(t.environment),
  index("idx_deployment_status").on(t.status),
  index("idx_deployment_started").on(t.startedAt),
]);

// ── Restore History ────────────────────────────────────────────────────────────

export const restoreHistoryTable = pgTable("restore_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  backupId: varchar("backup_id", { length: 255 }),
  backupType: varchar("backup_type", { length: 50 }).default("full"),
  environment: environmentEnum("environment").default("production"),
  status: varchar("status", { length: 50 }).default("pending"),
  restoredById: uuid("restored_by_id"),
  targetTimestamp: timestamp("target_timestamp"),
  affectedTables: jsonb("affected_tables"),
  rowsRestored: integer("rows_restored"),
  durationSec: integer("duration_sec"),
  notes: text("notes"),
  meta: jsonb("meta"),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
}, t => [
  index("idx_restore_history_env").on(t.environment),
  index("idx_restore_history_started").on(t.startedAt),
]);

// ── Queue Jobs ────────────────────────────────────────────────────────────────

export const queueJobsTable = pgTable("queue_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  jobId: varchar("job_id", { length: 255 }).notNull(),
  queue: varchar("queue", { length: 128 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  status: jobStatusEnum("status").default("waiting"),
  priority: integer("priority").default(0),
  attempts: integer("attempts").default(0),
  maxAttempts: integer("max_attempts").default(3),
  data: jsonb("data"),
  result: jsonb("result"),
  error: text("error"),
  processingTime: integer("processing_time_ms"),
  scheduledFor: timestamp("scheduled_for"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  failedAt: timestamp("failed_at"),
  createdAt: timestamp("created_at").defaultNow(),
}, t => [
  index("idx_queue_jobs_queue").on(t.queue),
  index("idx_queue_jobs_status").on(t.status),
  index("idx_queue_jobs_created").on(t.createdAt),
]);

// ── Worker Logs ────────────────────────────────────────────────────────────────

export const workerLogsTable = pgTable("worker_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  workerName: varchar("worker_name", { length: 128 }).notNull(),
  workerId: varchar("worker_id", { length: 128 }),
  status: workerStatusEnum("status").default("idle"),
  jobsProcessed: integer("jobs_processed").default(0),
  jobsFailed: integer("jobs_failed").default(0),
  avgProcessingMs: numeric("avg_processing_ms", { precision: 10, scale: 2 }),
  lastJobAt: timestamp("last_job_at"),
  errorMessage: text("error_message"),
  meta: jsonb("meta"),
  createdAt: timestamp("created_at").defaultNow(),
}, t => [
  index("idx_worker_logs_worker").on(t.workerName),
  index("idx_worker_logs_status").on(t.status),
]);

// ── Scheduler Logs ────────────────────────────────────────────────────────────

export const schedulerLogsTable = pgTable("scheduler_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  jobName: varchar("job_name", { length: 128 }).notNull(),
  cronExpression: varchar("cron_expression", { length: 128 }),
  status: varchar("status", { length: 50 }).default("pending"),
  durationMs: integer("duration_ms"),
  result: jsonb("result"),
  error: text("error"),
  nextRunAt: timestamp("next_run_at"),
  executedAt: timestamp("executed_at").defaultNow(),
}, t => [
  index("idx_scheduler_logs_job").on(t.jobName),
  index("idx_scheduler_logs_executed").on(t.executedAt),
]);

// ── Server Status ─────────────────────────────────────────────────────────────

export const serverStatusTable = pgTable("server_status", {
  id: uuid("id").primaryKey().defaultRandom(),
  nodeId: varchar("node_id", { length: 128 }).notNull().unique(),
  hostname: varchar("hostname", { length: 255 }),
  ipAddress: varchar("ip_address", { length: 64 }),
  region: varchar("region", { length: 64 }),
  environment: environmentEnum("environment").default("production"),
  role: varchar("role", { length: 64 }).default("api"),
  version: varchar("version", { length: 64 }),
  status: healthStatusEnum("status").default("healthy"),
  isLeader: boolean("is_leader").default(false),
  cpuPercent: numeric("cpu_percent", { precision: 5, scale: 2 }),
  ramUsedMb: numeric("ram_used_mb", { precision: 10, scale: 2 }),
  uptimeSec: integer("uptime_sec"),
  lastHeartbeatAt: timestamp("last_heartbeat_at"),
  meta: jsonb("meta"),
  registeredAt: timestamp("registered_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, t => [
  index("idx_server_status_env").on(t.environment),
  index("idx_server_status_role").on(t.role),
]);

// ── Feature Flags (infrastructure-level) ─────────────────────────────────────

export const featureFlagsInfraTable = pgTable("feature_flags_infra", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: varchar("key", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  isEnabled: boolean("is_enabled").default(false),
  rolloutPercent: integer("rollout_percent").default(100),
  allowedEnvironments: jsonb("allowed_environments").default(sql`'["production"]'`),
  conditions: jsonb("conditions").default(sql`'{}'`),
  category: varchar("category", { length: 100 }).default("feature"),
  createdById: uuid("created_by_id"),
  updatedById: uuid("updated_by_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, t => [
  index("idx_feature_flags_infra_key").on(t.key),
  index("idx_feature_flags_infra_enabled").on(t.isEnabled),
]);

// ── Types ──────────────────────────────────────────────────────────────────────

export type SystemConfig = typeof systemConfigTable.$inferSelect;
export type SystemMetrics = typeof systemMetricsTable.$inferSelect;
export type HealthCheck = typeof healthChecksTable.$inferSelect;
export type DeploymentHistory = typeof deploymentHistoryTable.$inferSelect;
export type RestoreHistory = typeof restoreHistoryTable.$inferSelect;
export type QueueJob = typeof queueJobsTable.$inferSelect;
export type WorkerLog = typeof workerLogsTable.$inferSelect;
export type SchedulerLog = typeof schedulerLogsTable.$inferSelect;
export type ServerStatus = typeof serverStatusTable.$inferSelect;
export type FeatureFlagInfra = typeof featureFlagsInfraTable.$inferSelect;
