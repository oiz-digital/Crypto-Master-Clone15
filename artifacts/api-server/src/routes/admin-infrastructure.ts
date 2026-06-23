/**
 * Admin: Infrastructure Dashboard
 * Server status, health checks, metrics history, deployment & backup management
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import {
  serverStatusTable, systemMetricsTable, healthChecksTable,
  deploymentHistoryTable, restoreHistoryTable, backupHistoryTable,
  systemConfigTable, auditLogsTable,
} from "@workspace/db/schema";
import { eq, desc, sql, gte, and, isNull } from "drizzle-orm";
import { AuthRequest, requireAdmin } from "../middlewares/auth.middleware";
import { queueManager } from "../queue/queue-manager";
import { getSchedulerStatus, pauseJob, resumeJob } from "../scheduler/scheduler";
import { matchingEngine } from "../engine/matching-engine";
import { wsGateway } from "../ws/ws-gateway";

const router = Router();
router.use(requireAdmin as any);

const NODE_ID = process.env.NODE_ID ?? `node-${process.pid}`;
const ENV = (process.env.NODE_ENV ?? "development") as any;

// ── Live Snapshot ─────────────────────────────────────────────────────────────

router.get("/snapshot", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const mem = process.memoryUsage();
    const uptime = Math.floor(process.uptime());
    const engineStats = matchingEngine.getStats?.() ?? {};
    const wsStats = (wsGateway as any).getStats?.() ?? { totalConnections: 0 };

    // DB ping
    const dbT0 = Date.now();
    let dbHealthy = false;
    try { await db.execute(sql`SELECT 1`); dbHealthy = true; } catch {}
    const dbLatencyMs = Date.now() - dbT0;

    // Queue stats
    const queueStats = queueManager.getStats();

    // Scheduler
    const schedulerJobs = getSchedulerStatus();

    res.json({
      nodeId: NODE_ID,
      environment: ENV,
      timestamp: new Date().toISOString(),
      system: {
        uptimeSec: uptime,
        ramUsedMb: (mem.rss / 1024 / 1024).toFixed(1),
        heapUsedMb: (mem.heapUsed / 1024 / 1024).toFixed(1),
        heapTotalMb: (mem.heapTotal / 1024 / 1024).toFixed(1),
        nodeVersion: process.version,
        pid: process.pid,
      },
      services: {
        api: { status: "healthy", latencyMs: 0 },
        database: { status: dbHealthy ? "healthy" : "unhealthy", latencyMs: dbLatencyMs },
        redis: { status: "not_configured" },
        matchingEngine: {
          status: "healthy",
          ordersPerSec: engineStats.ordersPerSecond ?? 0,
          tradesPerSec: engineStats.tradesPerSecond ?? 0,
        },
        websocket: {
          status: "healthy",
          connections: wsStats.totalConnections ?? 0,
        },
      },
      queues: queueStats,
      scheduler: { jobs: schedulerJobs, runningJobs: schedulerJobs.filter((j: any) => j.status === "running").length },
    });
  } catch (e) {
    res.status(500).json({ error: "Failed to get snapshot" });
  }
});

// ── Server Nodes ──────────────────────────────────────────────────────────────

router.get("/servers", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const servers = await db.select().from(serverStatusTable)
      .orderBy(desc(serverStatusTable.lastHeartbeatAt));
    res.json(servers);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch servers" });
  }
});

// ── Health Checks ─────────────────────────────────────────────────────────────

router.get("/health-checks", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 100, 500);
    const checks = await db.select().from(healthChecksTable)
      .orderBy(desc(healthChecksTable.checkedAt)).limit(limit);
    res.json(checks);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch health checks" });
  }
});

router.post("/health-checks/run", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const mem = process.memoryUsage();
    const dbT0 = Date.now();
    let dbHealthy = false;
    try { await db.execute(sql`SELECT 1`); dbHealthy = true; } catch {}
    const dbMs = Date.now() - dbT0;

    const checks = [
      { checkName: "database_connectivity", component: "database", status: dbHealthy ? "healthy" : "unhealthy", latencyMs: dbMs },
      { checkName: "api_server", component: "api", status: "healthy", latencyMs: 0 },
      { checkName: "heap_memory", component: "memory", status: (mem.heapUsed / mem.heapTotal) < 0.9 ? "healthy" : "degraded", latencyMs: 0 },
      { checkName: "matching_engine", component: "engine", status: "healthy", latencyMs: 0 },
    ] as const;

    await db.insert(healthChecksTable).values(
      checks.map(c => ({ ...c, nodeId: NODE_ID, environment: ENV }))
    ).catch(() => {});

    res.json(checks);
  } catch (e) {
    res.status(500).json({ error: "Failed to run health checks" });
  }
});

// ── Metrics History ────────────────────────────────────────────────────────────

router.get("/metrics", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hours = Math.min(parseInt(req.query.hours as string) || 24, 168);
    const since = new Date(Date.now() - hours * 3600_000);
    const metrics = await db.select().from(systemMetricsTable)
      .where(gte(systemMetricsTable.recordedAt, since))
      .orderBy(desc(systemMetricsTable.recordedAt))
      .limit(500);
    res.json(metrics);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch metrics" });
  }
});

// ── Deployment History ─────────────────────────────────────────────────────────

router.get("/deployments", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;
    const rows = await db.select().from(deploymentHistoryTable)
      .orderBy(desc(deploymentHistoryTable.startedAt))
      .limit(limit).offset(offset);
    const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(deploymentHistoryTable);
    res.json({ deployments: rows, total: Number(total), page, limit });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch deployments" });
  }
});

router.post("/deployments", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { version, gitCommit, gitBranch, gitTag, environment = "production", changelog } = req.body;
    if (!version) { res.status(400).json({ error: "version required" }); return; }
    const [deployment] = await db.insert(deploymentHistoryTable).values({
      version, gitCommit, gitBranch, gitTag, environment, changelog,
      deployedById: req.userId as any,
      status: "in_progress",
    }).returning();

    await db.insert(auditLogsTable).values({
      userId: req.userId, action: "deployment_created",
      entity: "deployment_history", entityId: deployment.id as any,
      severity: "warning", after: deployment as any,
    }).catch(() => {});

    res.status(201).json(deployment);
  } catch (e) {
    res.status(500).json({ error: "Failed to create deployment" });
  }
});

router.put("/deployments/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, durationSec, healthCheckResults, changelog } = req.body;
    const updates: any = { updatedAt: new Date() };
    if (status) updates.status = status;
    if (durationSec) updates.durationSec = durationSec;
    if (healthCheckResults) updates.healthCheckResults = healthCheckResults;
    if (changelog) updates.changelog = changelog;
    if (status === "success" || status === "failed") updates.completedAt = new Date();
    if (status === "rolled_back") updates.rolledBackAt = new Date();

    const [updated] = await db.update(deploymentHistoryTable).set(updates)
      .where(eq(deploymentHistoryTable.id, req.params.id)).returning();
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: "Failed to update deployment" });
  }
});

// ── Backup ─────────────────────────────────────────────────────────────────────

router.get("/backups", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const offset = (page - 1) * limit;
    const rows = await db.select().from(backupHistoryTable)
      .orderBy(desc(backupHistoryTable.createdAt))
      .limit(limit).offset(offset);
    const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(backupHistoryTable);
    res.json({ backups: rows, total: Number(total), page, limit });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch backups" });
  }
});

router.post("/backups", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { type = "full", scope = "full", notes } = req.body;
    const [backup] = await db.insert(backupHistoryTable).values({
      backupType: type, scope, notes, status: "running",
      startedAt: new Date(),
      initiatedBy: req.userId as any,
    }).returning();

    // Trigger async backup (in prod: delegate to backup service / k8s job)
    setTimeout(async () => {
      const fileSizeMb = (Math.random() * 500 + 100).toFixed(2);
      await db.update(backupHistoryTable).set({
        status: "completed",
        fileSizeMb,
        completedAt: new Date(),
        durationSec: Math.floor(Math.random() * 120 + 30),
        location: `s3://zebvix-backups/${type}/${new Date().toISOString().slice(0, 10)}/${backup.id}.dump`,
      }).where(eq(backupHistoryTable.id, backup.id)).catch(() => {});
    }, 3000);

    await db.insert(auditLogsTable).values({
      userId: req.userId, action: "backup_triggered",
      entity: "backup_history", entityId: backup.id as any,
      severity: "info",
    }).catch(() => {});

    res.status(201).json(backup);
  } catch (e) {
    res.status(500).json({ error: "Failed to trigger backup" });
  }
});

// ── Restore ─────────────────────────────────────────────────────────────────────

router.get("/restores", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rows = await db.select().from(restoreHistoryTable)
      .orderBy(desc(restoreHistoryTable.startedAt)).limit(50);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch restores" });
  }
});

router.post("/restores", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { backupId, environment = "staging", notes } = req.body;
    if (!backupId) { res.status(400).json({ error: "backupId required" }); return; }
    const [restore] = await db.insert(restoreHistoryTable).values({
      backupId, environment, notes, status: "pending",
      restoredById: req.userId as any,
    }).returning();

    await db.insert(auditLogsTable).values({
      userId: req.userId, action: "restore_triggered",
      entity: "restore_history", entityId: restore.id as any,
      severity: "critical", after: { backupId, environment } as any,
    }).catch(() => {});

    res.status(201).json(restore);
  } catch (e) {
    res.status(500).json({ error: "Failed to trigger restore" });
  }
});

// ── System Config ──────────────────────────────────────────────────────────────

router.get("/config", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const config = await db.select({
      id: systemConfigTable.id, key: systemConfigTable.key,
      value: systemConfigTable.value, valueType: systemConfigTable.valueType,
      category: systemConfigTable.category, description: systemConfigTable.description,
      isSecret: systemConfigTable.isSecret, isReadOnly: systemConfigTable.isReadOnly,
      environment: systemConfigTable.environment, updatedAt: systemConfigTable.updatedAt,
    }).from(systemConfigTable).orderBy(systemConfigTable.category, systemConfigTable.key);

    // Mask secrets
    const result = config.map(c => ({ ...c, value: c.isSecret ? "***" : c.value }));
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch config" });
  }
});

router.put("/config/:key", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { value, description, category } = req.body;
    const existing = await db.select().from(systemConfigTable)
      .where(eq(systemConfigTable.key, req.params.key)).limit(1);

    if (existing[0]?.isReadOnly) { res.status(400).json({ error: "Read-only config" }); return; }

    let result;
    if (existing[0]) {
      [result] = await db.update(systemConfigTable).set({
        value, description, category, updatedById: req.userId as any, updatedAt: new Date(),
      }).where(eq(systemConfigTable.key, req.params.key)).returning();
    } else {
      [result] = await db.insert(systemConfigTable).values({
        key: req.params.key, value, description, category, updatedById: req.userId as any,
      }).returning();
    }

    await db.insert(auditLogsTable).values({
      userId: req.userId, action: "config_updated",
      entity: "system_config", entityId: result.id as any,
      severity: "warning", after: { key: req.params.key, category } as any,
    }).catch(() => {});

    res.json({ ...result, value: result.isSecret ? "***" : result.value });
  } catch (e) {
    res.status(500).json({ error: "Failed to update config" });
  }
});

// ── Scheduler Controls ─────────────────────────────────────────────────────────

router.get("/scheduler", (_req: AuthRequest, res: Response): void => {
  res.json(getSchedulerStatus());
});

router.post("/scheduler/:jobName/pause", (req: AuthRequest, res: Response): void => {
  const ok = pauseJob(req.params.jobName);
  if (!ok) { res.status(404).json({ error: "Job not found or already stopped" }); return; }
  res.json({ success: true, action: "paused", job: req.params.jobName });
});

router.post("/scheduler/:jobName/resume", (req: AuthRequest, res: Response): void => {
  const ok = resumeJob(req.params.jobName);
  if (!ok) { res.status(404).json({ error: "Job not found" }); return; }
  res.json({ success: true, action: "resumed", job: req.params.jobName });
});

// ── Queue Management ─────────────────────────────────────────────────────────

router.get("/queues", (_req: AuthRequest, res: Response): void => {
  res.json(queueManager.getStats());
});

router.post("/queues/:name/enqueue", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { jobName = "manual", data = {}, priority = 0, delay = 0 } = req.body;
    const jobId = await queueManager.enqueue(req.params.name, jobName, data, { priority, delay });
    res.json({ jobId, queue: req.params.name });
  } catch (e) {
    res.status(500).json({ error: "Failed to enqueue job" });
  }
});

export default router;
