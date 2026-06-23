import { useState, useMemo } from "react";
import { UserLayout } from "@/components/layout/UserLayout";
import { useListTickers, useGetTrendingCoins } from "@workspace/api-client-react";
import { formatPrice, formatChange, formatVolume, getChangeClass } from "@/lib/format";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Search, Star, TrendingUp, TrendingDown, Flame, Volume2, Sparkles, ChevronUp, ChevronDown } from "lucide-react";

type SortKey = "symbol" | "lastPrice" | "priceChangePercent" | "volume";
type Category = "all" | "favorites" | "gainers" | "losers" | "trending" | "new";

const DEMO_FAVORITES = new Set(["BTCUSDT", "ETHUSDT", "SOLUSDT"]);

export default function MarketsPage() {
  const { data: tickers, isLoading } = useListTickers({ query: { refetchInterval: 5000 } as any });
  const { data: trending } = useGetTrendingCoins();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Category>("all");
  const [sortKey, setSortKey] = useState<SortKey>("volume");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [favorites, setFavorites] = useState<Set<string>>(DEMO_FAVORITES);

  const gainers = (trending as any)?.topGainers?.map((t: any) => t.symbol) ?? [];
  const losersList = (trending as any)?.topLosers?.map((t: any) => t.symbol) ?? [];
  const trendingSymbols = (trending as any)?.trending?.map((t: any) => t.symbol) ?? [];

  const filtered = useMemo(() => {
    let list = Array.isArray(tickers) ? [...tickers] : [];

    if (category === "favorites") list = list.filter(t => favorites.has(t.symbol ?? ""));
    else if (category === "gainers") list = list.filter(t => gainers.includes(t.symbol));
    else if (category === "losers") list = list.filter(t => losersList.includes(t.symbol));
    else if (category === "trending") list = list.filter(t => trendingSymbols.includes(t.symbol));
    else if (category === "new") list = list.slice(-5);

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(t => (t.symbol ?? "").toLowerCase().includes(q));
    }

    list.sort((a, b) => {
      let av = 0, bv = 0;
      if (sortKey === "symbol") return sortDir === "asc"
        ? (a.symbol ?? "").localeCompare(b.symbol ?? "")
        : (b.symbol ?? "").localeCompare(a.symbol ?? "");
      if (sortKey === "lastPrice") { av = parseFloat(a.lastPrice ?? "0"); bv = parseFloat(b.lastPrice ?? "0"); }
      if (sortKey === "priceChangePercent") { av = parseFloat(a.priceChangePercent ?? "0"); bv = parseFloat(b.priceChangePercent ?? "0"); }
      if (sortKey === "volume") { av = parseFloat(a.volume ?? "0"); bv = parseFloat(b.volume ?? "0"); }
      return sortDir === "asc" ? av - bv : bv - av;
    });

    return list;
  }, [tickers, search, category, sortKey, sortDir, favorites, gainers, losersList, trendingSymbols]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  }

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <ChevronUp className="h-3 w-3 opacity-30" />;
    return sortDir === "asc" ? <ChevronUp className="h-3 w-3 text-primary" /> : <ChevronDown className="h-3 w-3 text-primary" />;
  }

  const CATEGORIES: { key: Category; label: string; icon: any }[] = [
    { key: "all", label: "All Markets", icon: Sparkles },
    { key: "favorites", label: "Favorites", icon: Star },
    { key: "gainers", label: "Top Gainers", icon: TrendingUp },
    { key: "losers", label: "Top Losers", icon: TrendingDown },
    { key: "trending", label: "Trending", icon: Flame },
    { key: "new", label: "New Listings", icon: Volume2 },
  ];

  return (
    <UserLayout>
      <div className="container mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-black tracking-tight mb-1">Markets</h1>
          <p className="text-muted-foreground text-sm">Real-time prices across all spot trading pairs</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Pairs", value: (Array.isArray(tickers) ? tickers.length : 0).toString(), icon: Sparkles },
            { label: "24h Gainers", value: gainers.length.toString(), icon: TrendingUp, color: "text-emerald-400" },
            { label: "24h Losers", value: losersList.length.toString(), icon: TrendingDown, color: "text-red-400" },
            { label: "Trending", value: trendingSymbols.length.toString(), icon: Flame, color: "text-orange-400" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="glass-card rounded-xl p-4 border border-border/50">
              <div className="flex items-center gap-2 mb-1">
                <Icon className={`h-4 w-4 ${color ?? "text-primary"}`} />
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
              <div className="text-2xl font-black font-mono">{value}</div>
            </div>
          ))}
        </div>

        {/* Filters row */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search markets..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 bg-muted/40 border-border/50 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setCategory(key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                  category === key
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted/30 text-muted-foreground border-border/50 hover:text-foreground hover:border-border"
                }`}>
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="glass-card rounded-xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/20 text-muted-foreground text-xs uppercase font-semibold border-b border-border/50">
                <tr>
                  <th className="px-4 py-3 w-8"></th>
                  <th className="px-4 py-3 w-8 font-mono">#</th>
                  <th className="px-4 py-3 cursor-pointer hover:text-foreground" onClick={() => toggleSort("symbol")}>
                    <span className="flex items-center gap-1">Asset <SortIcon k="symbol" /></span>
                  </th>
                  <th className="px-4 py-3 text-right cursor-pointer hover:text-foreground" onClick={() => toggleSort("lastPrice")}>
                    <span className="flex items-center justify-end gap-1">Price <SortIcon k="lastPrice" /></span>
                  </th>
                  <th className="px-4 py-3 text-right cursor-pointer hover:text-foreground" onClick={() => toggleSort("priceChangePercent")}>
                    <span className="flex items-center justify-end gap-1">24h % <SortIcon k="priceChangePercent" /></span>
                  </th>
                  <th className="px-4 py-3 text-right hidden md:table-cell">24h High</th>
                  <th className="px-4 py-3 text-right hidden md:table-cell">24h Low</th>
                  <th className="px-4 py-3 text-right cursor-pointer hover:text-foreground hidden lg:table-cell" onClick={() => toggleSort("volume")}>
                    <span className="flex items-center justify-end gap-1">Volume <SortIcon k="volume" /></span>
                  </th>
                  <th className="px-4 py-3 text-right">Trade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {isLoading
                  ? Array.from({ length: 12 }).map((_, i) => (
                    <tr key={i}><td colSpan={9} className="px-4 py-3"><Skeleton className="h-7 w-full" /></td></tr>
                  ))
                  : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-16 text-center text-muted-foreground">
                        <Search className="h-8 w-8 mx-auto mb-3 opacity-30" />
                        <p className="text-sm">No markets found{search ? ` for "${search}"` : ""}</p>
                      </td>
                    </tr>
                  )
                  : filtered.map((t, idx) => {
                    const isFav = favorites.has(t.symbol ?? "");
                    const change = parseFloat(t.priceChangePercent ?? "0");
                    return (
                      <tr key={t.symbol} className="hover:bg-muted/30 transition-colors group">
                        <td className="px-4 py-3">
                          <button
                            onClick={() => setFavorites(prev => {
                              const next = new Set(prev);
                              isFav ? next.delete(t.symbol ?? "") : next.add(t.symbol ?? "");
                              return next;
                            })}
                            className="text-muted-foreground hover:text-yellow-400 transition-colors">
                            <Star className={`h-3.5 w-3.5 ${isFav ? "text-yellow-400 fill-yellow-400" : ""}`} />
                          </button>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs font-mono">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-xs font-bold text-primary border border-primary/20 shrink-0">
                              {(t.symbol ?? "").replace("USDT", "").slice(0, 2)}
                            </div>
                            <div>
                              <div className="font-bold text-foreground group-hover:text-primary transition-colors">
                                {(t.symbol ?? "").replace("USDT", "")}
                                {gainers.includes(t.symbol) && <Badge className="ml-1.5 text-[9px] px-1 py-0 bg-emerald-500/10 text-emerald-400 border-emerald-500/20">HOT</Badge>}
                              </div>
                              <div className="text-[10px] text-muted-foreground font-mono">USDT</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold">${formatPrice(t.lastPrice)}</td>
                        <td className={`px-4 py-3 text-right font-mono font-bold ${getChangeClass(t.priceChangePercent)}`}>
                          <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-xs ${change >= 0 ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
                            {change >= 0 ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
                            {formatChange(t.priceChangePercent)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-muted-foreground font-mono text-xs hidden md:table-cell">${formatPrice(t.highPrice)}</td>
                        <td className="px-4 py-3 text-right text-muted-foreground font-mono text-xs hidden md:table-cell">${formatPrice(t.lowPrice)}</td>
                        <td className="px-4 py-3 text-right text-foreground font-mono text-xs hidden lg:table-cell">{formatVolume(t.volume)}</td>
                        <td className="px-4 py-3 text-right">
                          <Link href={`/trade/${t.symbol}`}>
                            <Button size="sm" className="font-bold h-7 text-xs px-3 hover:shadow-sm transition-all">Trade</Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                }
              </tbody>
            </table>
          </div>
          {!isLoading && (
            <div className="px-4 py-3 border-t border-border/50 text-xs text-muted-foreground text-right">
              Showing {filtered.length} of {Array.isArray(tickers) ? tickers.length : 0} markets · Prices refresh every 5s
            </div>
          )}
        </div>
      </div>
    </UserLayout>
  );
}
