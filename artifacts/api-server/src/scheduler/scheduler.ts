/**
 * Task Scheduler — Cron-style recurring jobs using setInterval
 * Production upgrade: replace with node-cron or BullMQ Scheduler.
 */
import { db } from "@workspace/db";
import {
  schedulerLogsTable, systemMetricsTable,
  serverStatusTable, queueJobsTable,
} from "@workspace/db/schema";
import { queueManager, QUEUES } from "../queue/queue-manager";
import { logger } from "../lib/logger";
import { matchingEngine } from "../engine/matching-engine";
import { wsGateway } from "../ws/ws-gateway";
import { sql } from "drizzle-orm";

interface ScheduledJob {
  name: string;
  cron: string;
  intervalMs: number;
  handler: () => Promise<void>;
  enabled: boolean;
  handle?: ReturnType<typeof setInterval>;
  lastRunAt?: Date;
  nextRunAt?: Date;
}

const NODE_ID = process.env.NODE_ID ?? `node-${process.pid}`;
const ENV = (process.env.NODE_ENV ?? "development") as any;

async function logRun(name: string, cron: string, status: string, durationMs: number, result?: unknown, error?: string) {
  await db.insert(schedulerLogsTable).values({
    jobName: name, cronExpression: cron, status, durationMs,
    result: result as any, error,
    executedAt: new Date(),
  }).catch(() => {});
}

// ── Job Definitions ────────────────────────────────────────────────────────────

const jobs: ScheduledJob[] = [

  // Collect system metrics every 30s
  {
    name: "collect_system_metrics",
    cron: "*/30 * * * * *",
    intervalMs: 30_000,
    enabled: true,
    handler: async () => {
      const mem = process.memoryUsage();
      const uptimeSec = Math.floor(process.uptime());
      const engineStats = matchingEngine.getStats?.() ?? {};
      const wsStats = (wsGateway as any).getStats?.() ?? { totalConnections: 0 };

      await db.insert(systemMetricsTable).values({
        nodeId: NODE_ID,
        environment: ENV,
        ramUsedMb: String((mem.rss / 1024 / 1024).toFixed(2)),
        heapUsedMb: String((mem.heapUsed / 1024 / 1024).toFixed(2)),
        wsConnections: wsStats.totalConnections ?? 0,
        ordersPerSec: String(engineStats.ordersPerSecond ?? 0),
        tradesPerSec: String(engineStats.tradesPerSecond ?? 0),
        uptimeSec,
      }).catch(() => {});
    },
  },

  // Heartbeat server status every 60s
  {
    name: "server_heartbeat",
    cron: "*/60 * * * * *",
    intervalMs: 60_000,
    enabled: true,
    handler: async () => {
      const mem = process.memoryUsage();
      const ramMb = String((mem.rss / 1024 / 1024).toFixed(2));
      const uptime = Math.floor(process.uptime());
      await db.insert(serverStatusTable)
        .values({
          nodeId: NODE_ID,
          environment: ENV,
          role: "api",
          version: process.env.npm_package_version ?? "1.0.0",
          status: "healthy",
          ramUsedMb: ramMb,
          uptimeSec: uptime,
          lastHeartbeatAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [serverStatusTable.nodeId],
          set: {
            status: sql`'healthy'`,
            ramUsedMb: sql`${ramMb}`,
            uptimeSec: sql`${uptime}`,
            lastHeartbeatAt: sql`now()`,
            updatedAt: sql`now()`,
          },
        })
        .catch(() => {});
    },
  },

  // Prune queue_jobs older than 30 days — daily at ~midnight
  {
    name: "cleanup_old_jobs",
    cron: "0 0 * * *",
    intervalMs: 24 * 3600_000,
    enabled: true,
    handler: async () => {
      const cutoff = new Date(Date.now() - 30 * 24 * 3600_000);
      await db.delete(queueJobsTable)
        .where(sql`created_at < ${cutoff} AND status IN ('completed', 'failed')`)
        .catch(() => {});
    },
  },

  // Daily analytics snapshot — triggered once per day
  {
    name: "daily_analytics_snapshot",
    cron: "0 1 * * *",
    intervalMs: 24 * 3600_000,
    enabled: true,
    handler: async () => {
      await queueManager.enqueue(QUEUES.ANALYTICS, "daily_snapshot", { date: new Date().toISOString() });
    },
  },

  // Session cleanup — every 6 hours
  {
    name: "session_cleanup",
    cron: "0 */6 * * *",
    intervalMs: 6 * 3600_000,
    enabled: true,
    handler: async () => {
      await queueManager.enqueue(QUEUES.CLEANUP, "cleanup_sessions", { target: "sessions" });
    },
  },

  // Prune old system metrics — keep 7 days — every 6 hours
  {
    name: "metrics_cleanup",
    cron: "30 */6 * * *",
    intervalMs: 6 * 3600_000,
    enabled: true,
    handler: async () => {
      const cutoff = new Date(Date.now() - 7 * 24 * 3600_000);
      await db.delete(systemMetricsTable)
        .where(sql`recorded_at < ${cutoff}`)
        .catch(() => {});
    },
  },
];

// ── Scheduler Registry ────────────────────────────────────────────────────────

const registry = new Map<string, ScheduledJob>();

export function startScheduler(): void {
  for (const job of jobs) {
    if (!job.enabled) continue;
    registry.set(job.name, job);
    _scheduleJob(job);
    logger.info({ job: job.name, intervalMs: job.intervalMs }, "Scheduler job started");
  }
  logger.info({ count: registry.size }, "Scheduler started");
}

function _scheduleJob(job: ScheduledJob) {
  job.nextRunAt = new Date(Date.now() + job.intervalMs);
  job.handle = setInterval(async () => {
    const t0 = Date.now();
    job.lastRunAt = new Date();
    job.nextRunAt = new Date(Date.now() + job.intervalMs);
    try {
      await job.handler();
      await logRun(job.name, job.cron, "success", Date.now() - t0);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error({ job: job.name, err: msg }, "Scheduler job failed");
      await logRun(job.name, job.cron, "failed", Date.now() - t0, undefined, msg);
    }
  }, job.intervalMs);
}

export function stopScheduler(): void {
  for (const job of registry.values()) {
    if (job.handle) clearInterval(job.handle);
  }
  registry.clear();
  logger.info("Scheduler stopped");
}

export function getSchedulerStatus() {
  return Array.from(registry.values()).map(j => ({
    name: j.name,
    cron: j.cron,
    intervalMs: j.intervalMs,
    enabled: j.enabled,
    lastRunAt: j.lastRunAt,
    nextRunAt: j.nextRunAt,
    status: j.handle ? "running" : "stopped",
  }));
}

export function pauseJob(name: string): boolean {
  const job = registry.get(name);
  if (!job?.handle) return false;
  clearInterval(job.handle);
  job.handle = undefined;
  return true;
}

export function resumeJob(name: string): boolean {
  const job = registry.get(name);
  if (!job) return false;
  _scheduleJob(job);
  return true;
}
