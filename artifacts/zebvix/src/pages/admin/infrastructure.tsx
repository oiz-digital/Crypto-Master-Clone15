import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import {
  Server, Database, Cpu, HardDrive, Wifi, Activity, RefreshCw,
  CheckCircle2, AlertTriangle, XCircle, Cloud, Layers, Zap,
  PlayCircle, PauseCircle, Clock, BarChart3
} from "lucide-react";
import { useState, useEffect } from "react";

const API = "/api/v1/admin/infrastructure";

function useSnapshot() {
  return useQuery({
    queryKey: [API + "/snapshot"],
    queryFn: async () => { const r = await fetch(API + "/snapshot"); if (!r.ok) throw new Error("F"); return r.json(); },
    refetchInterval: 10000,
  });
}

function useMetricsHistory(hours: number) {
  return useQuery({
    queryKey: [API + "/metrics", hours],
    queryFn: async () => { const r = await fetch(`${API}/metrics?hours=${hours}`); if (!r.ok) throw new Error("F"); return r.json(); },
    refetchInterval: 30000,
  });
}

function useServers() {
  return useQuery({
    queryKey: [API + "/servers"],
    queryFn: async () => { const r = await fetch(API + "/servers"); if (!r.ok) throw new Error("F"); return r.json(); },
    refetchInterval: 60000,
  });
}

function useScheduler() {
  return useQuery({
    queryKey: [API + "/scheduler"],
    queryFn: async () => { const r = await fetch(API + "/scheduler"); if (!r.ok) throw new Error("F"); return r.json(); },
    refetchInterval: 15000,
  });
}

function useQueues() {
  return useQuery({
    queryKey: [API + "/queues"],
    queryFn: async () => { const r = await fetch(API + "/queues"); if (!r.ok) throw new Error("F"); return r.json(); },
    refetchInterval: 5000,
  });
}

function StatusDot({ status }: { status: string }) {
  if (status === "healthy" || status === "active" || status === "running") return <div className="h-2 w-2 rounded-full bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.8)] animate-pulse" />;
  if (status === "degraded") return <div className="h-2 w-2 rounded-full bg-yellow-400" />;
  return <div className="h-2 w-2 rounded-full bg-red-400" />;
}

function ServiceCard({ name, status, latencyMs, icon: Icon, detail }: any) {
  const colors: Record<string, string> = { healthy: "text-green-400", degraded: "text-yellow-400", unhealthy: "text-red-400", not_configured: "text-muted-foreground", idle: "text-green-400" };
  return (
    <Card className="glass-card">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Icon className="h-4 w-4 text-primary" />
            </div>
            <p className="font-semibold text-sm">{name}</p>
          </div>
          <StatusDot status={status} />
        </div>
        <Badge className={`text-[9px] border-0 capitalize ${status === "healthy" || status === "active" ? "bg-green-500/10 text-green-400" : status === "degraded" ? "bg-yellow-500/10 text-yellow-400" : "bg-muted text-muted-foreground"}`}>
          {status.replace("_", " ")}
        </Badge>
        {latencyMs !== undefined && <p className="text-[10px] text-muted-foreground mt-1">{latencyMs}ms</p>}
        {detail && <p className="text-[10px] text-muted-foreground mt-0.5">{detail}</p>}
      </CardContent>
    </Card>
  );
}

function formatMs(ms: number) { return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`; }
function formatUptime(sec: number) {
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m ${sec % 60}s`;
}

