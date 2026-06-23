/**
 * Queue Manager — In-process job queue with BullMQ-ready interface
 * Falls back gracefully when Redis is unavailable.
 * Production upgrade: swap EventEmitter for BullMQ Queue instances.
 */
import { EventEmitter } from "events";
import { db } from "@workspace/db";
import { queueJobsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger";

export interface JobPayload {
  id: string;
  name: string;
  queue: string;
  data: Record<string, unknown>;
  priority?: number;
  delay?: number;
  attempts?: number;
  maxAttempts?: number;
  scheduledFor?: Date;
}

export type JobHandler = (job: JobPayload) => Promise<unknown>;

interface QueueEntry {
  handler: JobHandler;
  concurrency: number;
  running: number;
}

class QueueManager extends EventEmitter {
  private queues = new Map<string, QueueEntry>();
  private pending = new Map<string, JobPayload[]>();
  private stats = new Map<string, { processed: number; failed: number; lastJobAt: Date | null }>();

  register(queueName: string, handler: JobHandler, concurrency = 5) {
    this.queues.set(queueName, { handler, concurrency, running: 0 });
    this.pending.set(queueName, []);
    this.stats.set(queueName, { processed: 0, failed: 0, lastJobAt: null });
    logger.info({ queue: queueName, concurrency }, "Queue registered");
  }

  async enqueue(queueName: string, jobName: string, data: Record<string, unknown>, options: {
    priority?: number;
    delay?: number;
    maxAttempts?: number;
    scheduledFor?: Date;
  } = {}): Promise<string> {
    const job: JobPayload = {
      id: `${queueName}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
      name: jobName,
      queue: queueName,
      data,
      priority: options.priority ?? 0,
      delay: options.delay ?? 0,
      maxAttempts: options.maxAttempts ?? 3,
      scheduledFor: options.scheduledFor,
      attempts: 0,
    };

    // Persist job to DB
    try {
      await db.insert(queueJobsTable).values({
        jobId: job.id,
        queue: queueName,
        name: jobName,
        status: options.delay || options.scheduledFor ? "delayed" : "waiting",
        priority: job.priority,
        maxAttempts: job.maxAttempts,
        data,
        scheduledFor: options.scheduledFor,
      });
    } catch (e) {
      logger.warn({ err: e }, "Failed to persist job to DB");
    }

    const delay = options.delay ?? 0;
    if (delay > 0 || options.scheduledFor) {
      const runAt = options.scheduledFor ? options.scheduledFor.getTime() : Date.now() + delay;
      setTimeout(() => this._dispatch(queueName, job), Math.max(0, runAt - Date.now()));
    } else {
      this._dispatch(queueName, job);
    }

    return job.id;
  }

  private _dispatch(queueName: string, job: JobPayload) {
    const entry = this.queues.get(queueName);
    if (!entry) {
      logger.warn({ queueName, jobId: job.id }, "No handler for queue");
      return;
    }

    const pending = this.pending.get(queueName)!;
    if (entry.running >= entry.concurrency) {
      pending.push(job);
      return;
    }

    this._run(queueName, job);
  }

  private async _run(queueName: string, job: JobPayload) {
    const entry = this.queues.get(queueName)!;
    const stat = this.stats.get(queueName)!;
    entry.running++;

    const startMs = Date.now();
    let status: "completed" | "failed" = "completed";

    try {
      await db.update(queueJobsTable)
        .set({ status: "active", startedAt: new Date() })
        .where(eq(queueJobsTable.jobId, job.id))
        .catch(() => {});

      const result = await entry.handler({ ...job, attempts: (job.attempts ?? 0) + 1 });

      const dur = Date.now() - startMs;
      stat.processed++;
      stat.lastJobAt = new Date();

      await db.update(queueJobsTable)
        .set({ status: "completed", result: result as any, completedAt: new Date(), processingTime: dur, attempts: (job.attempts ?? 0) + 1 })
        .where(eq(queueJobsTable.jobId, job.id))
        .catch(() => {});

      this.emit("completed", { queue: queueName, jobId: job.id, durationMs: dur });

    } catch (err: unknown) {
      status = "failed";
      stat.failed++;
      const errMsg = err instanceof Error ? err.message : String(err);
      logger.error({ queue: queueName, jobId: job.id, err: errMsg }, "Job failed");

      await db.update(queueJobsTable)
        .set({ status: "failed", error: errMsg, failedAt: new Date(), attempts: (job.attempts ?? 0) + 1 })
        .where(eq(queueJobsTable.jobId, job.id))
        .catch(() => {});

      this.emit("failed", { queue: queueName, jobId: job.id, error: errMsg });

    } finally {
      entry.running--;
      // Process next pending job
      const pending = this.pending.get(queueName) ?? [];
      if (pending.length > 0) {
        const next = pending.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0)).shift()!;
        this.pending.set(queueName, pending);
        setImmediate(() => this._run(queueName, next));
      }
    }
  }

  getStats() {
    const result: Record<string, any> = {};
    for (const [name, stat] of this.stats) {
      const entry = this.queues.get(name)!;
      const pending = this.pending.get(name) ?? [];
      result[name] = {
        name,
        running: entry?.running ?? 0,
        pending: pending.length,
        processed: stat.processed,
        failed: stat.failed,
        lastJobAt: stat.lastJobAt,
        status: (entry?.running ?? 0) > 0 ? "active" : "idle",
      };
    }
    return result;
  }

  getQueueNames(): string[] {
    return Array.from(this.queues.keys());
  }
}

export const queueManager = new QueueManager();

export const QUEUES = {
  NOTIFICATIONS: "notifications",
  EMAILS: "emails",
  SMS: "sms",
  SETTLEMENT: "settlement",
  ANALYTICS: "analytics",
  REFERRAL: "referral",
  REWARDS: "rewards",
  REPORTS: "reports",
  CLEANUP: "cleanup",
} as const;
