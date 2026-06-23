import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { Code2, Webhook, Database, Server, Cpu, RefreshCw, ExternalLink, Copy, Check, Terminal, Activity } from "lucide-react";

const WEBHOOK_LOGS = [
  { id: "WH001", event: "order.filled", url: "https://app.partner.com/hooks/zebvix", status: 200, latency: 124, time: "2024-06-20 15:32:11" },
  { id: "WH002", event: "deposit.confirmed", url: "https://app.partner.com/hooks/zebvix", status: 200, latency: 89, time: "2024-06-20 15:31:45" },
  { id: "WH003", event: "kyc.approved", url: "https://crm.partner2.io/webhook", status: 500, latency: 3204, time: "2024-06-20 15:29:12" },
  { id: "WH004", event: "withdrawal.processed", url: "https://app.partner.com/hooks/zebvix", status: 200, latency: 112, time: "2024-06-20 15:28:00" },
  { id: "WH005", event: "user.registered", url: "https://crm.partner2.io/webhook", status: 200, latency: 445, time: "2024-06-20 15:22:34" },
];

const BACKGROUND_JOBS = [
  { name: "GTD Order Expiry Scheduler", schedule: "Every 1 min", lastRun: "1 min ago", status: "running", nextRun: "59s" },
  { name: "Settlement Processor", schedule: "Daily 00:00 UTC", lastRun: "8h ago", status: "idle", nextRun: "16h" },
  { name: "VIP Tier Recalculation", schedule: "Daily 02:00 UTC", lastRun: "6h ago", status: "idle", nextRun: "18h" },
  { name: "Referral Commission Payout", schedule: "Daily 06:00 UTC", lastRun: "2h ago", status: "idle", nextRun: "22h" },
  { name: "Risk Profile Update", schedule: "Every 15 min", lastRun: "8 min ago", status: "idle", nextRun: "7 min" },
  { name: "Market Stats Aggregator", schedule: "Every 5 min", lastRun: "2 min ago", status: "running", nextRun: "3 min" },
  { name: "Email Queue Processor", schedule: "Continuous", lastRun: "now", status: "running", nextRun: "—" },
  { name: "Backup Scheduler", schedule: "Daily 03:00 UTC", lastRun: "5h ago", status: "idle", nextRun: "19h" },
];

const API_STATS = {
  requestsPerMin: 1247,
  avgLatency: 84,
  p99Latency: 342,
  errorRate: "0.12%",
  uptime: "99.98%",
};

