import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import {
  DollarSign, TrendingUp, Users, Activity, BarChart3,
  RefreshCw, ArrowDownLeft, ArrowUpRight, Globe, Layers
} from "lucide-react";
import { formatPrice } from "@/lib/format";
import { useState } from "react";

function useBI(endpoint: string) {
  return useQuery({
    queryKey: [endpoint],
    queryFn: async () => {
      const r = await fetch(endpoint);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });
}

const CHART_COLORS = ["#6366f1", "#22d3ee", "#f59e0b", "#10b981", "#f43f5e", "#8b5cf6"];

function KpiCard({ title, value, icon: Icon, sub, color = "" }: any) {
  return (
    <Card className="glass-card overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{title}</p>
          <div className={`h-7 w-7 rounded-md flex items-center justify-center ${color || "bg-primary/10 text-primary"}`}>
            <Icon className="h-3.5 w-3.5" />
          </div>
        </div>
        <div className="text-xl font-black tracking-tight">{value}</div>
        {sub && <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export default function BIDashboardPage() {
  const [days, setDays] = useState(30);
  const { data: summary, isLoading: loadSummary, refetch: refetchSummary } = useBI("/api/v1/admin/bi/summary");
  const { data: metrics, isLoading: loadMetrics } = useBI(`/api/v1/admin/bi/metrics?days=${days}`);
  const { data: trading } = useBI(`/api/v1/admin/bi/trading-analytics?days=${days}`);
  const { data: users } = useBI(`/api/v1/admin/bi/user-analytics?days=${days}`);
  const { data: wallets } = useBI("/api/v1/admin/bi/wallet-analytics");

  const metricsData = (metrics || []).slice().reverse();
  const volumeBySymbol = trading?.volumeBySymbol?.slice(0, 10) ?? [];
  const registrationsByDay = users?.registrationsByDay ?? [];
  const kycStats = summary?.kycStats ?? [];
  const topCountries = summary?.topCountries?.slice(0, 8) ?? [];
  const balancesByCoin = wallets?.balancesByCoin?.slice(0, 10) ?? [];

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Business Intelligence</h1>
            <p className="text-sm text-muted-foreground">Real-time exchange performance analytics</p>
          </div>
          <div className="flex items-center gap-2">
            {[7, 30, 90].map(d => (
              <Button key={d} size="sm" variant={days === d ? "default" : "outline"}
                onClick={() => setDays(d)} className="h-8 px-3 text-xs">
                {d}D
              </Button>
            ))}
            <Button variant="outline" size="sm" onClick={() => refetchSummary()} className="gap-1">
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {loadSummary ? Array.from({ length: 8 }).map((_, i) => <Card key={i} className="glass-card"><CardContent className="p-4"><Skeleton className="h-14 w-full" /></CardContent></Card>) : [
            { title: "Total Users", value: summary?.totalUsers?.toLocaleString() ?? "—", icon: Users, color: "bg-primary/10 text-primary" },
            { title: "New Today", value: summary?.newUsersToday?.toLocaleString() ?? "—", icon: TrendingUp, color: "bg-green-500/10 text-green-400" },
            { title: "Active (7d)", value: summary?.activeUsers?.toLocaleString() ?? "—", icon: Activity, color: "bg-cyan-500/10 text-cyan-400" },
            { title: "Trades 24h", value: summary?.totalTrades24h?.toLocaleString() ?? "—", icon: BarChart3, color: "bg-yellow-500/10 text-yellow-400" },
            { title: "Volume 24h", value: summary?.totalVolume24h ? `$${formatPrice(Number(summary.totalVolume24h))}` : "—", icon: DollarSign, color: "bg-purple-500/10 text-purple-400" },
            { title: "Open Orders", value: summary?.openOrders?.toLocaleString() ?? "—", icon: Layers, color: "bg-orange-500/10 text-orange-400" },
            { title: "Pending Deposits", value: summary?.pendingDeposits?.toLocaleString() ?? "—", icon: ArrowDownLeft, color: "bg-blue-500/10 text-blue-400" },
            { title: "Pending Withdrawals", value: summary?.pendingWithdrawals?.toLocaleString() ?? "—", icon: ArrowUpRight, color: "bg-rose-500/10 text-rose-400" },
          ].map((kpi) => <KpiCard key={kpi.title} {...kpi} />)}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Daily Metrics Chart */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Trading Volume ({days}d)</CardTitle>
            </CardHeader>
            <CardContent>
              {loadMetrics ? <Skeleton className="h-48 w-full" /> : (
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={metricsData}>
                    <defs>
                      <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="rgba(255,255,255,0.2)" />
                    <YAxis tick={{ fontSize: 10 }} stroke="rgba(255,255,255,0.2)" />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 11 }} />
                    <Area type="monotone" dataKey="tradingVolume" stroke="#6366f1" fill="url(#volGrad)" strokeWidth={2} name="Volume" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* User Registrations */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">User Registrations ({days}d)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={registrationsByDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="rgba(255,255,255,0.2)" />
                  <YAxis tick={{ fontSize: 10 }} stroke="rgba(255,255,255,0.2)" />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 11 }} />
                  <Bar dataKey="count" fill="#22d3ee" radius={[4, 4, 0, 0]} name="New Users" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Top Markets */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Top Markets by Volume</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={volumeBySymbol} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" tick={{ fontSize: 10 }} stroke="rgba(255,255,255,0.2)" />
                  <YAxis dataKey="symbol" type="category" width={80} tick={{ fontSize: 10 }} stroke="rgba(255,255,255,0.2)" />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 11 }} />
                  <Bar dataKey="tradeCount" fill="#f59e0b" radius={[0, 4, 4, 0]} name="Trades" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* KYC Status */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">KYC Status Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="50%" height={160}>
                  <PieChart>
                    <Pie data={kycStats} dataKey="count" nameKey="kycStatus" cx="50%" cy="50%" outerRadius={70} strokeWidth={2}>
                      {kycStats.map((_: any, i: number) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {kycStats.map((stat: any, i: number) => (
                    <div key={stat.kycStatus} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="h-2.5 w-2.5 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <span className="capitalize text-muted-foreground">{stat.kycStatus}</span>
                      </div>
                      <span className="font-mono font-semibold">{Number(stat.count).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Top Countries */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" /> Top Countries
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2.5">
                {topCountries.map((c: any) => (
                  <div key={c.country} className="flex items-center justify-between">
                    <span className="text-sm font-medium">{c.country || "Unknown"}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full"
                          style={{ width: `${Math.min(100, (c.count / (topCountries[0]?.count || 1)) * 100)}%` }} />
                      </div>
                      <span className="text-xs font-mono font-semibold w-10 text-right">{Number(c.count).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
                {topCountries.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No country data</p>}
              </div>
            </CardContent>
          </Card>

          {/* Wallet Balances */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Top Asset Holdings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {balancesByCoin.slice(0, 8).map((b: any) => (
                  <div key={`${b.coin}-${b.walletType}`} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[9px] font-black text-primary">
                        {b.coin?.slice(0, 3)}
                      </div>
                      <div>
                        <span className="font-semibold">{b.coin}</span>
                        <span className="text-muted-foreground ml-1 text-[10px]">{b.walletType}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-semibold">{Number(b.totalAvailable || 0).toFixed(4)}</div>
                      <div className="text-muted-foreground text-[10px]">{Number(b.userCount).toLocaleString()} users</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
