import { useState, useMemo, useCallback } from "react";
import { Link } from "wouter";
import { useListTickers } from "@workspace/api-client-react";
import { formatPrice, formatChange, getChangeClass } from "@/lib/format";
import { useTradeStore } from "@/hooks/useTradeStore";
import { Star, Search, TrendingUp, Flame, BarChart2, Clock, Zap, X } from "lucide-react";

type Category = "all" | "favorites" | "recent" | "trending" | "volume" | "new";

const CATEGORY_TABS: { key: Category; label: string; icon: React.FC<any> }[] = [
  { key: "all", label: "All", icon: BarChart2 },
  { key: "favorites", label: "Fav", icon: Star },
  { key: "recent", label: "Recent", icon: Clock },
  { key: "trending", label: "Hot", icon: Flame },
  { key: "volume", label: "Vol", icon: TrendingUp },
  { key: "new", label: "New", icon: Zap },
];

interface Props {
  currentSymbol: string;
  onClose?: () => void;
}

export function MarketSelector({ currentSymbol, onClose }: Props) {
  const { data: tickers } = useListTickers({ query: { refetchInterval: 5000 } as any });
  const { favorites, recentlyViewed, toggleFavorite } = useTradeStore();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Category>("all");

  const allTickers = Array.isArray(tickers) ? tickers : [];

  const sorted = useMemo(() => {
    let list = [...allTickers];

    if (category === "favorites") list = list.filter((t) => favorites.includes(t.symbol ?? ""));
    else if (category === "recent") {
      const order = recentlyViewed;
      list = order
        .map((sym) => allTickers.find((t) => t.symbol === sym))
        .filter(Boolean) as typeof allTickers;
    } else if (category === "trending") {
      list = list
        .filter((t) => parseFloat(t.priceChangePercent ?? "0") > 0)
        .sort((a, b) => parseFloat(b.priceChangePercent ?? "0") - parseFloat(a.priceChangePercent ?? "0"))
        .slice(0, 20);
    } else if (category === "volume") {
      list = [...list].sort((a, b) => parseFloat(b.volume ?? "0") - parseFloat(a.volume ?? "0")).slice(0, 20);
    } else if (category === "new") {
      list = list.slice(-8);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (t) =>
          (t.symbol ?? "").toLowerCase().includes(q) ||
          (t.symbol ?? "").replace("USDT", "").toLowerCase().includes(q)
      );
    }

    return list;
  }, [allTickers, category, search, favorites, recentlyViewed]);

  const handleFavorite = useCallback(
    (e: React.MouseEvent, sym: string) => {
      e.preventDefault();
      e.stopPropagation();
      toggleFavorite(sym);
    },
    [toggleFavorite]
  );

  return (
    <div className="flex flex-col h-full bg-card/20 border-r border-border/50 overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border/50 shrink-0">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pairs…"
            className="w-full pl-7 pr-3 py-1.5 text-xs bg-muted/40 border border-border/50 rounded-lg focus:outline-none focus:border-primary/50 focus:bg-muted/60 transition-all text-foreground placeholder:text-muted-foreground/60"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2">
              <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
            </button>
          )}
        </div>
        {onClose && (
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex border-b border-border/50 shrink-0 bg-muted/5 overflow-x-auto scrollbar-hide">
        {CATEGORY_TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setCategory(key)}
            className={`flex items-center gap-1 px-3 py-2 text-[10px] font-bold whitespace-nowrap transition-all border-b-2 ${
              category === key
                ? "border-primary text-primary bg-primary/5"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/20"
            }`}
          >
            <Icon className="h-3 w-3" /> {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 text-[9px] font-semibold text-muted-foreground/60 uppercase tracking-wider px-3 py-1.5 border-b border-border/30 shrink-0">
        <span>Pair</span>
        <span className="text-right">Price</span>
        <span className="text-right">24h %</span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {sorted.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
            <Search className="h-6 w-6 mb-2 opacity-30" />
            <p className="text-xs">No markets found</p>
          </div>
        )}
        {sorted.map((t) => {
          const sym = t.symbol ?? "";
          const base = sym.replace("USDT", "");
          const isFav = favorites.includes(sym);
          const isCurrent = sym === currentSymbol;
          const change = parseFloat(t.priceChangePercent ?? "0");

          return (
            <Link key={sym} href={`/trade/${sym}`} onClick={() => useTradeStore.getState().addRecentlyViewed(sym)}>
              <div
                className={`group flex items-center px-3 py-2 hover:bg-muted/20 transition-all cursor-pointer ${
                  isCurrent ? "bg-primary/8 border-l-2 border-primary" : "border-l-2 border-transparent"
                }`}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <button
                    onClick={(e) => handleFavorite(e, sym)}
                    className={`shrink-0 transition-all ${isFav ? "text-amber-400" : "text-muted-foreground/20 group-hover:text-muted-foreground/50"}`}
                  >
                    <Star className={`h-3 w-3 ${isFav ? "fill-amber-400" : ""}`} />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1">
                      <span className="text-xs font-bold text-foreground">{base}</span>
                      <span className="text-[9px] text-muted-foreground">/USDT</span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <div className="text-[10px] font-mono font-semibold text-foreground tabular-nums">
                    {formatPrice(t.lastPrice, parseFloat(t.lastPrice ?? "0") < 1 ? 4 : 2)}
                  </div>
                  <div
                    className={`text-[9px] font-bold px-1 rounded-sm ${
                      change >= 0 ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    {formatChange(t.priceChangePercent)}
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
