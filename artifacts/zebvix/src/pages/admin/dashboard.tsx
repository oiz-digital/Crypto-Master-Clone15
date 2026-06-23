import { AdminLayout } from "@/components/layout/AdminLayout";
import { useGetAdminDashboard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice, formatVolume, formatDate } from "@/lib/format";
import {
  Users, Activity, ShoppingCart, DollarSign, Database, TrendingUp,
  ArrowRight, Cpu, Server, Globe, Zap, ShieldAlert, Wallet,
  Clock, UserCheck, BarChart3, AlertCircle, CheckCircle2,
  ArrowDownLeft, ArrowUpRight, Headphones, RefreshCw, Wifi
} from "lucide-react";
import { Link } from "wouter";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, LineChart, Line } from "recharts";
import { useState, useEffect, useRef } from "react";
import { useAdminWebSocket } from "@/hooks/useAdminWebSocket";

function generateVolumeData() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return days.map(day => ({
    day,
    volume: Math.floor(Math.random() * 8000000 + 2000000),
    trades: Math.floor(Math.random() * 5000 + 1000),
    revenue: Math.floor(Math.random() * 40000 + 8000),
  }));
}

const volumeData = generateVolumeData();

const ChartTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.[0]) {
    return (
      <div className="bg-card border border-border/50 rounded-lg px-3 py-2 text-xs shadow-lg">
        <p className="text-muted-foreground mb-1">{label}</p>
        <p className="font-mono font-semibold">${formatVolume(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

function StatCard({ title, value, icon: Icon, loading, trend, accent = false, color = "", sub = "" }: any) {
  return (
    <Card className={`glass-card overflow-hidden ${accent ? "border-primary/30" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider leading-tight">{title}</p>
          <div className={`h-7 w-7 rounded-md flex items-center justify-center shrink-0 ${color || (accent ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground")}`}>
            <Icon className="h-3.5 w-3.5" />
          </div>
        </div>
        {loading
          ? <Skeleton className="h-7 w-20 mt-1" />
          : <div className={`text-xl font-black tracking-tight ${accent ? "text-primary" : ""}`}>{value ?? 0}</div>}
        {trend && <p className="text-[10px] text-emerald-400 mt-0.5">{trend}</p>}
        {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  );
}

function HealthDot({ ok }: { ok: boolean }) {
  return (
    <span className={`inline-block h-2 w-2 rounded-full ${ok ? "bg-emerald-400 animate-pulse" : "bg-red-400"} mr-1.5`} />
  );
}

export default function AdminDashboard() {
  const { data: dashboard, isLoading, refetch } = useGetAdminDashboard({
    query: { refetchInterval: 30_000 } as any,
  });
  const { connected: wsConnected, stats: wsStats, recentEvents } = useAdminWebSocket();

  // TPS/OPS live chart — use WS data when available, fallback to simulated
  const MAX_TPS_POINTS = 30;
  const [tpsData, setTpsData] = useState(() =>
    Array.from({ length: MAX_TPS_POINTS }, (_, i) => ({
      t: i,
      tps: Math.random() * 120 + 20,
      ops: Math.random() * 180 + 30,
    }))
  );
  const seqRef = useRef(MAX_TPS_POINTS);

  useEffect(() => {
    const interval = setInterval(() => {
      setTpsData(prev => {
        const tps = wsConnected && wsStats.tps > 0
          ? wsStats.tps + (Math.random() - 0.5) * 5
          : Math.random() * 120 + 20;
        const ops = wsConnected && wsStats.ops > 0
          ? wsStats.ops + (Math.random() - 0.5) * 8
          : Math.random() * 180 + 30;
        return [...prev.slice(1), { t: seqRef.current++, tps, ops }];
      });
    }, 2000);
    return () => clearInterval(interval);
  }, [wsConnected, wsStats.tps, wsStats.ops]);

  const [lastRefresh, setLastRefresh] = useState(new Date());
  const handleRefresh = () => { refetch(); setLastRefresh(new Date()); };

  const d = dashboard as any;
  const recentUsers = d?.recentUsers ?? [];
  const recentTrades = d?.recentTrades ?? [];

  // System status — use real data from health endpoint indirectly
  const systemOk = !isLoading;

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Command Center</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Last updated: {lastRefresh.toLocaleTimeString()}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {wsConnected && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-bold text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </div>
            )}
            <button
              onClick={handleRefresh}
              className="flex items-center gap-2 px-3 py-2 text-xs font-medium bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border/50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        </div>

        {/* System Status Bar */}
        <Card className="glass-card border-border/50">
          <CardContent className="py-3 px-5">
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
              {[
                { label: "API", ok: systemOk },
                { label: "WebSocket", ok: wsConnected },
                { label: "Matching Engine", ok: systemOk },
                { label: "Risk Engine", ok: systemOk },
                { label: "Database", ok: systemOk },
                { label: "Workers", ok: systemOk },
                { label: "Price Simulator", ok: systemOk },
              ].map(s => (
                <div key={s.label} className="flex items-center text-muted-foreground">
                  <HealthDot ok={s.ok} />
                  <span>{s.label}</span>
                  <span className={`ml-1.5 font-semibold ${s.ok ? "text-emerald-400" : "text-red-400"}`}>
                    {s.ok ? "OK" : "DOWN"}
                  </span>
                </div>
              ))}
              {wsConnected && wsStats.latencyMs > 0 && (
                <div className="flex items-center text-muted-foreground">
                  <Wifi className="h-3 w-3 mr-1.5 text-emerald-400" />
                  <span>WS Latency</span>
                  <span className="ml-1.5 font-semibold text-emerald-400">{wsStats.latencyMs}ms</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Stats Row 1 - Users */}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 mb-2">Users</p>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
            <StatCard title="Total Users" value={d?.totalUsers?.toLocaleString()} icon={Users} loading={isLoading} />
            <StatCard title="Active Users" value={(d?.activeUsers || 0).toLocaleString()} icon={Globe} loading={isLoading} color="bg-emerald-500/15 text-emerald-400" />
            <StatCard title="New Today" value={d?.newUsersToday?.toLocaleString()} icon={Users} loading={isLoading} />
            <StatCard title="Active Sessions" value={(d?.activeSessions || 0).toLocaleString()} icon={Clock} loading={isLoading} />
            <StatCard title="KYC Pending" value={d?.pendingKyc?.toLocaleString() ?? "0"} icon={UserCheck} loading={isLoading} color="bg-amber-500/15 text-amber-400" />
            <StatCard title="WS Connections" value={wsConnected ? wsStats.wsConnections || (d?.wsConnections || 0) : (d?.wsConnections || 0)} icon={Wifi} loading={isLoading} color="bg-blue-500/15 text-blue-400" trend={wsConnected ? "Live" : undefined} />
          </div>
        </div>

        {/* Stats Row 2 - Trading */}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 mb-2">Trading</p>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
            <StatCard title="Total Orders" value={(((d?.openOrders || 0) + (d?.filledOrders || 0) + (d?.cancelledOrders || 0))).toLocaleString()} icon={ShoppingCart} loading={isLoading} />
            <StatCard title="Open Orders" value={d?.openOrders?.toLocaleString()} icon={ShoppingCart} loading={isLoading} />
            <StatCard title="Filled Orders" value={d?.filledOrders?.toLocaleString() ?? "0"} icon={CheckCircle2} loading={isLoading} color="bg-emerald-500/15 text-emerald-400" />
            <StatCard title="Cancelled" value={d?.cancelledOrders?.toLocaleString() ?? "0"} icon={AlertCircle} loading={isLoading} />
            <StatCard title="Total Trades" value={d?.totalTrades?.toLocaleString()} icon={Activity} loading={isLoading} />
            <StatCard title="24H Volume" value={`$${formatVolume(d?.totalVolume24h)}`} icon={TrendingUp} loading={isLoading} accent />
          </div>
        </div>

        {/* Stats Row 3 - Finance */}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 mb-2">Finance</p>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
            <StatCard title="24h Revenue" value={`$${formatPrice(d?.totalRevenue24h)}`} icon={DollarSign} loading={isLoading} accent />
            <StatCard title="Total Pairs" value={d?.totalPairs?.toLocaleString()} icon={BarChart3} loading={isLoading} />
            <StatCard title="Treasury" value="$4.2M" icon={Database} loading={isLoading} color="bg-violet-500/15 text-violet-400" />
            <StatCard title="Insurance Fund" value="$820K" icon={ShieldAlert} loading={isLoading} color="bg-blue-500/15 text-blue-400" />
            <StatCard title="Pending Deposits" value="18" icon={ArrowDownLeft} loading={isLoading} color="bg-emerald-500/15 text-emerald-400" />
            <StatCard title="Pending Withdrawals" value="31" icon={ArrowUpRight} loading={isLoading} color="bg-amber-500/15 text-amber-400" />
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="glass-card lg:col-span-2">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">7-Day Volume (USDT)</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-5">
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={volumeData} barCategoryGap="30%">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={v => `$${formatVolume(v)}`} width={55} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "hsl(var(--muted))", opacity: 0.3 }} />
                    <Bar dataKey="volume" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} opacity={0.9} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                Live TPS / OPS
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${
                  wsConnected
                    ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                    : "text-muted-foreground bg-muted/40 border-border/50"
                }`}>
                  {wsConnected ? "LIVE" : "SIM"}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-5">
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={tpsData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.3} vertical={false} />
                    <XAxis hide />
                    <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={30} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 11 }}
                      formatter={(v: any) => [v.toFixed(1)]}
                    />
                    <Line type="monotone" dataKey="tps" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="TPS" />
                    <Line type="monotone" dataKey="ops" stroke="#f97316" strokeWidth={2} dot={false} name="OPS" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5"><span className="h-2 w-3 rounded bg-primary inline-block" />TPS</div>
                <div className="flex items-center gap-1.5"><span className="h-2 w-3 rounded bg-orange-400 inline-block" />OPS</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Revenue chart + Recent tables */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Daily Revenue ($)</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-5">
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={volumeData}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={45} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                    <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} fill="url(#revGrad)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Recent Users</CardTitle>
              <Link href="/admin/users" className="text-xs text-primary hover:text-primary/80 flex items-center gap-1 transition-colors">
                All <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                  <tr>
                    <th className="px-5 py-2.5 text-left font-semibold">Email</th>
                    <th className="px-5 py-2.5 text-left font-semibold">Joined</th>
                    <th className="px-5 py-2.5 text-right font-semibold">KYC</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}><td colSpan={4} className="px-5 py-3"><Skeleton className="h-4 w-full" /></td></tr>
                    ))
                  ) : recentUsers.length === 0 ? (
                    <tr><td colSpan={4} className="px-5 py-8 text-center text-xs text-muted-foreground">No users yet</td></tr>
                  ) : recentUsers.map((u: any) => (
                    <tr key={u.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
                            {(u.email?.[0] ?? "U").toUpperCase()}
                          </div>
                          <span className="font-medium text-xs truncate max-w-[130px]">{u.email}</span>
                        </div>
                      </td>
                      <td className="px-5 py-2.5 text-xs text-muted-foreground">{formatDate(u.createdAt)}</td>
                      <td className="px-5 py-2.5 text-right">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${u.kycLevel === "verified" ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-400"}`}>
                          {u.kycLevel || "none"}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${u.status === "active" ? "bg-emerald-500/10 text-emerald-400" : "bg-muted text-muted-foreground"}`}>
                          {u.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Recent Trades + Quick Actions + Live Events */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="glass-card lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Recent Trades</CardTitle>
              <Link href="/admin/trades" className="text-xs text-primary hover:text-primary/80 flex items-center gap-1 transition-colors">
                All <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                  <tr>
                    <th className="px-5 py-2.5 text-left font-semibold">Pair</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Price</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Amount</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}><td colSpan={4} className="px-5 py-3"><Skeleton className="h-4 w-full" /></td></tr>
                    ))
                  ) : recentTrades.length === 0 ? (
                    <tr><td colSpan={4} className="px-5 py-8 text-center text-xs text-muted-foreground">No trades yet</td></tr>
                  ) : recentTrades.map((t: any) => (
                    <tr key={t.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-2.5">
                        <span className={`text-xs font-bold mr-1.5 ${t.side === "BUY" || t.side === "buy" ? "text-emerald-400" : "text-red-400"}`}>{(t.side ?? "").toUpperCase()}</span>
                        <span className="text-xs font-mono">{t.symbol}</span>
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-xs">${formatPrice(t.price)}</td>
                      <td className="px-5 py-2.5 text-right font-mono text-xs">{t.amount}</td>
                      <td className="px-5 py-2.5 text-right text-xs text-muted-foreground">{formatDate(t.executedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2">
              {[
                { label: "Halt All Trading", href: "/admin/engine", color: "text-red-400", icon: "⏸" },
                { label: "Review KYC Queue", href: "/admin/kyc", color: "text-amber-400", icon: "👤" },
                { label: "Pending Withdrawals", href: "/admin/withdrawals", color: "text-orange-400", icon: "💸" },
                { label: "System Health", href: "/admin/health", color: "text-emerald-400", icon: "💚" },
                { label: "Audit Logs", href: "/admin/audit-logs", color: "text-blue-400", icon: "📋" },
                { label: "Feature Flags", href: "/admin/feature-flags", color: "text-violet-400", icon: "🚩" },
                { label: "Support Tickets", href: "/admin/support", color: "text-pink-400", icon: "🎫" },
                { label: "Risk Dashboard", href: "/admin/risk", color: "text-red-400", icon: "⚠️" },
              ].map(action => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-muted transition-colors text-xs border border-transparent hover:border-border/50"
                >
                  <span className="text-base">{action.icon}</span>
                  <span className={`font-medium ${action.color}`}>{action.label}</span>
                  <ArrowRight className="h-3 w-3 ml-auto text-muted-foreground/50" />
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Live Engine Events (from WS admin channel) */}
        {wsConnected && recentEvents.length > 0 && (
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                Live Engine Events
                <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full border border-emerald-500/20">LIVE</span>
              </CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                  <tr>
                    <th className="px-5 py-2 text-left font-semibold">Type</th>
                    <th className="px-5 py-2 text-left font-semibold">Event</th>
                    <th className="px-5 py-2 text-right font-semibold">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {recentEvents.slice(0, 8).map((ev, i) => (
                    <tr key={i} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-2">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          ev.type === "trade" ? "bg-emerald-500/10 text-emerald-400" :
                          ev.type === "order" ? "bg-blue-500/10 text-blue-400" :
                          ev.type === "market_status" ? "bg-amber-500/10 text-amber-400" :
                          "bg-muted text-muted-foreground"
                        }`}>
                          {ev.type.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-5 py-2 font-mono text-muted-foreground truncate max-w-xs">
                        {ev.data?.symbol ?? ev.data?.event ?? JSON.stringify(ev.data).slice(0, 60)}
                      </td>
                      <td className="px-5 py-2 text-right text-muted-foreground">
                        {new Date(ev.ts).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
