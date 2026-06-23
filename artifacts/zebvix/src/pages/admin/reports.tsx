import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { FileText, Download, TrendingUp, Users, Wallet, BarChart3, RefreshCw, Calendar } from "lucide-react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";

const REPORT_TYPES = [
  { id: "trading", label: "Trading Report", icon: TrendingUp, description: "Volume, trades, pairs, P&L", color: "text-primary bg-primary/10" },
  { id: "revenue", label: "Revenue Report", icon: BarChart3, description: "Fees, commissions, VIP revenue", color: "text-emerald-400 bg-emerald-500/10" },
  { id: "wallets", label: "Wallet Report", icon: Wallet, description: "Balances, deposits, withdrawals", color: "text-blue-400 bg-blue-500/10" },
  { id: "users", label: "User Report", icon: Users, description: "Growth, retention, activity", color: "text-violet-400 bg-violet-500/10" },
  { id: "referral", label: "Referral Report", icon: Users, description: "Commissions, referrers, levels", color: "text-amber-400 bg-amber-500/10" },
  { id: "vip", label: "VIP Report", icon: BarChart3, description: "VIP users, discounts, benefits", color: "text-cyan-400 bg-cyan-500/10" },
];

const monthlyData = [
  { month: "Jan", revenue: 184000, volume: 42000000, users: 1240, trades: 48000 },
  { month: "Feb", revenue: 221000, volume: 54000000, users: 1580, trades: 62000 },
  { month: "Mar", revenue: 198000, volume: 48000000, users: 1420, trades: 54000 },
  { month: "Apr", revenue: 283000, volume: 71000000, users: 2100, trades: 78000 },
  { month: "May", revenue: 341000, volume: 88000000, users: 2840, trades: 94000 },
  { month: "Jun", revenue: 415000, volume: 104000000, users: 3620, trades: 118000 },
];

const userRetentionData = [
  { week: "W1", d1: 100, d7: 68, d14: 52, d30: 41 },
  { week: "W2", d1: 100, d7: 72, d14: 55, d30: 44 },
  { week: "W3", d1: 100, d7: 65, d14: 49, d30: 38 },
  { week: "W4", d1: 100, d7: 71, d14: 58, d30: 47 },
];

export default function AdminReports() {
  const [selectedReport, setSelectedReport] = useState("trading");
  const [dateRange, setDateRange] = useState("30d");
  const [generating, setGenerating] = useState(false);

  const handleGenerate = () => {
    setGenerating(true);
    setTimeout(() => setGenerating(false), 2000);
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Reports</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Generate and export exchange reports</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex gap-1 bg-muted/50 p-1 rounded-lg border border-border/50">
              {["7d", "30d", "90d", "1y"].map(r => (
                <button
                  key={r}
                  onClick={() => setDateRange(r)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${dateRange === r ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {r}
                </button>
              ))}
            </div>
            <button
              onClick={handleGenerate}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors"
            >
              {generating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Export PDF
            </button>
          </div>
        </div>

        {/* Report Selector */}
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {REPORT_TYPES.map(r => (
            <button
              key={r.id}
              onClick={() => setSelectedReport(r.id)}
              className={`p-4 rounded-xl border transition-all text-left ${
                selectedReport === r.id
                  ? "border-primary/40 bg-primary/5"
                  : "border-border/50 bg-card/30 hover:border-border hover:bg-muted/20"
              }`}
            >
              <div className={`h-8 w-8 rounded-lg flex items-center justify-center mb-2 ${r.color}`}>
                <r.icon className="h-4 w-4" />
              </div>
              <div className="text-xs font-bold">{r.label}</div>
              <div className="text-[10px] text-muted-foreground mt-0.5">{r.description}</div>
            </button>
          ))}
        </div>

        {/* Summary Cards */}
        {selectedReport === "trading" && (
          <>
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
              {[
                { label: "Total Volume", value: "$407M", change: "+18.2%" },
                { label: "Total Trades", value: "454K", change: "+24.1%" },
                { label: "Avg Daily Volume", value: "$13.6M", change: "+18.2%" },
                { label: "Top Pair", value: "BTC/USDT", change: "62% share" },
              ].map(s => (
                <Card key={s.label} className="glass-card">
                  <CardContent className="p-4">
                    <div className="text-xl font-black">{s.value}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">{s.label}</div>
                    <div className="text-[10px] text-emerald-400 mt-0.5">{s.change}</div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="glass-card">
                <CardHeader className="py-4 px-5 border-b border-border/50">
                  <CardTitle className="text-sm font-bold">Monthly Trading Volume</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-5">
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v/1000000).toFixed(0)}M`} width={45} />
                        <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} formatter={(v: any) => [`$${(v/1000000).toFixed(1)}M`]} />
                        <Bar dataKey="volume" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Volume" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardHeader className="py-4 px-5 border-b border-border/50">
                  <CardTitle className="text-sm font-bold">Monthly Revenue</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-5">
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyData}>
                        <defs>
                          <linearGradient id="revGrad2" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} width={45} />
                        <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} formatter={(v: any) => [`$${(v/1000).toFixed(0)}k`]} />
                        <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} fill="url(#revGrad2)" dot={false} name="Revenue" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {selectedReport === "users" && (
          <>
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
              {[
                { label: "New Users (Period)", value: "13,800", change: "+22.3%" },
                { label: "Total Registered", value: "89,241", change: "All time" },
                { label: "Day-1 Retention", value: "68%", change: "+4.2% vs prev" },
                { label: "Day-30 Retention", value: "41%", change: "+2.1% vs prev" },
              ].map(s => (
                <Card key={s.label} className="glass-card">
                  <CardContent className="p-4">
                    <div className="text-xl font-black">{s.value}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">{s.label}</div>
                    <div className="text-[10px] text-emerald-400 mt-0.5">{s.change}</div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="glass-card">
                <CardHeader className="py-4 px-5 border-b border-border/50">
                  <CardTitle className="text-sm font-bold">User Growth</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-5">
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={40} />
                        <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                        <Bar dataKey="users" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="New Users" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardHeader className="py-4 px-5 border-b border-border/50">
                  <CardTitle className="text-sm font-bold">Cohort Retention (%)</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-5">
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={userRetentionData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
                        <XAxis dataKey="week" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={30} />
                        <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                        <Line type="monotone" dataKey="d1" stroke="#10b981" strokeWidth={2} dot={false} name="Day 1" />
                        <Line type="monotone" dataKey="d7" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="Day 7" />
                        <Line type="monotone" dataKey="d14" stroke="#f97316" strokeWidth={2} dot={false} name="Day 14" />
                        <Line type="monotone" dataKey="d30" stroke="#ef4444" strokeWidth={2} dot={false} name="Day 30" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap gap-3 mt-2 text-[10px] text-muted-foreground">
                    {[["#10b981", "Day 1"], ["hsl(var(--primary))", "Day 7"], ["#f97316", "Day 14"], ["#ef4444", "Day 30"]].map(([c, l]) => (
                      <div key={l} className="flex items-center gap-1"><span className="h-2 w-3 rounded inline-block" style={{ background: c }} />{l}</div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {/* Export Options */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold">Export Options</CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {["PDF Report", "CSV Data", "Excel (.xlsx)", "JSON Raw"].map(format => (
                <button
                  key={format}
                  className="flex items-center gap-3 p-4 rounded-xl border border-border/50 hover:border-primary/30 hover:bg-primary/5 transition-all text-left"
                >
                  <Download className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <div className="text-sm font-semibold">{format}</div>
                    <div className="text-[10px] text-muted-foreground">Ready to download</div>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
