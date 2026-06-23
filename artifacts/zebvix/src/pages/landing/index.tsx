import { useState } from "react";
import { UserLayout } from "@/components/layout/UserLayout";
import { useGetMarketOverview, useGetTrendingCoins, useListTickers } from "@workspace/api-client-react";
import { useMarketWebSocket } from "@/hooks/useMarketWebSocket";
import { formatPrice, formatChange, formatVolume, getChangeClass } from "@/lib/format";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight, Shield, Zap, LineChart as ChartIcon, Coins,
  CheckCircle2, TrendingUp, TrendingDown, Activity, Star,
  Globe, Lock, Cpu, Award, Users, BarChart2, Download, Smartphone,
  ChevronDown, ChevronUp, Mail, Newspaper, Flame,
  HeartHandshake, MessageCircle, Bell
} from "lucide-react";

const FAQS = [
  { q: "How do I get started on Zebvix?", a: "Create a free account, complete KYC verification, deposit funds via crypto or bank transfer, and you're ready to trade instantly." },
  { q: "What are the trading fees?", a: "Zebvix charges a flat 0.1% maker/taker fee with volume-based discounts for high-frequency traders and VIP members." },
  { q: "Is Zebvix secure?", a: "Yes. We use 100% cold storage for user assets, HSM-backed withdrawals, 2FA enforcement, and real-time transaction monitoring." },
  { q: "What order types are supported?", a: "Limit, Market, Stop-Limit, OCO (One-Cancels-Other), TWAP, and Iceberg orders are all supported on the spot market." },
  { q: "How fast is order execution?", a: "Our matching engine delivers sub-2ms latency with a capacity of 2.5 million orders per second." },
  { q: "Can I use the API for algorithmic trading?", a: "Yes. We provide REST and WebSocket APIs with rate limits suitable for professional algorithmic trading strategies." },
];

const ROADMAP = [
  { q: "Q1 2025", items: ["Spot trading launch", "15 initial trading pairs", "KYC integration", "Mobile web app"], done: true },
  { q: "Q2 2025", items: ["Advanced order types", "Portfolio analytics", "API v2", "VIP program"], done: true },
  { q: "Q3 2025", items: ["Futures trading (beta)", "iOS & Android apps", "Referral program", "Institutional API"], done: false },
  { q: "Q4 2025", items: ["Staking & Earn", "Cross-margin trading", "NFT marketplace", "Global expansion"], done: false },
];

