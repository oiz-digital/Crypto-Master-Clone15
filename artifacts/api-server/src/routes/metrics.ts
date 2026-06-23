/**
 * Public Metrics Endpoint — Prometheus-compatible text format
 * Accessible at /api/v1/metrics
 * Scrape config: prometheus.io/scrape: "true", path: /api/v1/metrics
 */
import { Router, Response } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { matchingEngine } from "../engine/matching-engine";
import { wsGateway } from "../ws/ws-gateway";

const router = Router();

function gauge(name: string, value: number, labels: Record<string, string> = {}, help?: string): string {
  const labelStr = Object.keys(labels).length
    ? `{${Object.entries(labels).map(([k, v]) => `${k}="${v}"`).join(",")}}`
    : "";
  const lines: string[] = [];
  if (help) lines.push(`# HELP ${name} ${help}`);
  lines.push(`# TYPE ${name} gauge`);
  lines.push(`${name}${labelStr} ${value}`);
  return lines.join("\n");
}

function counter(name: string, value: number, labels: Record<string, string> = {}, help?: string): string {
  const labelStr = Object.keys(labels).length
    ? `{${Object.entries(labels).map(([k, v]) => `${k}="${v}"`).join(",")}}`
    : "";
  const lines: string[] = [];
  if (help) lines.push(`# HELP ${name} ${help}`);
  lines.push(`# TYPE ${name} counter`);
  lines.push(`${name}${labelStr} ${value}`);
  return lines.join("\n");
}

let _prevCpu = process.cpuUsage();
let _prevCpuTime = Date.now();
function getCpuPercent(): number {
  const now = Date.now();
  const usage = process.cpuUsage(_prevCpu);
  const elapsed = (now - _prevCpuTime) * 1000;
  const pct = elapsed > 0 ? (usage.user / elapsed) * 100 : 0;
  _prevCpu = process.cpuUsage();
  _prevCpuTime = now;
  return Math.min(100, Math.round(pct * 10) / 10);
}

// Simple request counter
let _totalRequests = 0;
let _totalErrors = 0;
export function incRequest() { _totalRequests++; }
export function incError() { _totalErrors++; }

router.get("/", async (_req: any, res: Response): Promise<void> => {
  try {
    const mem = process.memoryUsage();
    const cpu = getCpuPercent();
    const uptime = process.uptime();
    const engineStats = matchingEngine.getStats?.() ?? {};
    const wsStats = (wsGateway as any).getStats?.() ?? { totalConnections: 0 };

    // DB latency
    const dbT0 = Date.now();
    let dbUp = 0;
    try { await db.execute(sql`SELECT 1`); dbUp = 1; } catch {}
    const dbLatency = Date.now() - dbT0;

    const lines = [
      gauge("process_cpu_percent",        cpu,                       {}, "CPU usage percentage"),
      gauge("process_memory_rss_bytes",   mem.rss,                   {}, "Resident set size bytes"),
      gauge("process_heap_used_bytes",    mem.heapUsed,              {}, "V8 heap used bytes"),
      gauge("process_heap_total_bytes",   mem.heapTotal,             {}, "V8 heap total bytes"),
      gauge("process_uptime_seconds",     uptime,                    {}, "Process uptime in seconds"),
      gauge("zebvix_database_up",         dbUp,                      {}, "Database connectivity (1=up, 0=down)"),
      gauge("zebvix_database_latency_ms", dbLatency,                 {}, "Database ping latency ms"),
      gauge("zebvix_ws_connections",      wsStats.totalConnections ?? 0, {}, "Active WebSocket connections"),
      gauge("zebvix_engine_orders_per_sec", engineStats.ordersPerSecond ?? 0, {}, "Matching engine orders/sec"),
      gauge("zebvix_engine_trades_per_sec", engineStats.tradesPerSecond ?? 0, {}, "Matching engine trades/sec"),
      counter("zebvix_http_requests_total", _totalRequests,          {}, "Total HTTP requests"),
      counter("zebvix_http_errors_total",   _totalErrors,            {}, "Total HTTP errors (5xx)"),
    ];

    res.set("Content-Type", "text/plain; version=0.0.4; charset=utf-8");
    res.send(lines.join("\n\n") + "\n");
  } catch (e) {
    res.status(500).send("# error collecting metrics\n");
  }
});

export default router;
