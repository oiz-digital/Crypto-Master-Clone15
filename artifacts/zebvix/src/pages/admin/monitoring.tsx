import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState, useEffect } from "react";
import { Activity, Cpu, HardDrive, Server, Database, Zap, Shield, Wifi, RefreshCw } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";

function generateMetrics() {
  return {
    cpu: Math.random() * 40 + 20,
    ram: Math.random() * 30 + 40,
    disk: 62 + Math.random() * 2,
    redis: Math.random() * 10 + 5,
    db: Math.random() * 5 + 2,
    api: Math.random() * 30 + 60,
    ws: Math.floor(Math.random() * 200 + 400),
    engine: Math.random() * 20 + 10,
    risk: Math.random() * 10 + 5,
  };
}

function generateHistory(points = 30) {
  return Array.from({ length: points }, (_, i) => ({
    t: i,
    cpu: Math.random() * 40 + 20,
    ram: Math.random() * 30 + 40,
    api: Math.random() * 30 + 60,
  }));
}

function GaugeBar({ label, value, max = 100, color = "bg-primary", warn = 70, danger = 90 }: any) {
  const pct = Math.min((value / max) * 100, 100);
  const barColor = pct > danger ? "bg-red-400" : pct > warn ? "bg-amber-400" : color;
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className={`text-xs font-bold font-mono ${pct > danger ? "text-red-400" : pct > warn ? "text-amber-400" : "text-foreground"}`}>
          {typeof value === "number" ? `${value.toFixed(1)}%` : value}
        </span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function AdminMonitoring() {
  const [metrics, setMetrics] = useState(generateMetrics());
  const [history, setHistory] = useState(generateHistory());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      const m = generateMetrics();
      setMetrics(m);
      setHistory(prev => [...prev.slice(1), { t: prev[prev.length - 1].t + 1, cpu: m.cpu, ram: m.ram, api: m.api }]);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
    setMetrics(generateMetrics());
  };

  const services = [
    { name: "API Server", status: "healthy", latency: "84ms", uptime: "99.98%", icon: Server, color: "text-emerald-400" },
    { name: "WebSocket", status: "healthy", latency: `${metrics.ws} conns`, uptime: "99.97%", icon: Wifi, color: "text-emerald-400" },
    { name: "Matching Engine", status: "healthy", latency: `${metrics.engine.toFixed(1)}ms`, uptime: "100%", icon: Zap, color: "text-emerald-400" },
    { name: "Risk Engine", status: "healthy", latency: `${metrics.risk.toFixed(1)}ms`, uptime: "100%", icon: Shield, color: "text-emerald-400" },
    { name: "Database", status: "healthy", latency: `${metrics.db.toFixed(1)}ms`, uptime: "99.99%", icon: Database, color: "text-emerald-400" },
    { name: "Redis Cache", status: "healthy", latency: `${metrics.redis.toFixed(1)}ms`, uptime: "99.99%", icon: Activity, color: "text-emerald-400" },
  ];

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">System Monitoring</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Real-time infrastructure metrics</p>
          </div>
          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border/50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Service Status */}
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {services.map(s => (
            <Card key={s.name} className="glass-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className={`h-7 w-7 rounded-md flex items-center justify-center bg-emerald-500/10`}>
                    <s.icon className="h-3.5 w-3.5 text-emerald-400" />
                  </div>
                  <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <div className="text-xs font-bold">{s.name}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{s.latency}</div>
                <div className="text-[10px] text-emerald-400 mt-0.5">{s.uptime} uptime</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Resource Gauges */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Cpu className="h-4 w-4" />
                Resource Usage
                <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full border border-emerald-500/20 ml-auto">LIVE</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <GaugeBar label="CPU Usage" value={metrics.cpu} warn={70} danger={85} color="bg-primary" />
              <GaugeBar label="RAM Usage" value={metrics.ram} warn={75} danger={90} color="bg-violet-400" />
              <GaugeBar label="Disk Usage" value={metrics.disk} warn={80} danger={95} color="bg-blue-400" />
              <GaugeBar label="API Load" value={metrics.api} warn={75} danger={90} color="bg-orange-400" />
              <div className="pt-2 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-muted-foreground mb-1">Process Uptime</div>
                  <div className="font-bold font-mono">14d 6h 42m</div>
                </div>
                <div>
                  <div className="text-muted-foreground mb-1">Node.js Version</div>
                  <div className="font-bold font-mono">v24.2.0</div>
                </div>
                <div>
                  <div className="text-muted-foreground mb-1">Workers</div>
                  <div className="font-bold font-mono">4 / 4 active</div>
                </div>
                <div>
                  <div className="text-muted-foreground mb-1">Event Loop Lag</div>
                  <div className="font-bold font-mono text-emerald-400">1.2ms</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Activity className="h-4 w-4" />
                CPU / RAM History
                <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full border border-emerald-500/20 ml-auto">LIVE</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-5">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={history}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.3} vertical={false} />
                    <XAxis hide />
                    <YAxis
                      tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }}
                      axisLine={false}
                      tickLine={false}
                      width={30}
                      domain={[0, 100]}
                      tickFormatter={v => `${v}%`}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 11 }}
                      formatter={(v: any) => [`${v.toFixed(1)}%`]}
                    />
                    <Line type="monotone" dataKey="cpu" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="CPU" />
                    <Line type="monotone" dataKey="ram" stroke="#8b5cf6" strokeWidth={2} dot={false} name="RAM" />
                    <Line type="monotone" dataKey="api" stroke="#f97316" strokeWidth={2} dot={false} name="API Load" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 mt-2 text-[10px] text-muted-foreground">
                <div className="flex items-center gap-1.5"><span className="h-2 w-3 rounded bg-primary inline-block" />CPU</div>
                <div className="flex items-center gap-1.5"><span className="h-2 w-3 rounded bg-violet-400 inline-block" />RAM</div>
                <div className="flex items-center gap-1.5"><span className="h-2 w-3 rounded bg-orange-400 inline-block" />API</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Matching Engine + DB Stats */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Matching Engine</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              {[
                { label: "Status", value: "RUNNING", color: "text-emerald-400" },
                { label: "Active Markets", value: "15" },
                { label: "Orders Queued", value: "284" },
                { label: "TPS (current)", value: `${(Math.random() * 180 + 20).toFixed(1)}` },
                { label: "OPS (current)", value: `${(Math.random() * 250 + 30).toFixed(1)}` },
                { label: "Order Book Depth (avg)", value: "1,284 levels" },
                { label: "Last Trade", value: "< 1ms ago" },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between py-1 border-b border-border/30 last:border-0">
                  <span className="text-xs text-muted-foreground">{s.label}</span>
                  <span className={`text-xs font-semibold font-mono ${s.color || ""}`}>{s.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Database</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              {[
                { label: "Status", value: "CONNECTED", color: "text-emerald-400" },
                { label: "Active Connections", value: "24 / 100" },
                { label: "Queries/sec", value: "842" },
                { label: "Avg Query Time", value: "4.2ms" },
                { label: "Slow Queries (>100ms)", value: "0" },
                { label: "Replication Lag", value: "0ms" },
                { label: "DB Size", value: "12.4 GB" },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between py-1 border-b border-border/30 last:border-0">
                  <span className="text-xs text-muted-foreground">{s.label}</span>
                  <span className={`text-xs font-semibold font-mono ${s.color || ""}`}>{s.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">WebSocket Gateway</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              {[
                { label: "Status", value: "ACTIVE", color: "text-emerald-400" },
                { label: "Connected Clients", value: `${metrics.ws}` },
                { label: "Messages/sec", value: `${(metrics.ws * 3.2).toFixed(0)}` },
                { label: "Subscriptions Active", value: `${Math.floor(metrics.ws * 4.8)}` },
                { label: "Avg Latency", value: "12ms" },
                { label: "Reconnects (24h)", value: "142" },
                { label: "Errors (24h)", value: "0" },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between py-1 border-b border-border/30 last:border-0">
                  <span className="text-xs text-muted-foreground">{s.label}</span>
                  <span className={`text-xs font-semibold font-mono ${s.color || ""}`}>{s.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Treasury + Wallet Monitor */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold">Treasury & Wallet Monitor</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                <tr>
                  <th className="px-5 py-3 text-left font-semibold">Fund</th>
                  <th className="px-5 py-3 text-right font-semibold">Balance</th>
                  <th className="px-5 py-3 text-right font-semibold">Change (24h)</th>
                  <th className="px-5 py-3 text-right font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Last Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {[
                  { fund: "Hot Wallet (Total)", balance: "$842,104", change: "+$12,400", status: "normal" },
                  { fund: "Cold Wallet (Total)", balance: "$7,578,936", change: "-$84,200", status: "normal" },
                  { fund: "Treasury Fund", balance: "$4,210,000", change: "+$41,500", status: "normal" },
                  { fund: "Insurance Fund", balance: "$820,000", change: "+$2,100", status: "normal" },
                  { fund: "Fee Revenue (24h)", balance: "$28,430", change: "+18.2%", status: "normal" },
                ].map(r => (
                  <tr key={r.fund} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3 text-xs font-semibold">{r.fund}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs font-bold">{r.balance}</td>
                    <td className={`px-5 py-3 text-right font-mono text-xs ${r.change.startsWith("+") ? "text-emerald-400" : "text-red-400"}`}>{r.change}</td>
                    <td className="px-5 py-3 text-right">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400">NORMAL</span>
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-muted-foreground">just now</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