export default function AdminDeveloper() {
  const [activeTab, setActiveTab] = useState<"swagger" | "webhooks" | "jobs" | "redis" | "db">("swagger");
  const [copied, setCopied] = useState("");

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 2000);
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-xl font-black tracking-tight">Developer Tools</h1>
          <p className="text-sm text-muted-foreground mt-0.5">API documentation, webhooks, jobs, and monitoring</p>
        </div>

        <div className="grid gap-3 grid-cols-2 sm:grid-cols-5">
          {[
            { label: "Req/min", value: API_STATS.requestsPerMin.toLocaleString() },
            { label: "Avg Latency", value: `${API_STATS.avgLatency}ms` },
            { label: "P99 Latency", value: `${API_STATS.p99Latency}ms` },
            { label: "Error Rate", value: API_STATS.errorRate },
            { label: "Uptime", value: API_STATS.uptime },
          ].map(s => (
            <Card key={s.label} className="glass-card">
              <CardContent className="p-4">
                <div className="text-xl font-black">{s.value}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{s.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap">
          {([
            ["swagger", "Swagger / OpenAPI", Code2],
            ["webhooks", "Webhook Logs", Webhook],
            ["jobs", "Background Jobs", Cpu],
            ["redis", "Redis Monitor", Server],
            ["db", "Database", Database],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors border ${
                activeTab === id ? "border-primary/40 bg-primary/10 text-primary" : "border-border/50 bg-muted/30 text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {activeTab === "swagger" && (
          <div className="space-y-4">
            <Card className="glass-card">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h2 className="text-lg font-black">Zebvix Exchange API</h2>
                    <p className="text-sm text-muted-foreground mt-1">v1.0.0 — REST + WebSocket</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">LIVE</span>
                      <code className="text-xs text-muted-foreground font-mono">https://api.zebvix.com/api/v1</code>
                      <button onClick={() => copyText("https://api.zebvix.com/api/v1", "base")} className="text-muted-foreground hover:text-foreground transition-colors">
                        {copied === "base" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                  <a
                    href="/api/swagger"
                    target="_blank"
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open Swagger UI
                  </a>
                </div>

                <div className="space-y-2">
                  {[
                    { method: "GET", path: "/healthz", desc: "Health check", tag: "health" },
                    { method: "POST", path: "/auth/login", desc: "Authenticate user", tag: "auth" },
                    { method: "POST", path: "/auth/register", desc: "Register new user", tag: "auth" },
                    { method: "GET", path: "/market/tickers", desc: "Get all market tickers", tag: "market" },
                    { method: "GET", path: "/orderbook/:symbol", desc: "Get order book for symbol", tag: "orderbook" },
                    { method: "POST", path: "/order", desc: "Place new order", tag: "order" },
                    { method: "GET", path: "/wallet/balances", desc: "Get wallet balances", tag: "wallet" },
                    { method: "GET", path: "/admin/dashboard", desc: "Admin dashboard stats", tag: "admin" },
                  ].map(ep => (
                    <div key={ep.path} className="flex items-center gap-3 p-3 rounded-lg bg-muted/20 border border-border/50 hover:bg-muted/30 transition-colors">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded font-mono min-w-[44px] text-center ${
                        ep.method === "GET" ? "bg-emerald-500/10 text-emerald-400" :
                        ep.method === "POST" ? "bg-blue-500/10 text-blue-400" :
                        "bg-amber-500/10 text-amber-400"
                      }`}>{ep.method}</span>
                      <code className="text-xs font-mono flex-1">/api/v1{ep.path}</code>
                      <span className="text-xs text-muted-foreground flex-1">{ep.desc}</span>
                      <span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded">{ep.tag}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "webhooks" && (
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Webhook Event Logs</CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">ID</th>
                    <th className="px-5 py-3 text-left font-semibold">Event</th>
                    <th className="px-5 py-3 text-left font-semibold">Endpoint</th>
                    <th className="px-5 py-3 text-right font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Latency</th>
                    <th className="px-5 py-3 text-right font-semibold">Time</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {WEBHOOK_LOGS.map(w => (
                    <tr key={w.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{w.id}</td>
                      <td className="px-5 py-3">
                        <code className="text-xs font-mono bg-muted px-2 py-0.5 rounded">{w.event}</code>
                      </td>
                      <td className="px-5 py-3 text-xs text-muted-foreground truncate max-w-[180px]">{w.url}</td>
                      <td className="px-5 py-3 text-right">
                        <span className={`text-xs font-bold font-mono ${w.status === 200 ? "text-emerald-400" : "text-red-400"}`}>{w.status}</span>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-muted-foreground">{w.latency}ms</td>
                      <td className="px-5 py-3 text-right text-xs text-muted-foreground">{w.time.split(" ")[1]}</td>
                      <td className="px-5 py-3 text-right">
                        {w.status !== 200 && (
                          <button className="text-xs text-primary hover:text-primary/80 font-semibold flex items-center gap-1 ml-auto">
                            <RefreshCw className="h-3 w-3" /> Retry
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {activeTab === "jobs" && (
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Background Jobs & Schedulers</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-2">
              {BACKGROUND_JOBS.map(job => (
                <div key={job.name} className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`h-2 w-2 rounded-full ${job.status === "running" ? "bg-emerald-400 animate-pulse" : "bg-muted-foreground/30"}`} />
                    <div>
                      <div className="text-sm font-semibold">{job.name}</div>
                      <div className="text-[10px] text-muted-foreground">{job.schedule} • Last: {job.lastRun} • Next: {job.nextRun}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${job.status === "running" ? "bg-emerald-500/10 text-emerald-400" : "bg-muted text-muted-foreground"}`}>
                      {job.status.toUpperCase()}
                    </span>
                    <button className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors" title="Run now">
                      <Activity className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {activeTab === "redis" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Redis Status</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-3">
                {[
                  { key: "Status", value: "CONNECTED", color: "text-emerald-400" },
                  { key: "Version", value: "7.2.4" },
                  { key: "Used Memory", value: "284 MB / 512 MB" },
                  { key: "Keys", value: "48,210" },
                  { key: "Commands/sec", value: "2,841" },
                  { key: "Connected Clients", value: "48" },
                  { key: "Hit Rate", value: "94.2%" },
                  { key: "Evicted Keys", value: "0" },
                ].map(s => (
                  <div key={s.key} className="flex items-center justify-between py-1.5 border-b border-border/30 last:border-0">
                    <span className="text-xs text-muted-foreground">{s.key}</span>
                    <span className={`text-xs font-semibold font-mono ${s.color || ""}`}>{s.value}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Cache Keys Overview</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-2">
                {[
                  { pattern: "session:*", count: "8,421", ttl: "24h" },
                  { pattern: "ticker:*", count: "48", ttl: "1s" },
                  { pattern: "orderbook:*", count: "48", ttl: "100ms" },
                  { pattern: "settings:exchange", count: "1", ttl: "5min" },
                  { pattern: "user:profile:*", count: "12,840", ttl: "1h" },
                  { pattern: "market:stats:*", count: "48", ttl: "5min" },
                  { pattern: "rate:limit:*", count: "24,100", ttl: "1min" },
                ].map(k => (
                  <div key={k.pattern} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/20 border border-border/50">
                    <code className="text-xs font-mono">{k.pattern}</code>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{k.count} keys</span>
                      <span className="text-primary">{k.ttl}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "db" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Database Stats</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-3">
                {[
                  { key: "Status", value: "CONNECTED", color: "text-emerald-400" },
                  { key: "Type", value: "PostgreSQL 16.2" },
                  { key: "DB Size", value: "12.4 GB" },
                  { key: "Connections", value: "24 / 100" },
                  { key: "Queries/sec", value: "842" },
                  { key: "Avg Query Time", value: "4.2ms" },
                  { key: "Slow Queries", value: "0" },
                  { key: "Deadlocks", value: "0" },
                ].map(s => (
                  <div key={s.key} className="flex items-center justify-between py-1.5 border-b border-border/30 last:border-0">
                    <span className="text-xs text-muted-foreground">{s.key}</span>
                    <span className={`text-xs font-semibold font-mono ${s.color || ""}`}>{s.value}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Table Row Counts</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-2">
                {[
                  { table: "users", rows: "89,241" },
                  { table: "orders", rows: "12,840,421" },
                  { table: "trades", rows: "8,421,200" },
                  { table: "wallets", rows: "542,100" },
                  { table: "wallet_transactions", rows: "4,821,040" },
                  { table: "kyc_submissions", rows: "84,200" },
                  { table: "audit_logs", rows: "2,840,122" },
                  { table: "settings", rows: "1" },
                ].map(t => (
                  <div key={t.table} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/20 border border-border/50">
                    <code className="text-xs font-mono">{t.table}</code>
                    <span className="text-xs font-semibold font-mono">{t.rows}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