export default function LandingPage() {
  const { data: overview, isLoading: loadingOverview } = useGetMarketOverview();
  const { data: trending, isLoading: loadingTrending } = useGetTrendingCoins();
  const { data: seedTickers } = useListTickers();
  const { tickerArray: wsTickers, connected: wsConnected } = useMarketWebSocket();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [email, setEmail] = useState("");

  const liveTickers = wsConnected && wsTickers.length > 0 ? wsTickers : (seedTickers ?? []);
  const loadingTickers = !wsConnected && !seedTickers;
  const topTickers = liveTickers.slice(0, 12);
  const heroTickers = liveTickers.slice(0, 20);
  const gainers = (trending as any)?.topGainers ?? [];
  const losers = (trending as any)?.topLosers ?? [];
  const trendingList = (trending as any)?.trending ?? [];

  return (
    <UserLayout>
      {/* Ticker Tape */}
      {heroTickers.length > 0 && (
        <div className="w-full border-b border-border/50 bg-background/50 backdrop-blur-md overflow-hidden whitespace-nowrap py-2 flex sticky top-14 z-40">
          <div className="flex gap-8 px-4 animate-marquee hover:[animation-play-state:paused]">
            {heroTickers.concat(heroTickers).map((t, i) => (
              <Link key={`${t.symbol}-${i}`} href={`/trade/${t.symbol}`} className="flex items-center gap-2 font-mono text-xs cursor-pointer group">
                <span className="font-semibold text-muted-foreground group-hover:text-foreground transition-colors">{(t.symbol ?? "").replace("USDT", "")}</span>
                <span className="text-foreground">${formatPrice(t.lastPrice)}</span>
                <span className={getChangeClass(t.priceChangePercent)}>{formatChange(t.priceChangePercent)}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Hero */}
      <section className="relative overflow-hidden pt-28 pb-32 lg:pt-40 lg:pb-44">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="h-[60rem] w-[60rem] rounded-full bg-primary/8 blur-[120px] opacity-70" />
          <div className="absolute top-1/3 left-1/3 h-[30rem] w-[30rem] rounded-full bg-violet-600/8 blur-[80px] opacity-50" />
        </div>
        <div className="container relative mx-auto px-4">
          <div className="max-w-5xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-mono text-primary mb-8 shadow-[0_0_15px_rgba(59,130,246,0.15)]">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              Institutional Grade Exchange · Sub-2ms Execution
            </div>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter text-foreground leading-[1.05] mb-6">
              Trade Crypto<br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-primary to-violet-400">
                Like a Professional
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg md:text-xl text-muted-foreground font-medium">
              A dense, clinical, and unapologetically fast trading terminal. Microsecond matching engine, deep liquidity, and advanced order types for professionals.
            </p>
            <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/auth/register">
                <Button size="lg" className="h-14 px-10 text-base w-full sm:w-auto font-bold bg-primary hover:bg-primary/90 shadow-[0_0_30px_rgba(59,130,246,0.3)]">
                  Start Trading Free <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="/markets">
                <Button size="lg" variant="outline" className="h-14 px-10 text-base w-full sm:w-auto font-bold border-border/50 bg-background/50 backdrop-blur hover:bg-muted/50">
                  <BarChart2 className="mr-2 h-5 w-5" /> Explore Markets
                </Button>
              </Link>
            </div>
            <div className="mt-10 flex items-center justify-center gap-6 text-xs text-muted-foreground flex-wrap">
              {["No deposit fees", "0.1% trading fee", "Instant KYC", "24/7 support"].map(t => (
                <span key={t} className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> {t}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="border-y border-border/50 bg-card/30 backdrop-blur-sm py-10">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              { label: "24H Volume", value: loadingOverview ? null : `$${formatVolume((overview as any)?.totalVolume24h)}`, icon: BarChart2 },
              { label: "Global Market Cap", value: loadingOverview ? null : `$${formatVolume((overview as any)?.totalMarketCap)}`, icon: Globe },
              { label: "Active Pairs", value: loadingOverview ? null : String((overview as any)?.totalPairs ?? 0), icon: Coins },
              { label: "Avg Latency", value: "< 2ms", icon: Zap },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="text-center flex flex-col items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wider">{label}</div>
                <div className="text-2xl font-black tracking-tight font-mono text-foreground">
                  {value == null ? <Skeleton className="h-7 w-20 mx-auto" /> : value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trending / Gainers / Losers */}
      <section className="py-16 bg-muted/5">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-black tracking-tight">Market Highlights</h2>
            <Link href="/markets"><Button variant="ghost" size="sm" className="text-primary gap-1">All Markets <ArrowRight className="h-4 w-4" /></Button></Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { title: "Top Gainers", icon: TrendingUp, iconColor: "text-emerald-400", data: gainers, color: "text-emerald-400", prefix: "+" },
              { title: "Trending", icon: Flame, iconColor: "text-orange-400", data: trendingList, color: "text-primary", prefix: "" },
              { title: "Top Losers", icon: TrendingDown, iconColor: "text-red-400", data: losers, color: "text-red-400", prefix: "" },
            ].map(({ title, icon: Icon, iconColor, data, color, prefix }) => (
              <Card key={title} className="glass-card overflow-hidden">
                <div className="p-4 border-b border-border/50 bg-muted/20 flex items-center gap-2">
                  <Icon className={`h-4 w-4 ${iconColor}`} />
                  <h3 className="font-bold text-sm">{title}</h3>
                </div>
                <div className="p-2">
                  {loadingTrending
                    ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full mb-2" />)
                    : (data as any[]).slice(0, 5).map((coin: any, idx: number) => (
                      <Link key={coin.symbol} href={`/trade/${coin.symbol}`} className="flex justify-between items-center hover:bg-muted/40 p-3 rounded-lg transition-colors group">
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground font-mono w-4">{idx + 1}</span>
                          <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary border border-primary/20">
                            {(coin.symbol ?? "").replace("USDT", "").slice(0, 2)}
                          </div>
                          <div className="font-bold text-sm group-hover:text-primary transition-colors">{(coin.symbol ?? "").replace("USDT", "")}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-mono font-semibold">${formatPrice(coin.lastPrice)}</div>
                          <div className={`text-xs font-mono font-bold ${color}`}>{prefix}{formatChange(coin.priceChangePercent)}</div>
                        </div>
                      </Link>
                    ))
                  }
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Markets Table */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-black tracking-tight">Market Overview</h2>
              <p className="mt-2 text-muted-foreground text-sm">Real-time data across all spot pairs. Click to trade.</p>
            </div>
            <Link href="/markets"><Button variant="ghost" className="text-primary hover:text-primary/80">View All <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
          </div>
          <div className="glass-card rounded-xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/20 text-muted-foreground text-xs uppercase font-semibold border-b border-border/50 font-mono tracking-wider">
                  <tr>
                    <th className="px-6 py-4">#</th>
                    <th className="px-6 py-4">Asset</th>
                    <th className="px-6 py-4 text-right">Price</th>
                    <th className="px-6 py-4 text-right">24h Change</th>
                    <th className="px-6 py-4 text-right hidden md:table-cell">24h High</th>
                    <th className="px-6 py-4 text-right hidden md:table-cell">24h Low</th>
                    <th className="px-6 py-4 text-right hidden lg:table-cell">Volume</th>
                    <th className="px-6 py-4 text-right">Trade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {loadingTickers
                    ? Array.from({ length: 8 }).map((_, i) => (
                      <tr key={i}><td colSpan={8} className="px-6 py-4"><Skeleton className="h-8 w-full" /></td></tr>
                    ))
                    : topTickers.map((t, idx) => (
                      <tr key={t.symbol} className="hover:bg-muted/30 transition-colors group">
                        <td className="px-6 py-3.5 text-muted-foreground text-xs font-mono">{idx + 1}</td>
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-xs font-bold text-primary border border-primary/20">
                              {(t.symbol ?? "").replace("USDT", "").slice(0, 2)}
                            </div>
                            <div>
                              <div className="font-bold text-foreground group-hover:text-primary transition-colors">{(t.symbol ?? "").replace("USDT", "")}</div>
                              <div className="text-xs text-muted-foreground font-mono">USDT</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono font-semibold">${formatPrice(t.lastPrice)}</td>
                        <td className={`px-6 py-3.5 text-right font-mono font-bold ${getChangeClass(t.priceChangePercent)}`}>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs ${parseFloat(t.priceChangePercent) >= 0 ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
                            {formatChange(t.priceChangePercent)}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right text-muted-foreground font-mono hidden md:table-cell">${formatPrice(t.highPrice)}</td>
                        <td className="px-6 py-3.5 text-right text-muted-foreground font-mono hidden md:table-cell">${formatPrice(t.lowPrice)}</td>
                        <td className="px-6 py-3.5 text-right text-foreground font-mono hidden lg:table-cell">{formatVolume(t.volume)}</td>
                        <td className="px-6 py-3.5 text-right">
                          <Link href={`/trade/${t.symbol}`}>
                            <Button size="sm" variant="secondary" className="font-bold h-7 text-xs hover:bg-primary hover:text-primary-foreground transition-all">Trade</Button>
                          </Link>
                        </td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Why Zebvix */}
      <section className="py-24 border-t border-border/50 bg-muted/5">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Badge variant="outline" className="mb-4 text-primary border-primary/30 bg-primary/5">Why Zebvix</Badge>
            <h2 className="text-4xl font-black tracking-tight mb-4">Built for the demanding.</h2>
            <p className="text-lg text-muted-foreground">We stripped away noise to give you a clinical, uncompromising trading environment.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Activity, title: "Microsecond Matching", desc: "C++ core matching engine delivering 2.5M orders/sec with deterministic sub-2ms latency across all trading pairs." },
              { icon: Shield, title: "Cold Storage Security", desc: "100% of user assets held in air-gapped cold storage. HSM-backed withdrawal flows with multi-sig authorization." },
              { icon: ChartIcon, title: "Advanced Order Types", desc: "Limit, Market, Stop-Limit, OCO, TWAP, and Iceberg orders with full time-in-force support (GTC, IOC, FOK)." },
              { icon: Zap, title: "Direct Market Access", desc: "Colocated API access for HFT firms. FIX protocol and WebSocket feeds with 99.99% uptime SLA." },
              { icon: Coins, title: "Deep Liquidity", desc: "Aggregated order books ensuring minimal slippage even on multi-million dollar institutional block trades." },
              { icon: Award, title: "VIP Rewards", desc: "Volume-based fee discounts, priority support, and exclusive trading perks for high-frequency traders." },
              { icon: HeartHandshake, title: "Referral Program", desc: "Earn up to 30% commission on referred users' trading fees indefinitely. Real-time payout dashboard." },
              { icon: Globe, title: "Global Coverage", desc: "Available in 150+ countries with multi-language support and local fiat on/off ramps in major markets." },
              { icon: Cpu, title: "Pro Analytics", desc: "Built-in portfolio tracking, PnL analysis, trade history export, and tax reporting capabilities." },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="glass-card p-6 rounded-2xl flex flex-col items-start hover:bg-muted/20 transition-colors group border border-border/50">
                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-4 border border-primary/20 group-hover:scale-110 transition-transform">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold mb-2 tracking-tight">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <Badge variant="outline" className="mb-4 text-emerald-400 border-emerald-400/30 bg-emerald-400/5">Security First</Badge>
              <h2 className="text-4xl font-black tracking-tight mb-6">Your funds are our <span className="text-emerald-400">top priority</span></h2>
              <p className="text-muted-foreground mb-8 text-lg leading-relaxed">
                We've built security into every layer of Zebvix — from infrastructure to withdrawal flows — so you can focus on trading.
              </p>
              <div className="space-y-4">
                {[
                  { icon: Lock, title: "Cold Wallet Storage", desc: "100% of client funds stored offline in air-gapped vaults" },
                  { icon: Shield, title: "Multi-Sig Authorization", desc: "All withdrawals require multi-signature approval from geographically distributed keys" },
                  { icon: Cpu, title: "Real-time Monitoring", desc: "24/7 automated threat detection with instant account freeze on suspicious activity" },
                  { icon: CheckCircle2, title: "Annual Security Audits", desc: "Third-party security audits by leading cybersecurity firms every year" },
                ].map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="flex items-start gap-4 p-4 rounded-xl bg-muted/20 border border-border/50">
                    <div className="h-9 w-9 rounded-lg bg-emerald-400/10 flex items-center justify-center shrink-0">
                      <Icon className="h-4 w-4 text-emerald-400" />
                    </div>
                    <div>
                      <div className="font-bold text-sm">{title}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Uptime", value: "99.99%", color: "text-emerald-400" },
                { label: "Cold Storage", value: "100%", color: "text-blue-400" },
                { label: "Countries", value: "150+", color: "text-violet-400" },
                { label: "Users Trust", value: "2.4M+", color: "text-orange-400" },
              ].map(({ label, value, color }) => (
                <Card key={label} className="glass-card p-6 text-center">
                  <div className={`text-4xl font-black font-mono mb-2 ${color}`}>{value}</div>
                  <div className="text-sm text-muted-foreground font-medium">{label}</div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Fee Comparison */}
      <section className="py-20 border-t border-border/50 bg-muted/5">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-4 text-primary border-primary/30 bg-primary/5">Fee Comparison</Badge>
            <h2 className="text-3xl font-black tracking-tight">Industry-leading fees</h2>
            <p className="text-muted-foreground mt-2">We charge less so you keep more of your profits.</p>
          </div>
          <div className="max-w-3xl mx-auto">
            <div className="glass-card rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/30 border-b border-border/50">
                  <tr>
                    <th className="px-6 py-4 text-left font-semibold text-muted-foreground">Exchange</th>
                    <th className="px-6 py-4 text-center font-semibold text-muted-foreground">Maker Fee</th>
                    <th className="px-6 py-4 text-center font-semibold text-muted-foreground">Taker Fee</th>
                    <th className="px-6 py-4 text-center font-semibold text-muted-foreground">Withdrawal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {[
                    { name: "Zebvix", maker: "0.10%", taker: "0.10%", withdrawal: "Free", highlight: true },
                    { name: "Exchange A", maker: "0.10%", taker: "0.10%", withdrawal: "$5.00" },
                    { name: "Exchange B", maker: "0.16%", taker: "0.26%", withdrawal: "$10.00" },
                    { name: "Exchange C", maker: "0.20%", taker: "0.20%", withdrawal: "Variable" },
                  ].map(({ name, maker, taker, withdrawal, highlight }) => (
                    <tr key={name} className={highlight ? "bg-primary/5 border-l-2 border-l-primary" : "hover:bg-muted/10 transition-colors"}>
                      <td className="px-6 py-4 font-bold">{name} {highlight && <Badge className="ml-2 text-[10px] bg-primary/20 text-primary border-primary/30">Best</Badge>}</td>
                      <td className={`px-6 py-4 text-center font-mono font-bold ${highlight ? "text-emerald-400" : ""}`}>{maker}</td>
                      <td className={`px-6 py-4 text-center font-mono font-bold ${highlight ? "text-emerald-400" : ""}`}>{taker}</td>
                      <td className={`px-6 py-4 text-center font-mono ${highlight ? "text-emerald-400 font-bold" : "text-muted-foreground"}`}>{withdrawal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { label: "Registered Users", value: "2.4M+", icon: Users },
              { label: "Daily Trades", value: "18M+", icon: Activity },
              { label: "Trading Pairs", value: "500+", icon: Coins },
              { label: "Countries Served", value: "150+", icon: Globe },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="group">
                <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 border border-primary/20 group-hover:scale-110 transition-transform">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <div className="text-4xl font-black font-mono text-foreground mb-1">{value}</div>
                <div className="text-sm text-muted-foreground">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Download App */}
      <section className="py-20 border-t border-border/50 bg-muted/5">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <Badge variant="outline" className="mb-4 text-primary border-primary/30 bg-primary/5">Mobile App</Badge>
              <h2 className="text-4xl font-black tracking-tight mb-4">Trade anywhere, anytime</h2>
              <p className="text-muted-foreground mb-8 text-lg">Full trading functionality in your pocket. Real-time notifications, biometric login, and the complete Zebvix terminal on iOS and Android.</p>
              <div className="flex flex-wrap gap-4">
                <Link href="/download">
                  <Button size="lg" className="gap-3 h-14 px-6 bg-foreground text-background hover:bg-foreground/90">
                    <Smartphone className="h-5 w-5" />
                    <div className="text-left">
                      <div className="text-[10px] font-normal opacity-70">Download on</div>
                      <div className="text-sm font-bold">App Store</div>
                    </div>
                  </Button>
                </Link>
                <Link href="/download">
                  <Button size="lg" variant="outline" className="gap-3 h-14 px-6 border-border/50">
                    <Download className="h-5 w-5" />
                    <div className="text-left">
                      <div className="text-[10px] font-normal opacity-70">Get it on</div>
                      <div className="text-sm font-bold">Google Play</div>
                    </div>
                  </Button>
                </Link>
              </div>
              <p className="mt-4 text-xs text-muted-foreground flex items-center gap-1.5">
                <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" />
                4.8/5 rating · 500K+ downloads · iOS 14+ and Android 8+
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Lock, title: "Biometric Login", desc: "Face ID & fingerprint support" },
                { icon: Bell, title: "Push Alerts", desc: "Real-time price and order alerts" },
                { icon: Activity, title: "Full Terminal", desc: "Complete trading on mobile" },
                { icon: Shield, title: "Secure by Default", desc: "PIN + biometric protection" },
              ].map(({ icon: Icon, title, desc }) => (
                <Card key={title} className="glass-card p-5">
                  <Icon className="h-5 w-5 text-primary mb-3" />
                  <div className="font-bold text-sm mb-1">{title}</div>
                  <div className="text-xs text-muted-foreground">{desc}</div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Roadmap */}
      <section className="py-20 border-t border-border/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-4 text-primary border-primary/30 bg-primary/5">Product Roadmap</Badge>
            <h2 className="text-3xl font-black tracking-tight">Where we're headed</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {ROADMAP.map(({ q, items, done }) => (
              <Card key={q} className={`glass-card overflow-hidden ${done ? "border-emerald-500/30" : "border-primary/20"}`}>
                <div className={`p-4 border-b flex items-center justify-between ${done ? "border-emerald-500/20 bg-emerald-500/5" : "border-primary/20 bg-primary/5"}`}>
                  <span className="font-bold text-sm">{q}</span>
                  <Badge variant="outline" className={done ? "text-emerald-400 border-emerald-400/30 text-[10px]" : "text-primary border-primary/30 text-[10px]"}>
                    {done ? "Complete" : "Upcoming"}
                  </Badge>
                </div>
                <div className="p-4 space-y-2.5">
                  {items.map((item) => (
                    <div key={item} className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${done ? "text-emerald-400" : "text-muted-foreground/40"}`} />
                      <span className={done ? "text-foreground" : "text-muted-foreground"}>{item}</span>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 border-t border-border/50 bg-muted/5">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-4 text-primary border-primary/30 bg-primary/5">FAQ</Badge>
            <h2 className="text-3xl font-black tracking-tight">Frequently asked questions</h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((faq, i) => (
              <div key={i} className="glass-card rounded-xl overflow-hidden border border-border/50">
                <button className="w-full flex items-center justify-between p-5 text-left hover:bg-muted/20 transition-colors"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  <span className="font-bold text-sm pr-4">{faq.q}</span>
                  {openFaq === i ? <ChevronUp className="h-4 w-4 text-primary shrink-0" /> : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />}
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed border-t border-border/50 pt-4">{faq.a}</div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-8 text-center">
            <p className="text-muted-foreground text-sm mb-4">Still have questions?</p>
            <Link href="/support"><Button variant="outline" className="gap-2"><MessageCircle className="h-4 w-4" /> Contact Support</Button></Link>
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="py-20 border-t border-border/50">
        <div className="container mx-auto px-4 max-w-2xl text-center">
          <Mail className="h-10 w-10 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-black tracking-tight mb-2">Stay in the loop</h2>
          <p className="text-muted-foreground mb-8">Get market insights, new listings, and platform updates delivered to your inbox.</p>
          <div className="flex gap-3 max-w-md mx-auto">
            <Input type="email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 bg-muted/40 border-border/50" />
            <Button className="h-11 px-6 font-bold shrink-0">Subscribe</Button>
          </div>
          <p className="text-xs text-muted-foreground mt-3">No spam. Unsubscribe anytime.</p>
        </div>
      </section>

      {/* Blog Preview */}
      <section className="py-20 border-t border-border/50 bg-muted/5">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-10">
            <div>
              <Badge variant="outline" className="mb-2 text-primary border-primary/30 bg-primary/5 text-xs">Blog</Badge>
              <h2 className="text-2xl font-black tracking-tight">Latest insights</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { cat: "Market Analysis", title: "Bitcoin breaks $100K: What's next for crypto markets?", date: "Dec 15, 2024", read: "5 min" },
              { cat: "Trading Guide", title: "Mastering limit orders: Advanced strategies for pro traders", date: "Dec 12, 2024", read: "8 min" },
              { cat: "Security", title: "How Zebvix keeps your assets safe with cold storage vaults", date: "Dec 10, 2024", read: "4 min" },
            ].map(({ cat, title, date, read }) => (
              <Card key={title} className="glass-card overflow-hidden hover:border-primary/30 transition-colors group cursor-pointer">
                <div className="h-32 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border-b border-border/50 flex items-center justify-center">
                  <Newspaper className="h-10 w-10 text-primary/30" />
                </div>
                <div className="p-5">
                  <Badge variant="outline" className="text-[10px] mb-3 text-primary border-primary/30">{cat}</Badge>
                  <h3 className="font-bold text-sm leading-tight mb-3 group-hover:text-primary transition-colors">{title}</h3>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{date}</span><span>{read} read</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-32 border-t border-border/50 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[40rem] w-[40rem] rounded-full bg-primary/10 blur-[100px] pointer-events-none" />
        <div className="container relative mx-auto px-4 text-center max-w-3xl">
          <h2 className="text-5xl font-black tracking-tight mb-6">Ready to trade like a pro?</h2>
          <p className="text-xl mb-10 text-muted-foreground">Join 2.4 million traders who trust Zebvix with their digital assets.</p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link href="/auth/register">
              <Button size="lg" className="h-14 px-10 text-base font-bold w-full sm:w-auto shadow-lg shadow-primary/25">
                Create Free Account <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/markets">
              <Button size="lg" variant="outline" className="h-14 px-10 text-base font-bold w-full sm:w-auto bg-background/50 backdrop-blur">
                <BarChart2 className="mr-2 h-5 w-5" /> Browse Markets
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </UserLayout>
  );
}
