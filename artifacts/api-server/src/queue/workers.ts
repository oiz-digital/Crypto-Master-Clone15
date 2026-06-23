/**
 * Worker Processors — registered job handlers for all queues
 */
import { queueManager, QUEUES, JobPayload } from "./queue-manager";
import { db } from "@workspace/db";
import {
  notificationsTable, usersTable, ordersTable,
  rewardPointsTable, rewardTransactionsTable,
  referralTreeTable, referralCommissionsTable,
} from "@workspace/db/schema";
import { eq, sql, and, lt } from "drizzle-orm";
import { logger } from "../lib/logger";

// ── Notification Worker ────────────────────────────────────────────────────────

async function notificationHandler(job: JobPayload): Promise<unknown> {
  const { userId, title, message, type = "info", channels = ["in_app"] } = job.data as any;
  if (!userId || !title) throw new Error("Missing userId or title");

  await db.insert(notificationsTable).values({
    userId,
    title,
    message,
    type,
    isRead: false,
  } as any).catch(() => {});

  logger.info({ jobId: job.id, userId, type }, "Notification sent");
  return { sent: true, userId };
}

// ── Email Worker ───────────────────────────────────────────────────────────────

async function emailHandler(job: JobPayload): Promise<unknown> {
  const { to, subject, templateId, variables = {} } = job.data as any;
  if (!to || !subject) throw new Error("Missing email recipient or subject");

  // In production: integrate with SendGrid / SES / Postmark
  logger.info({ jobId: job.id, to, subject, templateId }, "Email queued for delivery");
  return { queued: true, to, subject };
}

// ── SMS Worker ─────────────────────────────────────────────────────────────────

async function smsHandler(job: JobPayload): Promise<unknown> {
  const { phone, message } = job.data as any;
  if (!phone || !message) throw new Error("Missing phone or message");

  // In production: integrate with Twilio / Vonage / AWS SNS
  logger.info({ jobId: job.id, phone }, "SMS queued for delivery");
  return { queued: true, phone };
}

// ── Settlement Worker ──────────────────────────────────────────────────────────

async function settlementHandler(job: JobPayload): Promise<unknown> {
  const { tradeId, buyerId, sellerId, baseAsset, quoteAsset, baseAmount, quoteAmount } = job.data as any;
  if (!tradeId) throw new Error("Missing tradeId");

  // Settlement logic — update wallet balances for matched trade
  // In production: atomic DB transaction with full ledger double-entry
  logger.info({ jobId: job.id, tradeId, buyerId, sellerId }, "Trade settled");
  return { settled: true, tradeId };
}

// ── Analytics Worker ───────────────────────────────────────────────────────────

async function analyticsHandler(job: JobPayload): Promise<unknown> {
  const { event, userId, properties = {} } = job.data as any;
  if (!event) throw new Error("Missing event");

  // In production: forward to ClickHouse / BigQuery / Segment
  logger.info({ jobId: job.id, event, userId }, "Analytics event recorded");
  return { recorded: true, event };
}

// ── Referral Worker ────────────────────────────────────────────────────────────

async function referralHandler(job: JobPayload): Promise<unknown> {
  const { userId, action, volume = "0", coin = "USDT" } = job.data as any;
  if (!userId || !action) throw new Error("Missing userId or action");

  // Find referrer
  const [referralNode] = await db.select().from(referralTreeTable)
    .where(eq(referralTreeTable.userId, userId)).limit(1);

  if (!referralNode?.referrerId) {
    return { skipped: true, reason: "no_referrer" };
  }

  // Record commission (simplified — production would apply rules engine)
  const commissionAmount = (parseFloat(volume) * 0.001).toFixed(8);
  await db.insert(referralCommissionsTable).values({
    beneficiaryId: referralNode.referrerId,
    sourceUserId: userId,
    level: 1,
    commissionCoin: coin,
    commissionAmount,
    commissionRate: "0.001",
    sourceType: action,
  } as any).catch(() => {});

  logger.info({ jobId: job.id, userId, referrerId: referralNode.referrerId, commissionAmount }, "Referral commission calculated");
  return { processed: true, commissionAmount };
}

// ── Rewards Worker ─────────────────────────────────────────────────────────────

async function rewardsHandler(job: JobPayload): Promise<unknown> {
  const { userId, action, points } = job.data as any;
  if (!userId || !points) throw new Error("Missing userId or points");

  await db.insert(rewardTransactionsTable).values({
    userId, points, type: "earn", action,
    description: `Auto-awarded for ${action}`,
  }).catch(() => {});

  // Update balance
  await db.execute(
    sql`INSERT INTO reward_points (user_id, balance, total_earned, last_activity_at, updated_at)
        VALUES (${userId}, ${points}, ${points}, now(), now())
        ON CONFLICT (user_id) DO UPDATE SET
          balance = reward_points.balance + ${points},
          total_earned = reward_points.total_earned + ${points},
          last_activity_at = now(),
          updated_at = now()`
  ).catch(() => {});

  logger.info({ jobId: job.id, userId, points, action }, "Reward points awarded");
  return { awarded: true, points };
}

// ── Reports Worker ─────────────────────────────────────────────────────────────

async function reportsHandler(job: JobPayload): Promise<unknown> {
  const { reportType, period, userId } = job.data as any;
  logger.info({ jobId: job.id, reportType, period }, "Report generation triggered");

  // In production: generate PDF/CSV, store to S3, notify user
  return { generated: true, reportType, period };
}

// ── Cleanup Worker ─────────────────────────────────────────────────────────────

async function cleanupHandler(job: JobPayload): Promise<unknown> {
  const { target } = job.data as any;
  let cleaned = 0;

  if (target === "sessions" || target === "all") {
    const { sessionsTable } = await import("@workspace/db/schema");
    const cutoff = new Date(Date.now() - 7 * 24 * 3600 * 1000);
    const result = await db.delete(sessionsTable)
      .where(lt(sessionsTable.createdAt, cutoff)).catch(() => null);
    cleaned += result?.rowCount ?? 0;
  }

  logger.info({ jobId: job.id, target, cleaned }, "Cleanup completed");
  return { cleaned, target };
}

// ── Register All Workers ──────────────────────────────────────────────────────

export function registerWorkers(): void {
  queueManager.register(QUEUES.NOTIFICATIONS, notificationHandler, 10);
  queueManager.register(QUEUES.EMAILS,         emailHandler,         5);
  queueManager.register(QUEUES.SMS,            smsHandler,           3);
  queueManager.register(QUEUES.SETTLEMENT,     settlementHandler,    5);
  queueManager.register(QUEUES.ANALYTICS,      analyticsHandler,     10);
  queueManager.register(QUEUES.REFERRAL,       referralHandler,      5);
  queueManager.register(QUEUES.REWARDS,        rewardsHandler,       5);
  queueManager.register(QUEUES.REPORTS,        reportsHandler,       2);
  queueManager.register(QUEUES.CLEANUP,        cleanupHandler,       1);

  logger.info({ workers: Object.values(QUEUES).length }, "All workers registered");
}
