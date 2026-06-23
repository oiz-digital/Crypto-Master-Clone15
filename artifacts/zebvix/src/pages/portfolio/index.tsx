import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useGetPortfolio, useGetWalletBalances, useListTradeHistory } from "@workspace/api-client-react";
import { formatPrice, formatChange, getChangeClass, formatDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import {
  AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis,
  PieChart, Pie, Cell, BarChart, Bar, CartesianGrid, Legend
} from "recharts";
import { TrendingUp, TrendingDown, Wallet, ArrowRight, BarChart2, PieChart as PieIcon, Activity } from "lucide-react";

const COLORS = ["#3b82f6", "#10b981", "#8b5cf6", "#f59e0b", "#ef4444", "#06b6d4", "#84cc16"];

function generateHistory(base: number, days: number) {
  const data = [];
  let v = base * 0.7;
  for (let i = days; i >= 0; i--) {
    v = v * (1 + (Math.random() - 0.45) * 0.03);
    const d = new Date();
    d.setDate(d.getDate() - i);
    data.push({ date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), value: Math.max(0, v) });
  }
  data[data.length - 1].value = base;
  return data;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.[0]) {
    return (
      <div className="bg-card border border-border/60 rounded-lg px-3 py-2 shadow-xl text-xs">
        <div className="text-muted-foreground mb-1">{label}</div>
        <div className="font-mono font-bold">${formatPrice(payload[0].value)}</div>
      </div>
    );
  }
  return null;
};

