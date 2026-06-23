import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { matchingEngine } from "../engine/matching-engine";
import { wsGateway } from "../ws/ws-gateway";

const router: IRouter = Router();

// GET /api/healthz — lightweight liveness probe (no auth required)
router.get("/healthz", (_req: Request, res: Response) => {
  res.json({ status: "ok", ts: Date.now(), version: process.env.npm_package_version ?? "1.0.0" });
});

// GET /api/health — enhanced readiness probe with all subsystem checks
router.get("/health", async (_req: Request, res: Response): Promise<void> => {
  const start = Date.now();

  // DB ping
  let dbOk = false;
  let dbLatencyMs = -1;
  try {
    const t0 = Date.now();
    await db.execute(sql`SELECT 1`);
    dbLatencyMs = Date.now() - t0;
    dbOk = true;
  } catch { /* db down */ }

  const mem = process.memoryUsage();
  const engineStats = (matchingEngine.getStats?.() ?? {}) as Record<string, number>;
  const wsStats = (wsGateway.getStats?.() ?? {}) as unknown as Record<string, number>;

  const healthy = dbOk;

  res.status(healthy ? 200 : 503).json({
    status: healthy ? "healthy" : "unhealthy",
    ts: new Date().toISOString(),
    uptimeSec: Math.floor(process.uptime()),
    responseMs: Date.now() - start,
    subsystems: {
      database: { status: dbOk ? "ok" : "down", latencyMs: dbLatencyMs },
      engine: {
        status: "ok",
        ordersPerSec: engineStats.ordersPerSecond ?? 0,
        tradesPerSec: engineStats.tradesPerSecond ?? 0,
        avgLatencyUs: engineStats.avgMatchingLatencyUs ?? 0,
      },
      websocket: {
        status: "ok",
        connections: wsStats.wsConnections ?? 0,
        authenticated: wsStats.authenticatedSessions ?? 0,
      },
    },
    memory: {
      rssMb: (mem.rss / 1048576).toFixed(1),
      heapUsedMb: (mem.heapUsed / 1048576).toFixed(1),
      heapTotalMb: (mem.heapTotal / 1048576).toFixed(1),
    },
  });
});

export default router;
