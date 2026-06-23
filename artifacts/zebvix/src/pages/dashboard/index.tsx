import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  useGetPortfolio, useGetWalletBalances, useListOrderHistory,
  useListTradeHistory, useListTickers, useListNotifications
} from "@workspace/api-client-react";
import { formatPrice, formatChange, getChangeClass, formatDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Link } from "wouter";
import {
  AreaChart, Area, ResponsiveContainer, Tooltip, PieChart, Pie, Cell
} from "recharts";
import {
  TrendingUp, TrendingDown, Wallet, ArrowRight, Bell, Activity,
  Plus, ArrowUpRight, ArrowDownLeft, RefreshCw, Users,
  Shield, Star, Clock, CheckCircle2, AlertCircle
} from "lucide-react";

function generateSparklineData(baseValue: number, points = 14) {
  return Array.from({ length: points }, (_, i) => ({
    day: i + 1,
    value: baseValue * (0.88 + Math.sin(i * 0.9 + 1) * 0.08 + Math.random() * 0.05),
  }));
}

const ASSET_COLORS = ["#3b82f6", "#10b981", "#8b5cf6", "#f59e0b", "#ef4444", "#06b6d4"];

export default function DashboardPage() {
  const { data: portfolio, isLoading: loadingPortfolio } = useGetPortfolio();
  const { data: wallet, isLoading: loadingWallet } = useGetWalletBalances();
  const { data: ordersData, isLoading: loadingOrders } = useListOrderHistory({ limit: 5 });
  const { data: tradesData, isLoading: loadingTrades } = useListTradeHistory({ limit: 5 });
  const { data: tickersData } = useListTickers({ query: { refetchInterval: 5000 } as any });
  const { data: notificationsData } = useListNotifications({ limit: 5 });

  const topTickers = (Array.isArray(tickersData) ? tickersData : []).slice(0, 6);
  const orders = (ordersData as any)?.data ?? [];
  const trades = (tradesData as any)?.data ?? [];
  const notifications = (notificationsData as any)?.data ?? (Array.isArray(notificationsData) ? notificationsData : []);
  const spotBalances = (wallet as any)?.spot ?? [];
  const totalValue = parseFloat((portfolio as any)?.totalValue ?? "0");
  const totalPnl = parseFloat((portfolio as any)?.totalPnl ?? "0");
  const totalPnlPercent = parseFloat((portfolio as any)?.totalPnlPercent ?? "0");
  const sparkData = generateSparklineData(totalValue || 10000);
  const isPositive = totalPnl >= 0;
  const openOrders = orders.filter((o: any) => o.status === "open" || o.status === "pending");

  const pieData = spotBalances.slice(0, 5).map((b: any, i: number) => ({
    name: b.coin,
    value: parseFloat(b.usdtValue ?? "0"),
    color: ASSET_COLORS[i % ASSET_COLORS.length],
  }));

  const securityScore = 45;
  const securityItems = [
    { label: "Email verified", done: true },
    { label: "2FA enabled", done: false },
    { label: "Phone verified", done: false },
    { label: "KYC completed", done: true },
  ];

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
        {/* Page header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Overview</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Your trading command center</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/wallet">
              <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs font-bold">
                <Plus className="h-3.5 w-3.5" /> Deposit
              </Button>
            </Link>
            <Link href="/trade/BTCUSDT">
              <Button size="sm" className="h-8 gap-1.5 text-xs font-bold shadow-sm shadow-primary/20">
                <Activity className="h-3.5 w-3.5" /> Trade
              </Button>
            </Link>
          </div>
        </div>

        {/* Portfolio + stats row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Portfolio Value */}
          <Card className="lg:col-span-2 glass-card overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
            <CardContent className="p-5">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Portfolio Value</p>
                  {loadingPortfolio
                    ? <Skeleton className="h-9 w-36 mt-1" />
                    : <div className="text-3xl font-black tracking-tighter mt-1">${formatPrice(totalValue)}</div>}
                </div>
                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${isPositive ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>
                  {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {formatChange(totalPnlPercent.toString())}
                </div>
              </div>
              <p className="text-xs text-muted-foreground mb-2">
                <span className={isPositive ? "text-emerald-400 font-semibold" : "text-red-400 font-semibold"}>
                  {isPositive ? "+" : ""}{formatPrice(totalPnl)} USDT
                </span> all time PnL
              </p>
              {loadingPortfolio ? <Skeleton className="h-16 w-full" /> : (
                <div className="h-16">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sparkData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="portfolioGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0.3} />
                          <stop offset="95%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <Area type="monotone" dataKey="value" stroke={isPositive ? "#10b981" : "#ef4444"} strokeWidth={1.5} fill="url(#portfolioGrad)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Spot Balance */}
          <Card className="glass-card">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Spot Balance</p>
                <Wallet className="h-4 w-4 text-muted-foreground" />
              </div>
              {loadingWallet ? <Skeleton className="h-8 w-28" /> : (
                <>
                  <div className="text-2xl font-black tracking-tight">${formatPrice((wallet as any)?.totalUsdtValue ?? 0)}</div>
                  <p className="text-xs text-muted-foreground mt-1">{spotBalances.length} asset{spotBalances.length !== 1 ? "s" : ""}</p>
                  <div className="mt-3 flex gap-2">
                    <Link href="/wallet" className="flex-1">
                      <Button size="sm" variant="outline" className="w-full h-7 text-xs gap-1"><ArrowDownLeft className="h-3 w-3" />Deposit</Button>
                    </Link>
                    <Link href="/wallet" className="flex-1">
                      <Button size="sm" variant="outline" className="w-full h-7 text-xs gap-1"><ArrowUpRight className="h-3 w-3" />Withdraw</Button>
                    </Link>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Open Orders */}
          <Card className="glass-card">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Open Orders</p>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </div>
              {loadingOrders ? <Skeleton className="h-8 w-20" /> : (
                <>
                  <div className="text-2xl font-black tracking-tight">{openOrders.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">active positions</p>
                  <div className="mt-3">
                    <Link href="/orders">
                      <Button size="sm" variant="outline" className="w-full h-7 text-xs gap-1"><ArrowRight className="h-3 w-3" />Manage Orders</Button>
                    </Link>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="glass-card">
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Quick Actions</p>
            <div className="flex flex-wrap gap-2">
              {[
                { label: "Deposit", icon: ArrowDownLeft, href: "/wallet", color: "text-emerald-400" },
                { label: "Withdraw", icon: ArrowUpRight, href: "/wallet", color: "text-red-400" },
                { label: "Transfer", icon: RefreshCw, href: "/wallet", color: "text-blue-400" },
                { label: "Trade BTC", icon: Activity, href: "/trade/BTCUSDT", color: "text-primary" },
                { label: "Trade ETH", icon: Activity, href: "/trade/ETHUSDT", color: "text-primary" },
                { label: "Referral", icon: Users, href: "/referral", color: "text-violet-400" },
                { label: "Security", icon: Shield, href: "/security", color: "text-orange-400" },
              ].map(({ label, icon: Icon, href, color }) => (
                <Link key={label} href={href}>
                  <Button variant="outline" size="sm" className="h-9 gap-2 text-xs font-semibold border-border/50 hover:border-primary/30 hover:bg-primary/5">
                    <Icon className={`h-3.5 w-3.5 ${color}`} /> {label}
                  </Button>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Main content grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left 2/3: tables */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {/* Recent Orders */}
            <Card className="glass-card">
              <CardHeader className="flex flex-row items-center justify-between py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Recent Orders</CardTitle>
                <Link href="/orders"><Button variant="ghost" size="sm" className="h-7 text-xs text-primary gap-1">All <ArrowRight className="h-3 w-3" /></Button></Link>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-[10px] text-muted-foreground border-b border-border/50 uppercase tracking-wider bg-muted/20">
                    <tr>
                      <th className="px-5 py-3 text-left font-semibold">Pair</th>
                      <th className="px-5 py-3 text-left font-semibold">Side</th>
                      <th className="px-5 py-3 text-right font-semibold">Price</th>
                      <th className="px-5 py-3 text-right font-semibold">Qty</th>
                      <th className="px-5 py-3 text-right font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {loadingOrders ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <tr key={i}><td colSpan={5} className="px-5 py-3"><Skeleton className="h-6 w-full" /></td></tr>
                      ))
                    ) : orders.length === 0 ? (
                      <tr><td colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                        No orders yet — <Link href="/trade/BTCUSDT" className="text-primary hover:underline">start trading</Link>
                      </td></tr>
                    ) : orders.slice(0, 5).map((order: any) => (
                      <tr key={order.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-5 py-3 font-bold font-mono text-xs">{order.symbol}</td>
                        <td className={`px-5 py-3 font-bold capitalize text-xs ${order.side === "buy" ? "text-emerald-400" : "text-red-400"}`}>{order.side}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs">${formatPrice(order.price)}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs">{parseFloat(order.quantity ?? "0").toFixed(4)}</td>
                        <td className="px-5 py-3 text-right">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            order.status === "filled" ? "bg-emerald-500/10 text-emerald-400" :
                            order.status === "cancelled" ? "bg-red-500/10 text-red-400" :
                            "bg-primary/10 text-primary"
                          }`}>{order.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Recent Trades */}
            <Card className="glass-card">
              <CardHeader className="flex flex-row items-center justify-between py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Recent Trades</CardTitle>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-[10px] text-muted-foreground border-b border-border/50 uppercase tracking-wider bg-muted/20">
                    <tr>
                      <th className="px-5 py-3 text-left font-semibold">Pair</th>
                      <th className="px-5 py-3 text-left font-semibold">Side</th>
                      <th className="px-5 py-3 text-right font-semibold">Price</th>
                      <th className="px-5 py-3 text-right font-semibold">Qty</th>
                      <th className="px-5 py-3 text-right font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {loadingTrades ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <tr key={i}><td colSpan={5} className="px-5 py-3"><Skeleton className="h-6 w-full" /></td></tr>
                      ))
                    ) : trades.length === 0 ? (
                      <tr><td colSpan={5} className="py-10 text-center text-sm text-muted-foreground">No trades yet</td></tr>
                    ) : trades.slice(0, 5).map((trade: any) => (
                      <tr key={trade.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-5 py-3 font-bold font-mono text-xs">{trade.symbol}</td>
                        <td className={`px-5 py-3 font-bold capitalize text-xs ${trade.side === "buy" ? "text-emerald-400" : "text-red-400"}`}>{trade.side}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs">${formatPrice(trade.price)}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs">{parseFloat(trade.quantity ?? "0").toFixed(4)}</td>
                        <td className="px-5 py-3 text-right text-xs text-muted-foreground">{formatDate(trade.executedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* Right sidebar */}
          <div className="flex flex-col gap-4">
            {/* Asset Allocation */}
            {pieData.length > 0 && (
              <Card className="glass-card">
                <CardHeader className="py-4 px-5 border-b border-border/50">
                  <CardTitle className="text-sm font-bold">Asset Allocation</CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="flex justify-center mb-3">
                    <PieChart width={120} height={120}>
                      <Pie data={pieData} cx={60} cy={60} innerRadius={35} outerRadius={55} dataKey="value" paddingAngle={2}>
                        {pieData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </div>
                  <div className="space-y-2">
                    {pieData.map((d: any) => {
                      const total = pieData.reduce((s: number, e: any) => s + e.value, 0);
                      const pct = total > 0 ? ((d.value / total) * 100).toFixed(1) : "0";
                      return (
                        <div key={d.name} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                            <span className="font-bold">{d.name}</span>
                          </div>
                          <span className="text-muted-foreground font-mono">{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Market Movers */}
            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Market Movers</CardTitle>
              </CardHeader>
              <CardContent className="p-3">
                {topTickers.map((t: any) => {
                  const change = parseFloat(t.priceChangePercent ?? "0");
                  return (
                    <Link key={t.symbol} href={`/trade/${t.symbol}`}
                      className="flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/40 transition-colors group">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary border border-primary/20">
                          {(t.symbol ?? "").replace("USDT", "").slice(0, 2)}
                        </div>
                        <span className="text-sm font-bold group-hover:text-primary transition-colors">
                          {(t.symbol ?? "").replace("USDT", "")}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-mono font-semibold">${formatPrice(t.lastPrice)}</div>
                        <div className={`text-[10px] font-mono font-bold ${change >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                          {formatChange(t.priceChangePercent)}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </CardContent>
            </Card>

            {/* Security Score */}
            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" /> Security Score
                  </CardTitle>
                  <Link href="/security">
                    <Button variant="ghost" size="sm" className="h-7 text-xs text-primary gap-1">Fix <ArrowRight className="h-3 w-3" /></Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`text-3xl font-black font-mono ${securityScore >= 80 ? "text-emerald-400" : securityScore >= 50 ? "text-yellow-400" : "text-red-400"}`}>
                    {securityScore}
                  </div>
                  <div className="flex-1">
                    <Progress value={securityScore} className="h-2" />
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {securityScore >= 80 ? "Excellent" : securityScore >= 50 ? "Fair" : "Needs Improvement"}
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  {securityItems.map(({ label, done }) => (
                    <div key={label} className="flex items-center gap-2 text-xs">
                      {done
                        ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        : <AlertCircle className="h-3.5 w-3.5 text-yellow-400 shrink-0" />}
                      <span className={done ? "text-foreground" : "text-muted-foreground"}>{label}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Notifications */}
            {notifications.length > 0 && (
              <Card className="glass-card">
                <CardHeader className="flex flex-row items-center justify-between py-4 px-5 border-b border-border/50">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Bell className="h-4 w-4 text-primary" /> Notifications
                  </CardTitle>
                  <Link href="/notifications">
                    <Button variant="ghost" size="sm" className="h-7 text-xs text-primary gap-1">All <ArrowRight className="h-3 w-3" /></Button>
                  </Link>
                </CardHeader>
                <CardContent className="p-3 space-y-2">
                  {notifications.slice(0, 3).map((n: any) => (
                    <div key={n.id} className="p-2.5 rounded-lg bg-muted/30 border-l-2 border-primary">
                      <div className="text-xs font-semibold text-foreground">{n.title}</div>
                      <div className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2">{n.message}</div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Favorite Markets placeholder */}
            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Star className="h-4 w-4 text-yellow-400" /> Favorite Markets
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="text-center py-4">
                  <Star className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground mb-3">Add markets to your watchlist</p>
                  <Link href="/markets">
                    <Button size="sm" variant="outline" className="text-xs h-8">Browse Markets</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Recent Login */}
            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" /> Recent Login
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="space-y-2">
                  {[
                    { location: "Current Session", time: "Just now", device: "Chrome · Web" },
                    { location: "Previous", time: "2 hours ago", device: "Safari · Mobile" },
                  ].map((l) => (
                    <div key={l.time} className="flex justify-between items-start text-xs p-2.5 rounded-lg bg-muted/20">
                      <div>
                        <div className="font-semibold">{l.location}</div>
                        <div className="text-muted-foreground text-[10px]">{l.device}</div>
                      </div>
                      <span className="text-muted-foreground">{l.time}</span>
                    </div>
                  ))}
                </div>
                <Link href="/security" className="block mt-3">
                  <Button size="sm" variant="ghost" className="w-full text-xs h-7 text-primary">View all sessions</Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