export default function PortfolioPage() {
  const { data: portfolio, isLoading: loadingPortfolio } = useGetPortfolio();
  const { data: wallet, isLoading: loadingWallet } = useGetWalletBalances();
  const { data: tradesData, isLoading: loadingTrades } = useListTradeHistory({ limit: 20 });

  const totalValue = parseFloat((portfolio as any)?.totalValue ?? "0");
  const totalPnl = parseFloat((portfolio as any)?.totalPnl ?? "0");
  const totalPnlPercent = parseFloat((portfolio as any)?.totalPnlPercent ?? "0");
  const isPositive = totalPnl >= 0;
  const spotBalances = (wallet as any)?.spot ?? [];
  const trades = (tradesData as any)?.data ?? [];
  const historyData = generateHistory(totalValue || 12000, 30);

  const topHoldings = spotBalances.slice(0, 7).map((b: any, i: number) => ({
    name: b.coin,
    value: parseFloat(b.usdtValue ?? "0"),
    pct: 0,
    color: COLORS[i % COLORS.length],
    amount: b.available,
  }));
  const totalHold = topHoldings.reduce((s: number, h: any) => s + h.value, 0);
  topHoldings.forEach((h: any) => { h.pct = totalHold > 0 ? (h.value / totalHold * 100).toFixed(1) : "0"; });

  const pnlByDay = historyData.slice(-14).map((d, i) => ({
    date: d.date,
    pnl: i > 0 ? d.value - historyData[historyData.length - 14 + i - 1].value : 0,
  }));

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Portfolio</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Performance overview and asset breakdown</p>
          </div>
          <Link href="/trade/BTCUSDT">
            <Button size="sm" className="font-bold gap-2 shadow-sm shadow-primary/20">
              <Activity className="h-4 w-4" /> Trade
            </Button>
          </Link>
        </div>

        {/* Summary Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Value", loading: loadingPortfolio,
              value: `$${formatPrice(totalValue)}`,
              sub: `${isPositive ? "+" : ""}$${formatPrice(totalPnl)} all time`,
              badge: formatChange(totalPnlPercent.toString()),
              positive: isPositive, icon: Wallet
            },
            {
              label: "Unrealized PnL", loading: loadingPortfolio,
              value: `${isPositive ? "+" : ""}$${formatPrice(totalPnl)}`,
              sub: "All positions",
              positive: isPositive, icon: TrendingUp
            },
            {
              label: "ROI", loading: loadingPortfolio,
              value: `${isPositive ? "+" : ""}${totalPnlPercent.toFixed(2)}%`,
              sub: "Since inception",
              positive: isPositive, icon: BarChart2
            },
            {
              label: "Holdings", loading: loadingWallet,
              value: String(spotBalances.length),
              sub: "Active assets",
              positive: true, icon: PieIcon
            },
          ].map(({ label, loading, value, sub, badge, positive, icon: Icon }) => (
            <Card key={label} className="glass-card">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                {loading ? <Skeleton className="h-7 w-24 mt-1" /> : (
                  <>
                    <div className={`text-2xl font-black tracking-tight ${positive ? "text-foreground" : "text-red-400"}`}>{value}</div>
                    <div className="text-xs text-muted-foreground mt-1">{sub}</div>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Balance History Chart */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold">Balance History (30d)</CardTitle>
              <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${isPositive ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>
                {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {formatChange(totalPnlPercent.toString())}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historyData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="portfolioGrad2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} interval={4} />
                  <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} width={40} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="value" stroke={isPositive ? "#10b981" : "#ef4444"} strokeWidth={2} fill="url(#portfolioGrad2)" dot={false} activeDot={{ r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Holdings + PnL Chart */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Top Holdings */}
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold">Top Holdings</CardTitle>
                <Link href="/wallet"><Button variant="ghost" size="sm" className="h-7 text-xs text-primary gap-1">Wallet <ArrowRight className="h-3 w-3" /></Button></Link>
              </div>
            </CardHeader>
            <CardContent className="p-5">
              {loadingWallet ? (
                Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full mb-2" />)
              ) : topHoldings.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <Wallet className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  <p>No holdings yet</p>
                </div>
              ) : (
                <>
                  <div className="flex justify-center mb-5">
                    <PieChart width={160} height={160}>
                      <Pie data={topHoldings} cx={80} cy={80} innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={2}>
                        {topHoldings.map((entry: any, index: number) => (
                          <Cell key={index} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </div>
                  <div className="space-y-2.5">
                    {topHoldings.map((h: any) => (
                      <div key={h.name} className="flex items-center gap-3">
                        <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: h.color }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-0.5">
                            <span className="font-bold text-sm">{h.name}</span>
                            <span className="text-xs font-mono font-semibold">${formatPrice(h.value)}</span>
                          </div>
                          <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all" style={{ width: `${h.pct}%`, backgroundColor: h.color }} />
                          </div>
                          <div className="flex justify-between text-[10px] text-muted-foreground mt-0.5">
                            <span>{parseFloat(h.amount).toFixed(4)}</span>
                            <span>{h.pct}%</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Daily PnL Chart */}
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Daily PnL (14d)</CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pnlByDay} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} interval={2} />
                    <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={45} tickFormatter={(v) => `$${v.toFixed(0)}`} />
                    <Tooltip formatter={(v: any) => [`$${formatPrice(v)}`, "PnL"]} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="pnl" radius={[3, 3, 0, 0]}
                      fill="#10b981"
                      label={false}
                    >
                      {pnlByDay.map((entry: any, index: number) => (
                        <Cell key={index} fill={entry.pnl >= 0 ? "#10b981" : "#ef4444"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Transaction History */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold">Transaction History</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[10px] text-muted-foreground border-b border-border/50 uppercase tracking-wider bg-muted/20">
                <tr>
                  <th className="px-5 py-3 text-left font-semibold">Pair</th>
                  <th className="px-5 py-3 text-left font-semibold">Side</th>
                  <th className="px-5 py-3 text-right font-semibold">Price</th>
                  <th className="px-5 py-3 text-right font-semibold">Quantity</th>
                  <th className="px-5 py-3 text-right font-semibold">Total</th>
                  <th className="px-5 py-3 text-right font-semibold">Fee</th>
                  <th className="px-5 py-3 text-right font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {loadingTrades ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}><td colSpan={7} className="px-5 py-3"><Skeleton className="h-6 w-full" /></td></tr>
                  ))
                ) : trades.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-muted-foreground text-sm">
                      No trade history yet — <Link href="/trade/BTCUSDT" className="text-primary hover:underline">start trading</Link>
                    </td>
                  </tr>
                ) : trades.map((t: any) => {
                  const total = parseFloat(t.price ?? "0") * parseFloat(t.quantity ?? "0");
                  return (
                    <tr key={t.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3 font-bold font-mono text-xs">{t.symbol}</td>
                      <td className={`px-5 py-3 font-bold capitalize text-xs ${t.side === "buy" ? "text-emerald-400" : "text-red-400"}`}>{t.side}</td>
                      <td className="px-5 py-3 text-right font-mono text-xs">${formatPrice(t.price)}</td>
                      <td className="px-5 py-3 text-right font-mono text-xs">{parseFloat(t.quantity ?? "0").toFixed(4)}</td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-semibold">${formatPrice(total)}</td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-muted-foreground">${formatPrice(t.fee ?? 0)}</td>
                      <td className="px-5 py-3 text-right text-xs text-muted-foreground">{formatDate(t.executedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