export default function InfrastructurePage() {
  const qc = useQueryClient();
  const { data: snap, isLoading: loadSnap, refetch } = useSnapshot();
  const { data: metrics = [] } = useMetricsHistory(6);
  const { data: servers = [] } = useServers();
  const { data: schedulerJobs = [] } = useScheduler();
  const { data: queues = {} } = useQueues();

  const runHealthChecks = useMutation({
    mutationFn: async () => { const r = await fetch(API + "/health-checks/run", { method: "POST" }); if (!r.ok) throw new Error("F"); return r.json(); },
    onSuccess: () => qc.invalidateQueries({ queryKey: [API + "/snapshot"] }),
  });

  const toggleJob = useMutation({
    mutationFn: async ({ name, action }: { name: string; action: "pause" | "resume" }) => {
      const r = await fetch(`${API}/scheduler/${name}/${action}`, { method: "POST" });
      if (!r.ok) throw new Error("F");
      return r.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [API + "/scheduler"] }),
  });

  const metricsChart = metrics.slice().reverse().slice(-60);
  const services = snap?.services ?? {};
  const queuesArr = Object.values(queues as Record<string, any>);

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Infrastructure</h1>
            <p className="text-sm text-muted-foreground">
              {snap?.nodeId ?? "primary"} · {snap?.environment ?? "production"} ·
              uptime {snap ? formatUptime(snap.system.uptimeSec) : "—"}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => runHealthChecks.mutate()} disabled={runHealthChecks.isPending} className="gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />{runHealthChecks.isPending ? "Checking..." : "Run Health Checks"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /></Button>
          </div>
        </div>

        {/* System KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "RAM Used", value: snap?.system.ramUsedMb ? `${snap.system.ramUsedMb} MB` : "—", icon: Cpu },
            { label: "Heap", value: snap?.system.heapUsedMb ? `${snap.system.heapUsedMb}/${snap.system.heapTotalMb} MB` : "—", icon: HardDrive },
            { label: "WS Connections", value: snap?.services.websocket.connections ?? "—", icon: Wifi },
            { label: "Orders/sec", value: snap?.services.matchingEngine.ordersPerSec ?? "—", icon: Zap },
          ].map(s => (
            <Card key={s.label} className="glass-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{s.label}</p>
                  <s.icon className="h-3.5 w-3.5 text-primary" />
                </div>
                {loadSnap ? <Skeleton className="h-6 w-20" /> : <div className="text-lg font-black">{s.value}</div>}
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="services">
          <TabsList className="bg-muted/30">
            <TabsTrigger value="services" className="text-xs gap-1.5"><Server className="h-3.5 w-3.5" />Services</TabsTrigger>
            <TabsTrigger value="metrics" className="text-xs gap-1.5"><BarChart3 className="h-3.5 w-3.5" />Metrics</TabsTrigger>
            <TabsTrigger value="scheduler" className="text-xs gap-1.5"><Clock className="h-3.5 w-3.5" />Scheduler</TabsTrigger>
            <TabsTrigger value="queues" className="text-xs gap-1.5"><Layers className="h-3.5 w-3.5" />Queues</TabsTrigger>
            <TabsTrigger value="servers" className="text-xs gap-1.5"><Cloud className="h-3.5 w-3.5" />Nodes</TabsTrigger>
          </TabsList>

          <TabsContent value="services" className="mt-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {loadSnap ? Array.from({ length: 5 }).map((_, i) => (
                <Card key={i} className="glass-card"><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
              )) : [
                { name: "API Server", status: services.api?.status ?? "unknown", latencyMs: 0, icon: Server },
                { name: "Database", status: services.database?.status ?? "unknown", latencyMs: services.database?.latencyMs, icon: Database },
                { name: "Redis", status: services.redis?.status ?? "not_configured", icon: Activity },
                { name: "Matching Engine", status: services.matchingEngine?.status ?? "unknown", detail: `${services.matchingEngine?.ordersPerSec ?? 0} ord/s`, icon: Zap },
                { name: "WebSocket", status: services.websocket?.status ?? "unknown", detail: `${services.websocket?.connections ?? 0} conn`, icon: Wifi },
              ].map(s => <ServiceCard key={s.name} {...s} />)}
            </div>
          </TabsContent>

          <TabsContent value="metrics" className="mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card className="glass-card">
                <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Heap Memory (MB)</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={180}>
                    <AreaChart data={metricsChart}>
                      <defs>
                        <linearGradient id="heapGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="recordedAt" tickFormatter={v => new Date(v).toLocaleTimeString()} tick={{ fontSize: 9 }} stroke="rgba(255,255,255,0.2)" />
                      <YAxis tick={{ fontSize: 9 }} stroke="rgba(255,255,255,0.2)" />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 11 }} labelFormatter={v => new Date(v).toLocaleTimeString()} />
                      <Area type="monotone" dataKey="heapUsedMb" stroke="#6366f1" fill="url(#heapGrad)" strokeWidth={2} name="Heap MB" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Orders & Trades / sec</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={180}>
                    <AreaChart data={metricsChart}>
                      <defs>
                        <linearGradient id="ordGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="recordedAt" tickFormatter={v => new Date(v).toLocaleTimeString()} tick={{ fontSize: 9 }} stroke="rgba(255,255,255,0.2)" />
                      <YAxis tick={{ fontSize: 9 }} stroke="rgba(255,255,255,0.2)" />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 11 }} />
                      <Area type="monotone" dataKey="ordersPerSec" stroke="#22d3ee" fill="url(#ordGrad)" strokeWidth={2} name="Orders/s" />
                      <Area type="monotone" dataKey="tradesPerSec" stroke="#10b981" fill="none" strokeWidth={1.5} name="Trades/s" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {metricsChart.length === 0 && (
              <div className="text-center py-8 text-sm text-muted-foreground">No metrics recorded yet — starts accumulating every 30s.</div>
            )}
          </TabsContent>

          <TabsContent value="scheduler" className="mt-4">
            <Card className="glass-card">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-border/50">
                      {["Job Name", "Interval", "Status", "Last Run", "Next Run", "Controls"].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {(schedulerJobs as any[]).map((job: any) => (
                        <tr key={job.name} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">{job.name}</td>
                          <td className="px-4 py-3 text-xs">{formatMs(job.intervalMs)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <StatusDot status={job.status} />
                              <span className="text-xs capitalize">{job.status}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{job.lastRunAt ? new Date(job.lastRunAt).toLocaleTimeString() : "—"}</td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{job.nextRunAt ? new Date(job.nextRunAt).toLocaleTimeString() : "—"}</td>
                          <td className="px-4 py-3">
                            {job.status === "running" ? (
                              <Button size="sm" variant="ghost" className="h-7 px-2 gap-1 text-yellow-400 hover:text-yellow-400"
                                onClick={() => toggleJob.mutate({ name: job.name, action: "pause" })}>
                                <PauseCircle className="h-3.5 w-3.5" /> Pause
                              </Button>
                            ) : (
                              <Button size="sm" variant="ghost" className="h-7 px-2 gap-1 text-green-400 hover:text-green-400"
                                onClick={() => toggleJob.mutate({ name: job.name, action: "resume" })}>
                                <PlayCircle className="h-3.5 w-3.5" /> Resume
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {schedulerJobs.length === 0 && (
                    <div className="text-center py-8 text-sm text-muted-foreground">No scheduler jobs loaded.</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="queues" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {queuesArr.length === 0 ? (
                <div className="col-span-3 text-center py-8 text-sm text-muted-foreground">No queue data yet.</div>
              ) : queuesArr.map((q: any) => (
                <Card key={q.name} className="glass-card">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <p className="font-semibold text-sm capitalize">{q.name}</p>
                      <div className="flex items-center gap-1.5">
                        <StatusDot status={q.status} />
                        <span className="text-[10px] capitalize">{q.status}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: "Running", value: q.running, color: "text-blue-400" },
                        { label: "Pending", value: q.pending, color: "text-yellow-400" },
                        { label: "Processed", value: q.processed, color: "text-green-400" },
                      ].map(s => (
                        <div key={s.label} className="text-center">
                          <div className={`text-lg font-black ${s.color}`}>{s.value}</div>
                          <div className="text-[9px] text-muted-foreground">{s.label}</div>
                        </div>
                      ))}
                    </div>
                    {q.failed > 0 && (
                      <div className="mt-2 text-center text-xs text-destructive">{q.failed} failed</div>
                    )}
                    {q.lastJobAt && (
                      <p className="text-[10px] text-muted-foreground text-center mt-1">Last: {new Date(q.lastJobAt).toLocaleTimeString()}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="servers" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {servers.length === 0 ? (
                <div className="col-span-2 text-center py-8 text-sm text-muted-foreground">
                  No server nodes registered yet — heartbeat updates every 60s.
                </div>
              ) : (servers as any[]).map((s: any) => (
                <Card key={s.nodeId} className="glass-card">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-mono text-sm font-bold">{s.nodeId}</p>
                        <p className="text-[10px] text-muted-foreground">{s.hostname ?? "—"} · {s.region ?? "default"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {s.isLeader && <Badge className="text-[9px] bg-yellow-500/10 text-yellow-400 border-0">Leader</Badge>}
                        <StatusDot status={s.status} />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div><p className="text-muted-foreground text-[10px]">Role</p><p className="font-semibold capitalize">{s.role}</p></div>
                      <div><p className="text-muted-foreground text-[10px]">Version</p><p className="font-mono">{s.version ?? "—"}</p></div>
                      <div><p className="text-muted-foreground text-[10px]">Uptime</p><p className="font-mono">{s.uptimeSec ? formatUptime(s.uptimeSec) : "—"}</p></div>
                    </div>
                    <div className="mt-2 text-[10px] text-muted-foreground">
                      Last heartbeat: {s.lastHeartbeatAt ? new Date(s.lastHeartbeatAt).toLocaleTimeString() : "—"}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
