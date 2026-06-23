import { useState, useEffect, useCallback, useMemo, memo, useRef } from "react";
import { useParams, Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import {
  useGetTicker, useGetOrderBook, useGetRecentTrades, useListPairs,
  useListOpenOrders, useListOrderHistory, useListTradeHistory,
  usePlaceOrder, useCancelOrder, useGetWalletBalances, useListTickers,
  getListOpenOrdersQueryKey, getGetWalletBalancesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatPrice, formatChange, getChangeClass, formatDate, formatVolume } from "@/lib/format";
import { useTradeStore } from "@/hooks/useTradeStore";
import { useTradeWebSocket } from "@/hooks/useTradeWebSocket";
import { MarketSelector } from "@/components/trade/MarketSelector";
import { DepthChart } from "@/components/trade/DepthChart";
import { PriceAlertsDialog } from "@/components/trade/PriceAlerts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  X, TrendingUp, TrendingDown, Maximize2, Minimize2, BarChart2,
  BookOpen, History, Wallet, RefreshCw, Star, Info, ChevronRight,
  ChevronLeft, Download, Search, Wifi, WifiOff, ArrowUpDown,
  LineChart, CandlestickChart, Activity, Settings2, LayoutGrid,
} from "lucide-react";

// ─── TYPES ───────────────────────────────────────────────────────────────────

type Timeframe = "1m" | "5m" | "15m" | "30m" | "1h" | "4h" | "1d" | "1w";
type OrderMode = "limit" | "market" | "stop" | "stop_limit";

// ─── MINI CANDLESTICK CHART ───────────────────────────────────────────────────

interface Candle { o: number; h: number; l: number; c: number; v: number; t: number }

function generateCandles(basePrice: number, count: number, seed = 42): Candle[] {
  let price = basePrice;
  const candles: Candle[] = [];
  let r = seed;
  const rng = () => { r = (r * 1664525 + 1013904223) & 0xffffffff; return (r >>> 0) / 0xffffffff; };
  for (let i = 0; i < count; i++) {
    const change = (rng() - 0.49) * price * 0.008;
    const o = price;
    const c = price + change;
    const swing = Math.abs(change) * (1 + rng() * 2);
    const h = Math.max(o, c) + rng() * swing;
    const l = Math.min(o, c) - rng() * swing;
    const v = 100 + rng() * 9900;
    candles.push({ o, h, l, c, v, t: Date.now() - (count - i) * 3600000 });
    price = c;
  }
  return candles;
}

const TradingChart = memo(function TradingChart({
  symbol, ticker, timeframe, onTimeframeChange,
}: {
  symbol: string; ticker: any; timeframe: Timeframe; onTimeframeChange: (tf: Timeframe) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dim, setDim] = useState({ w: 800, h: 300 });
  const [hoveredCandle, setHoveredCandle] = useState<Candle | null>(null);
  const [hoverX, setHoverX] = useState(0);
  const [chartType, setChartType] = useState<"candle" | "line">("candle");
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((e) => {
      const rect = e[0].contentRect;
      setDim({ w: rect.width, h: rect.height });
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const lastPrice = parseFloat(ticker?.lastPrice ?? "50000");
  const isPositive = parseFloat(ticker?.priceChangePercent ?? "0") >= 0;
  const color = isPositive ? "#10b981" : "#ef4444";
  const seed = useMemo(() => symbol.charCodeAt(0) + symbol.charCodeAt(1) * 7, [symbol]);
  const candles = useMemo(() => generateCandles(lastPrice * 0.985, 60, seed), [lastPrice, seed]);
  const last = candles[candles.length - 1]!;
  candles[candles.length - 1] = { ...last, c: lastPrice, h: Math.max(last.h, lastPrice), l: Math.min(last.l, lastPrice) };

  const W = dim.w, H = dim.h;
  const PAD = { t: 16, b: 28, l: 8, r: 56 };
  const iW = W - PAD.l - PAD.r, iH = H - PAD.t - PAD.b;

  const allH = candles.map((c) => c.h), allL = candles.map((c) => c.l);
  const maxH = Math.max(...allH), minL = Math.min(...allL);
  const range = maxH - minL || 1;
  const toX = (i: number) => PAD.l + (i / (candles.length - 1)) * iW;
  const toY = (p: number) => PAD.t + iH - ((p - minL) / range) * iH;

  const linePath = candles.map((c, i) => `${i === 0 ? "M" : "L"}${toX(i)},${toY(c.c)}`).join(" ");
  const fillPath = linePath + ` L${toX(candles.length - 1)},${PAD.t + iH} L${toX(0)},${PAD.t + iH} Z`;

  const priceLabels: { price: number; y: number }[] = [0, 0.25, 0.5, 0.75, 1].map((p) => ({
    price: minL + p * range,
    y: toY(minL + p * range),
  }));

  const timeLabels = [0, Math.floor(candles.length / 4), Math.floor(candles.length / 2), Math.floor(candles.length * 3 / 4), candles.length - 1];

  const TIMEFRAMES: Timeframe[] = ["1m", "5m", "15m", "30m", "1h", "4h", "1d", "1w"];

  function handleMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left - PAD.l;
    const idx = Math.round((mx / iW) * (candles.length - 1));
    const ci = Math.max(0, Math.min(candles.length - 1, idx));
    setHoveredCandle(candles[ci]!);
    setHoverX(toX(ci));
  }

  return (
    <div className={`relative flex flex-col bg-background/50 ${fullscreen ? "fixed inset-0 z-50 bg-background" : "flex-1"}`}>
      <div className="flex items-center gap-1 px-3 py-2 border-b border-border/40 bg-muted/5 shrink-0 overflow-x-auto scrollbar-hide">
        <div className="flex gap-0.5 mr-2">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => onTimeframeChange(tf)}
              className={`px-2 py-1 text-[10px] font-bold rounded transition-all ${
                timeframe === tf ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
              }`}
            >{tf}</button>
          ))}
        </div>

        <div className="h-4 w-px bg-border/50 mx-1" />

        <div className="flex gap-0.5">
          <button onClick={() => setChartType("candle")} title="Candlestick" className={`p-1.5 rounded transition-all ${chartType === "candle" ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
            <CandlestickChart className="h-3 w-3" />
          </button>
          <button onClick={() => setChartType("line")} title="Line" className={`p-1.5 rounded transition-all ${chartType === "line" ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
            <LineChart className="h-3 w-3" />
          </button>
        </div>

        {hoveredCandle && (
          <div className="ml-3 flex items-center gap-3 text-[10px] font-mono shrink-0">
            <span className="text-muted-foreground">O:<span className="text-foreground ml-0.5">{formatPrice(hoveredCandle.o)}</span></span>
            <span className="text-muted-foreground">H:<span className="text-emerald-400 ml-0.5">{formatPrice(hoveredCandle.h)}</span></span>
            <span className="text-muted-foreground">L:<span className="text-red-400 ml-0.5">{formatPrice(hoveredCandle.l)}</span></span>
            <span className="text-muted-foreground">C:<span className={`ml-0.5 ${hoveredCandle.c >= hoveredCandle.o ? "text-emerald-400" : "text-red-400"}`}>{formatPrice(hoveredCandle.c)}</span></span>
          </div>
        )}

        <div className="ml-auto flex items-center gap-1">
          <button onClick={() => setFullscreen(!fullscreen)} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-all">
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      <div ref={containerRef} className="flex-1 relative overflow-hidden min-h-[200px]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="absolute inset-0 w-full h-full"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredCandle(null)}
        >
          <defs>
            <linearGradient id={`cg-${symbol}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.18} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>

          {priceLabels.map(({ y }, i) => (
            <line key={i} x1={PAD.l} y1={y} x2={W - PAD.r} y2={y} stroke="rgba(255,255,255,0.04)" strokeWidth={1} />
          ))}

          {chartType === "line" ? (
            <>
              <path d={fillPath} fill={`url(#cg-${symbol})`} />
              <path d={linePath} stroke={color} strokeWidth={1.5} fill="none" strokeLinejoin="round" />
            </>
          ) : (
            candles.map((c, i) => {
              const x = toX(i);
              const cw = Math.max(1.5, iW / candles.length * 0.65);
              const isBull = c.c >= c.o;
              const clr = isBull ? "#10b981" : "#ef4444";
              const yH = toY(c.h), yL = toY(c.l);
              const yO = toY(c.o), yC = toY(c.c);
              const bodyY = Math.min(yO, yC), bodyH = Math.max(1, Math.abs(yO - yC));
              return (
                <g key={i}>
                  <line x1={x} y1={yH} x2={x} y2={yL} stroke={clr} strokeWidth={0.8} opacity={0.7} />
                  <rect x={x - cw / 2} y={bodyY} width={cw} height={bodyH} fill={clr} opacity={0.85} rx={0.5} />
                </g>
              );
            })
          )}

          {priceLabels.map(({ price, y }, i) => (
            <text key={i} x={W - PAD.r + 4} y={y + 3.5} fontSize={8} fill="rgba(148,163,184,0.7)" fontFamily="monospace">
              {price.toFixed(0)}
            </text>
          ))}

          {hoveredCandle && (
            <>
              <line x1={hoverX} y1={PAD.t} x2={hoverX} y2={PAD.t + iH} stroke="rgba(255,255,255,0.25)" strokeWidth={1} strokeDasharray="3,2" />
              <line x1={PAD.l} y1={toY(hoveredCandle.c)} x2={W - PAD.r} y2={toY(hoveredCandle.c)} stroke="rgba(255,255,255,0.15)" strokeWidth={1} strokeDasharray="2,3" />
            </>
          )}

          <line x1={PAD.l} y1={toY(lastPrice)} x2={W - PAD.r} y2={toY(lastPrice)} stroke={color} strokeWidth={0.8} strokeDasharray="4,3" opacity={0.6} />
          <rect x={W - PAD.r} y={toY(lastPrice) - 7} width={PAD.r - 2} height={14} fill={color} opacity={0.15} rx={2} />
          <text x={W - PAD.r + 3} y={toY(lastPrice) + 3.5} fontSize={9} fill={color} fontFamily="monospace" fontWeight="bold">
            {lastPrice.toFixed(1)}
          </text>
        </svg>
      </div>
    </div>
  );
});

// ─── ORDER BOOK ───────────────────────────────────────────────────────────────

const OrderBook = memo(function OrderBook({
  symbol, wsBook, restBook, ticker, onPriceClick,
}: {
  symbol: string;
  wsBook: any;
  restBook: any;
  ticker: any;
  onPriceClick?: (price: string) => void;
}) {
  const { obPrecision, obAggregation, setObPrecision } = useTradeStore();
  const [rows, setRows] = useState(14);

  const rawBook = wsBook ?? restBook;
  const bids: [string, string][] = (rawBook as any)?.bids ?? [];
  const asks: [string, string][] = (rawBook as any)?.asks ?? [];

  const aggregateEntries = (entries: [string, string][], agg: number): [string, string][] => {
    if (agg === 0) return entries;
    const map = new Map<number, number>();
    entries.forEach(([p, q]) => {
      const rounded = Math.floor(parseFloat(p) / agg) * agg;
      map.set(rounded, (map.get(rounded) ?? 0) + parseFloat(q));
    });
    return Array.from(map.entries()).map(([p, q]) => [p.toFixed(obPrecision), q.toFixed(4)]);
  };

  const aggBids = aggregateEntries(bids, obAggregation);
  const aggAsks = aggregateEntries(asks, obAggregation);
  const maxBidQty = Math.max(...aggBids.slice(0, rows).map(([, q]) => parseFloat(q)), 0.001);
  const maxAskQty = Math.max(...aggAsks.slice(0, rows).map(([, q]) => parseFloat(q)), 0.001);

  const spread = aggAsks[0] && aggBids[0]
    ? (parseFloat(aggAsks[0][0]) - parseFloat(aggBids[0][0])).toFixed(obPrecision)
    : "—";
  const spreadPct = aggAsks[0] && aggBids[0] && parseFloat(aggBids[0][0]) > 0
    ? ((parseFloat(aggAsks[0][0]) - parseFloat(aggBids[0][0])) / parseFloat(aggBids[0][0]) * 100).toFixed(3)
    : "—";

  const isPositive = parseFloat(ticker?.priceChangePercent ?? "0") >= 0;

  return (
    <div className="flex flex-col h-full text-[11px] font-mono select-none">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border/40 shrink-0">
        <div className="flex items-center gap-1">
          {[1, 2, 3].map((p) => (
            <button key={p} onClick={() => setObPrecision(p)}
              className={`text-[9px] px-1.5 py-0.5 rounded border font-bold transition-all ${obPrecision === p ? "bg-primary/20 text-primary border-primary/30" : "border-border/40 text-muted-foreground hover:text-foreground"}`}>
              {p}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          {[10, 14, 20].map((r) => (
            <button key={r} onClick={() => setRows(r)}
              className={`text-[9px] px-1.5 py-0.5 rounded border font-bold transition-all ${rows === r ? "bg-muted text-foreground border-border/60" : "border-border/40 text-muted-foreground hover:text-foreground"}`}>
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 text-[9px] font-semibold text-muted-foreground/60 uppercase tracking-wider px-3 py-1 border-b border-border/30 shrink-0">
        <span>Price</span><span className="text-center">Qty</span><span className="text-right">Total</span>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-hidden flex flex-col justify-end">
          {!aggAsks.length ? (
            <div className="py-4 text-center text-muted-foreground text-[10px]">Loading…</div>
          ) : (
            [...aggAsks].reverse().slice(0, rows).map(([price, qty], i) => {
              const total = parseFloat(price) * parseFloat(qty);
              const pct = (parseFloat(qty) / maxAskQty) * 100;
              return (
                <div key={`ask-${i}`}
                  onClick={() => onPriceClick?.(price)}
                  className="relative grid grid-cols-3 px-3 py-[2.5px] hover:bg-red-500/5 cursor-pointer group">
                  <div className="absolute inset-y-0 right-0 bg-red-500/6 transition-all duration-300" style={{ width: `${pct}%` }} />
                  <span className="text-red-400 relative z-10 group-hover:text-red-300">{parseFloat(price).toFixed(obPrecision)}</span>
                  <span className="text-center text-muted-foreground relative z-10">{parseFloat(qty).toFixed(4)}</span>
                  <span className="text-right text-muted-foreground/60 relative z-10">{formatPrice(total, 0)}</span>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between px-3 py-1.5 border-y border-border/40 bg-muted/10 shrink-0">
          <span className={`text-sm font-black tabular-nums ${isPositive ? "text-emerald-400" : "text-red-400"}`}>
            {formatPrice(ticker?.lastPrice, obPrecision)}
          </span>
          <div className="text-right">
            <div className="text-[9px] text-muted-foreground">Spread</div>
            <div className="text-[10px] font-bold text-foreground">{spread} <span className="text-muted-foreground font-normal">({spreadPct}%)</span></div>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          {!aggBids.length ? (
            <div className="py-4 text-center text-muted-foreground text-[10px]">Loading…</div>
          ) : (
            aggBids.slice(0, rows).map(([price, qty], i) => {
              const total = parseFloat(price) * parseFloat(qty);
              const pct = (parseFloat(qty) / maxBidQty) * 100;
              return (
                <div key={`bid-${i}`}
                  onClick={() => onPriceClick?.(price)}
                  className="relative grid grid-cols-3 px-3 py-[2.5px] hover:bg-emerald-500/5 cursor-pointer group">
                  <div className="absolute inset-y-0 right-0 bg-emerald-500/6 transition-all duration-300" style={{ width: `${pct}%` }} />
                  <span className="text-emerald-400 relative z-10 group-hover:text-emerald-300">{parseFloat(price).toFixed(obPrecision)}</span>
                  <span className="text-center text-muted-foreground relative z-10">{parseFloat(qty).toFixed(4)}</span>
                  <span className="text-right text-muted-foreground/60 relative z-10">{formatPrice(total, 0)}</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
});

// ─── RECENT TRADES ────────────────────────────────────────────────────────────

const RecentTrades = memo(function RecentTrades({
  wsTrades, restTrades,
}: {
  wsTrades: any[];
  restTrades: any[];
}) {
  const merged = useMemo(() => {
    const list = wsTrades.length ? wsTrades : (Array.isArray(restTrades) ? restTrades : []);
    return list.slice(0, 50);
  }, [wsTrades, restTrades]);

  return (
    <div className="flex flex-col h-full text-[11px] font-mono">
      <div className="grid grid-cols-3 text-[9px] font-semibold text-muted-foreground/60 uppercase tracking-wider px-3 py-1.5 border-b border-border/30 shrink-0">
        <span>Price</span><span className="text-center">Amount</span><span className="text-right">Time</span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {merged.map((t: any, i) => (
          <div key={t.id ?? i} className="grid grid-cols-3 px-3 py-[2.5px] hover:bg-muted/10 transition-colors">
            <span className={t.side === "buy" ? "text-emerald-400" : "text-red-400"}>
              {parseFloat(t.price ?? "0").toFixed(2)}
            </span>
            <span className="text-center text-muted-foreground">{parseFloat(t.quantity ?? "0").toFixed(4)}</span>
            <span className="text-right text-muted-foreground/60">
              {t.executedAt ? new Date(t.executedAt).toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
});

// ─── ORDER FORM ───────────────────────────────────────────────────────────────

function OrderForm({
  symbol, ticker, onPriceFill,
}: {
  symbol: string; ticker: any; onPriceFill?: (handler: (p: string) => void) => void;
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [orderType, setOrderType] = useState<OrderMode>("limit");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [stopPrice, setStopPrice] = useState("");
  const [tif, setTif] = useState("GTC");
  const [qtyPct, setQtyPct] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<any>(null);

  const { data: wallet } = useGetWalletBalances({ query: { enabled: !!user } as any });
  const placeOrder = usePlaceOrder({
    mutation: {
      onSuccess: () => {
        toast({ title: "✓ Order placed", description: `${side.toUpperCase()} ${quantity} ${baseCoin}` });
        setQuantity(""); setQtyPct(0); setConfirmOpen(false);
        qc.invalidateQueries({ queryKey: getListOpenOrdersQueryKey() });
        qc.invalidateQueries({ queryKey: getGetWalletBalancesQueryKey() });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Order failed", description: err?.data?.message ?? "Failed to place order" });
        setConfirmOpen(false);
      },
    },
  });

  const baseCoin = symbol.replace("USDT", "");
  const spotBalance = (wallet as any)?.spot ?? [];
  const quoteBalance = parseFloat(spotBalance.find((b: any) => b.coin === "USDT")?.available ?? "0");
  const baseBalance = parseFloat(spotBalance.find((b: any) => b.coin === baseCoin)?.available ?? "0");
  const effectivePrice = parseFloat(price || ticker?.lastPrice || "0");
  const total = effectivePrice * parseFloat(quantity || "0");
  const fee = total * 0.001;
  const isBuy = side === "buy";

  const handleQtySlider = useCallback((pct: number) => {
    setQtyPct(pct);
    const maxQty = isBuy ? quoteBalance / Math.max(effectivePrice, 0.0001) : baseBalance;
    setQuantity((maxQty * pct / 100).toFixed(6));
  }, [isBuy, quoteBalance, baseBalance, effectivePrice]);

  const handleSubmit = useCallback(() => {
    if (!user) { toast({ variant: "destructive", title: "Login to trade" }); return; }
    if (!quantity || parseFloat(quantity) <= 0) { toast({ variant: "destructive", title: "Enter amount" }); return; }
    if (orderType !== "market" && (!price || parseFloat(price) <= 0)) { toast({ variant: "destructive", title: "Enter price" }); return; }
    placeOrder.mutate({
      data: {
        symbol, side, type: orderType === "stop" ? "stop_limit" : orderType,
        quantity, price: orderType === "market" ? undefined : price || undefined,
        timeInForce: tif as any,
      },
    });
  }, [user, quantity, price, orderType, side, symbol, tif, placeOrder, toast]);

  const ORDER_TYPES = [
    { value: "limit" as const, label: "Limit" },
    { value: "market" as const, label: "Market" },
    { value: "stop" as const, label: "Stop" },
    { value: "stop_limit" as const, label: "Stop Limit" },
  ];

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="flex rounded-none overflow-hidden border-b border-border/50 shrink-0">
        <button onClick={() => setSide("buy")}
          className={`flex-1 py-3 text-xs font-black tracking-wide transition-all flex items-center justify-center gap-1.5 ${
            isBuy ? "bg-emerald-500/15 text-emerald-400 border-b-2 border-emerald-500" : "text-muted-foreground hover:bg-muted/20 border-b-2 border-transparent"
          }`}>
          <TrendingUp className="h-3.5 w-3.5" /> BUY
        </button>
        <button onClick={() => setSide("sell")}
          className={`flex-1 py-3 text-xs font-black tracking-wide transition-all flex items-center justify-center gap-1.5 ${
            !isBuy ? "bg-red-500/15 text-red-400 border-b-2 border-red-500" : "text-muted-foreground hover:bg-muted/20 border-b-2 border-transparent"
          }`}>
          <TrendingDown className="h-3.5 w-3.5" /> SELL
        </button>
      </div>

      <div className="p-3 flex flex-col gap-3">
        <div className="flex gap-1 p-0.5 rounded-lg bg-muted/30 border border-border/40">
          {ORDER_TYPES.map((t) => (
            <button key={t.value} onClick={() => setOrderType(t.value)}
              className={`flex-1 py-1.5 text-[9px] rounded-md font-bold capitalize transition-all ${
                orderType === t.value ? "bg-background border border-border/50 shadow text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}>{t.label}</button>
          ))}
        </div>

        <div className="flex justify-between text-xs px-2.5 py-2 rounded-lg bg-muted/20 border border-border/40">
          <span className="text-muted-foreground font-medium">Available</span>
          <span className="font-mono font-bold text-foreground">
            {isBuy
              ? `${quoteBalance.toLocaleString("en", { maximumFractionDigits: 2 })} USDT`
              : `${baseBalance.toFixed(6)} ${baseCoin}`}
          </span>
        </div>

        {(orderType === "stop" || orderType === "stop_limit") && (
          <div className="space-y-1">
            <Label className="text-[10px] font-semibold text-muted-foreground">Stop Price (USDT)</Label>
            <div className="relative">
              <Input value={stopPrice} onChange={(e) => setStopPrice(e.target.value)}
                placeholder="0.00" className="h-9 pr-14 font-mono text-sm bg-muted/30 border-border/40 focus:border-primary/60" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">USDT</span>
            </div>
          </div>
        )}

        {orderType !== "market" && (
          <div className="space-y-1">
            <Label className="text-[10px] font-semibold text-muted-foreground">Price (USDT)</Label>
            <div className="relative">
              <Input value={price} onChange={(e) => { setPrice(e.target.value); }}
                placeholder={parseFloat(ticker?.lastPrice ?? "0").toFixed(2)}
                className="h-9 pr-14 font-mono text-sm bg-muted/30 border-border/40 focus:border-primary/60" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">USDT</span>
            </div>
          </div>
        )}

        <div className="space-y-1">
          <Label className="text-[10px] font-semibold text-muted-foreground">Amount ({baseCoin})</Label>
          <div className="relative">
            <Input value={quantity} onChange={(e) => setQuantity(e.target.value)}
              placeholder="0.000000"
              className="h-9 pr-14 font-mono text-sm bg-muted/30 border-border/40 focus:border-primary/60" />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">{baseCoin}</span>
          </div>

          <div className="px-1 pt-1">
            <Slider value={[qtyPct]} min={0} max={100} step={1} onValueChange={(v) => handleQtySlider(v[0]!)}
              className={`${isBuy ? "[&_[data-slot=thumb]]:bg-emerald-500 [&_[data-slot=range]]:bg-emerald-500" : "[&_[data-slot=thumb]]:bg-red-500 [&_[data-slot=range]]:bg-red-500"}`} />
          </div>
          <div className="grid grid-cols-4 gap-1 pt-1">
            {[25, 50, 75, 100].map((p) => (
              <button key={p} onClick={() => handleQtySlider(p)}
                className={`py-1 text-[9px] font-bold rounded border transition-all ${
                  qtyPct === p
                    ? isBuy ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400" : "bg-red-500/20 border-red-500/40 text-red-400"
                    : "border-border/40 text-muted-foreground hover:text-foreground hover:bg-muted/30"
                }`}>{p}%</button>
            ))}
          </div>
        </div>

        {orderType === "limit" && (
          <div className="space-y-1">
            <Label className="text-[10px] font-semibold text-muted-foreground">Time in Force</Label>
            <Select value={tif} onValueChange={setTif}>
              <SelectTrigger className="h-9 text-xs bg-muted/30 border-border/40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="GTC"><span className="font-mono">GTC</span> — Good Till Cancel</SelectItem>
                <SelectItem value="IOC"><span className="font-mono">IOC</span> — Immediate or Cancel</SelectItem>
                <SelectItem value="FOK"><span className="font-mono">FOK</span> — Fill or Kill</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {(quantity || price) && (
          <div className={`p-2.5 rounded-lg border space-y-1.5 text-xs ${isBuy ? "bg-emerald-500/5 border-emerald-500/15" : "bg-red-500/5 border-red-500/15"}`}>
            {orderType !== "market" && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Est. {isBuy ? "Cost" : "Receive"}</span>
                <span className="font-mono font-bold">{formatPrice(total)} USDT</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Fee (0.10%)</span>
              <span className="font-mono text-muted-foreground">{fee.toFixed(4)} USDT</span>
            </div>
            <div className="flex justify-between border-t border-border/30 pt-1.5">
              <span className="text-muted-foreground">{isBuy ? "Total + Fee" : "You Receive"}</span>
              <span className={`font-mono font-black text-sm ${isBuy ? "text-emerald-400" : "text-red-400"}`}>
                {isBuy ? formatPrice(total + fee) : formatPrice(total - fee)} USDT
              </span>
            </div>
          </div>
        )}

        {user ? (
          <Button
            className={`w-full font-black text-sm py-5 shadow-lg transition-all ${
              isBuy
                ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/25"
                : "bg-red-500 hover:bg-red-600 text-white shadow-red-500/25"
            }`}
            onClick={handleSubmit}
            disabled={placeOrder.isPending}>
            {placeOrder.isPending ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Placing…
              </span>
            ) : (
              `${isBuy ? "Buy" : "Sell"} ${baseCoin}`
            )}
          </Button>
        ) : (
          <div className="space-y-2 pt-1">
            <Link href="/auth/login">
              <Button className="w-full font-bold py-4">Log In to Trade</Button>
            </Link>
            <p className="text-center text-[10px] text-muted-foreground">
              New to Zebvix?{" "}
              <Link href="/auth/register" className="text-primary hover:underline font-semibold">Register free</Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── BOTTOM PANEL ─────────────────────────────────────────────────────────────

function BottomPanel({ symbol }: { symbol: string }) {
  const { activeBottomTab: tab, setActiveBottomTab: setTab } = useTradeStore();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: orders, isLoading: ordersLoading } = useListOpenOrders({ symbol }, { query: { enabled: !!user } as any });
  const { data: history, isLoading: histLoading } = useListOrderHistory(undefined, { query: { enabled: !!user } as any });
  const { data: trades, isLoading: tradesLoading } = useListTradeHistory(undefined, { query: { enabled: !!user } as any });
  const { data: wallet } = useGetWalletBalances({ query: { enabled: !!user } as any });
  const cancelOrder = useCancelOrder({ mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListOpenOrdersQueryKey() }) } });

  const openList = Array.isArray(orders) ? orders : [];
  const histList = (history as any)?.data ?? [];
  const tradeList = (trades as any)?.data ?? [];
  const spotAssets = (wallet as any)?.spot ?? [];

  const TABS = [
    { key: "open" as const, label: `Open Orders${openList.length ? ` (${openList.length})` : ""}`, icon: RefreshCw },
    { key: "history" as const, label: "Order History", icon: History },
    { key: "trades" as const, label: "My Trades", icon: BarChart2 },
    { key: "wallet" as const, label: "Assets", icon: Wallet },
  ];

  return (
    <div className="flex flex-col h-full border-t border-border/50">
      <div className="flex items-center gap-1 px-3 border-b border-border/40 bg-muted/5 shrink-0">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 py-2.5 px-3 text-xs font-bold border-b-2 transition-all ${
              tab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}>
            <Icon className="h-3 w-3" /> {label}
          </button>
        ))}
        {tab === "open" && openList.length > 0 && user && (
          <button className="ml-auto text-[10px] text-red-400 hover:text-red-300 font-bold px-2 py-1 rounded hover:bg-red-400/10 transition-all">
            Cancel All
          </button>
        )}
        {(tab === "history" || tab === "trades") && (
          <button className="ml-auto text-[10px] text-muted-foreground hover:text-foreground font-bold px-2 py-1 rounded hover:bg-muted/30 transition-all flex items-center gap-1">
            <Download className="h-3 w-3" /> Export
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {!user ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground">
            <Wallet className="h-6 w-6 opacity-30" />
            <p className="text-xs">
              <Link href="/auth/login" className="text-primary font-semibold hover:underline">Log in</Link> to view your orders
            </p>
          </div>
        ) : tab === "open" ? (
          ordersLoading ? <div className="p-4 space-y-2">{Array.from({length:3}).map((_,i)=><Skeleton key={i} className="h-7 w-full"/>)}</div> :
          openList.length === 0 ? <div className="flex flex-col items-center justify-center h-full gap-1 text-muted-foreground"><RefreshCw className="h-5 w-5 opacity-30"/><p className="text-xs">No open orders</p></div> : (
            <table className="w-full text-xs min-w-[700px]">
              <thead><tr className="text-muted-foreground border-b border-border/40 text-[10px]">
                {["Pair","Type","Side","Price","Qty","Filled","Remaining","Time",""].map((h,i)=>(
                  <th key={i} className={`px-3 py-2 font-semibold uppercase ${i===0?"text-left":i===8?"":"text-right"}`}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {openList.map((o: any) => {
                  const rem = parseFloat(o.quantity??0) - parseFloat(o.executedQty??0);
                  const fillPct = parseFloat(o.quantity??0) > 0 ? (parseFloat(o.executedQty??0) / parseFloat(o.quantity??0) * 100) : 0;
                  return (
                    <tr key={o.id} className="border-b border-border/30 hover:bg-muted/10 transition-colors">
                      <td className="px-3 py-2 font-bold font-mono">{o.symbol}</td>
                      <td className="px-3 py-2 text-right capitalize text-muted-foreground">{o.type?.replace("_"," ")}</td>
                      <td className={`px-3 py-2 text-right font-bold ${o.side==="buy"?"text-emerald-400":"text-red-400"}`}>{o.side}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatPrice(o.price)}</td>
                      <td className="px-3 py-2 text-right font-mono">{parseFloat(o.quantity??0).toFixed(4)}</td>
                      <td className="px-3 py-2 text-right font-mono">
                        <span>{parseFloat(o.executedQty??0).toFixed(4)}</span>
                        <span className="text-muted-foreground ml-1">({fillPct.toFixed(0)}%)</span>
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-muted-foreground">{rem.toFixed(4)}</td>
                      <td className="px-3 py-2 text-right text-muted-foreground">{o.createdAt ? new Date(o.createdAt).toLocaleTimeString() : "—"}</td>
                      <td className="px-3 py-2">
                        <button onClick={() => cancelOrder.mutate({ orderId: o.id } as any)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-400/10 p-1 rounded transition-colors flex items-center gap-0.5 text-[10px] font-bold">
                          <X className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        ) : tab === "history" ? (
          histLoading ? <div className="p-4 space-y-2">{Array.from({length:3}).map((_,i)=><Skeleton key={i} className="h-7 w-full"/>)}</div> :
          histList.length === 0 ? <div className="flex flex-col items-center justify-center h-full gap-1 text-muted-foreground"><History className="h-5 w-5 opacity-30"/><p className="text-xs">No order history</p></div> : (
            <table className="w-full text-xs min-w-[700px]">
              <thead><tr className="text-muted-foreground border-b border-border/40 text-[10px]">
                {["Pair","Side","Type","Price","Qty","Status","Date"].map((h,i)=>(
                  <th key={i} className={`px-3 py-2 font-semibold uppercase ${i===0||i===5?"text-left":"text-right"}`}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {histList.slice(0,30).map((o: any) => (
                  <tr key={o.id} className="border-b border-border/30 hover:bg-muted/10 transition-colors">
                    <td className="px-3 py-2 font-bold font-mono">{o.symbol}</td>
                    <td className={`px-3 py-2 text-right font-bold ${o.side==="buy"?"text-emerald-400":"text-red-400"}`}>{o.side}</td>
                    <td className="px-3 py-2 text-right capitalize text-muted-foreground">{o.type?.replace("_"," ")}</td>
                    <td className="px-3 py-2 text-right font-mono">{formatPrice(o.price??o.avgPrice)}</td>
                    <td className="px-3 py-2 text-right font-mono">{parseFloat(o.quantity??0).toFixed(4)}</td>
                    <td className="px-3 py-2">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        o.status==="filled"?"bg-emerald-500/10 text-emerald-400":
                        o.status==="cancelled"?"bg-muted text-muted-foreground":"bg-primary/10 text-primary"}`}>{o.status}</span>
                    </td>
                    <td className="px-3 py-2 text-right text-muted-foreground">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : tab === "trades" ? (
          tradesLoading ? <div className="p-4 space-y-2">{Array.from({length:3}).map((_,i)=><Skeleton key={i} className="h-7 w-full"/>)}</div> :
          tradeList.length === 0 ? <div className="flex flex-col items-center justify-center h-full gap-1 text-muted-foreground"><BarChart2 className="h-5 w-5 opacity-30"/><p className="text-xs">No trade history</p></div> : (
            <table className="w-full text-xs min-w-[700px]">
              <thead><tr className="text-muted-foreground border-b border-border/40 text-[10px]">
                {["Pair","Side","Price","Qty","Total","Fee","Date"].map((h,i)=>(
                  <th key={i} className={`px-3 py-2 font-semibold uppercase ${i===0?"text-left":"text-right"}`}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {tradeList.slice(0,30).map((t: any) => {
                  const total = parseFloat(t.price??0)*parseFloat(t.quantity??0);
                  return (
                    <tr key={t.id} className="border-b border-border/30 hover:bg-muted/10 transition-colors">
                      <td className="px-3 py-2 font-bold font-mono">{t.symbol}</td>
                      <td className={`px-3 py-2 text-right font-bold ${t.side==="buy"?"text-emerald-400":"text-red-400"}`}>{t.side}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatPrice(t.price)}</td>
                      <td className="px-3 py-2 text-right font-mono">{parseFloat(t.quantity??0).toFixed(4)}</td>
                      <td className="px-3 py-2 text-right font-mono font-semibold">{formatPrice(total)}</td>
                      <td className="px-3 py-2 text-right font-mono text-muted-foreground">{formatPrice(t.fee??0)}</td>
                      <td className="px-3 py-2 text-right text-muted-foreground">{formatDate(t.executedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        ) : (
          <div className="p-3 grid grid-cols-2 gap-2">
            {spotAssets.slice(0,12).map((b: any) => (
              <div key={b.coin} className="flex items-center justify-between p-2.5 rounded-lg border border-border/40 bg-muted/10 hover:bg-muted/20 transition-colors">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-[10px] font-black text-primary">
                    {b.coin?.[0]}
                  </div>
                  <div>
                    <div className="text-xs font-bold">{b.coin}</div>
                    <div className="text-[9px] text-muted-foreground">{parseFloat(b.locked??0) > 0 ? `${parseFloat(b.locked).toFixed(4)} locked` : "Available"}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono font-semibold">{parseFloat(b.available??0).toFixed(4)}</div>
                  <div className="text-[9px] text-muted-foreground font-mono">${formatPrice(b.usdtValue)}</div>
                </div>
              </div>
            ))}
            {!user && <div className="col-span-2 text-center text-xs text-muted-foreground py-4">Login to view assets</div>}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── MARKET TICKER HEADER ─────────────────────────────────────────────────────

function TradeHeader({
  symbol, ticker, pairs, wsConnected,
}: {
  symbol: string; ticker: any; pairs: any[]; wsConnected: boolean;
}) {
  const { favorites, toggleFavorite, showMarketSelector, setShowMarketSelector } = useTradeStore();
  const [, navigate] = useLocation();
  const isFav = favorites.includes(symbol);
  const isPositive = parseFloat(ticker?.priceChangePercent ?? "0") >= 0;

  const STATS = [
    { label: "24h Change", value: formatChange(ticker?.priceChangePercent), cls: getChangeClass(ticker?.priceChangePercent) },
    { label: "24h High", value: `$${formatPrice(ticker?.highPrice)}`, cls: "text-emerald-400" },
    { label: "24h Low", value: `$${formatPrice(ticker?.lowPrice)}`, cls: "text-red-400" },
    { label: "24h Vol", value: formatVolume(ticker?.volume), cls: "" },
    { label: "24h Turnover", value: `$${formatVolume(ticker?.quoteVolume)}`, cls: "" },
  ];

  return (
    <div className="flex items-center gap-3 px-3 py-2 border-b border-border/50 bg-card/40 backdrop-blur-sm shrink-0 overflow-x-auto">
      <button onClick={() => setShowMarketSelector(!showMarketSelector)}
        className="text-muted-foreground hover:text-foreground p-1 rounded transition-colors shrink-0">
        {showMarketSelector ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </button>

      <div className="flex items-center gap-2 shrink-0">
        <Select value={symbol} onValueChange={(v) => navigate(`/trade/${v}`)}>
          <SelectTrigger className="border-0 bg-transparent p-0 h-auto focus:ring-0 w-auto gap-1.5 text-sm font-black">
            <SelectValue>{symbol.replace("USDT", "")}<span className="text-muted-foreground text-xs font-normal">/USDT</span></SelectValue>
          </SelectTrigger>
          <SelectContent className="max-h-64">
            {pairs.map((p: any) => (
              <SelectItem key={p.symbol} value={p.symbol ?? ""}>{p.symbol}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <button onClick={() => toggleFavorite(symbol)}
          className={`transition-all ${isFav ? "text-amber-400" : "text-muted-foreground hover:text-amber-400"}`}>
          <Star className={`h-4 w-4 ${isFav ? "fill-amber-400" : ""}`} />
        </button>
      </div>

      <div className="flex items-baseline gap-1.5 shrink-0">
        <span className={`text-2xl font-black font-mono tabular-nums ${isPositive ? "text-emerald-400" : "text-red-400"}`}>
          {formatPrice(ticker?.lastPrice)}
        </span>
        <span className="text-xs text-muted-foreground">USDT</span>
      </div>

      {STATS.map(({ label, value, cls }) => (
        <div key={label} className="hidden md:flex flex-col shrink-0">
          <span className="text-[9px] text-muted-foreground uppercase tracking-wide">{label}</span>
          <span className={`text-xs font-mono font-bold tabular-nums ${cls}`}>{value}</span>
        </div>
      ))}

      <div className="ml-auto flex items-center gap-2 shrink-0">
        <PriceAlertsDialog symbol={symbol} currentPrice={parseFloat(ticker?.lastPrice ?? "0")} />

        <div className={`flex items-center gap-1 text-[9px] px-2 py-1 rounded-full border font-bold ${
          wsConnected ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-muted border-border/40 text-muted-foreground"
        }`}>
          {wsConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          {wsConnected ? "Live" : "REST"}
        </div>
      </div>
    </div>
  );
}

// ─── MOBILE TRADING SHELL ─────────────────────────────────────────────────────

function MobileTrade({ symbol, ticker, bids, asks, wsTrades, restTrades }: any) {
  const [view, setView] = useState<"chart" | "book" | "orders">("chart");
  const [orderSide, setOrderSide] = useState<"buy" | "sell">("buy");
  const [showOrderForm, setShowOrderForm] = useState(false);
  const { activeBottomTab, setActiveBottomTab } = useTradeStore();

  const NAV = [
    { key: "chart" as const, label: "Chart", icon: LineChart },
    { key: "book" as const, label: "Book", icon: BookOpen },
    { key: "orders" as const, label: "Orders", icon: RefreshCw },
  ];

  return (
    <div className="flex flex-col h-full relative">
      <div className="flex-1 overflow-hidden min-h-0">
        {view === "chart" && (
          <div className="h-full flex flex-col">
            <div className="h-48 shrink-0 border-b border-border/50">
              <TradingChart symbol={symbol} ticker={ticker} timeframe="1h" onTimeframeChange={() => {}} />
            </div>
            <div className="flex-1 overflow-y-auto">
              <BottomPanel symbol={symbol} />
            </div>
          </div>
        )}
        {view === "book" && (
          <div className="h-full flex flex-col">
            <div className="flex-1 overflow-hidden">
              <Tabs defaultValue="book">
                <TabsList className="w-full rounded-none border-b border-border/50 bg-muted/5">
                  <TabsTrigger value="book" className="flex-1 text-xs">Order Book</TabsTrigger>
                  <TabsTrigger value="trades" className="flex-1 text-xs">Recent Trades</TabsTrigger>
                  <TabsTrigger value="depth" className="flex-1 text-xs">Depth</TabsTrigger>
                </TabsList>
                <TabsContent value="book" className="h-[calc(100%-40px)] m-0">
                  <OrderBook symbol={symbol} wsBook={null} restBook={{ bids, asks }} ticker={ticker} />
                </TabsContent>
                <TabsContent value="trades" className="h-[calc(100%-40px)] m-0">
                  <RecentTrades wsTrades={wsTrades} restTrades={restTrades} />
                </TabsContent>
                <TabsContent value="depth" className="h-[calc(100%-40px)] m-0 p-2">
                  <DepthChart bids={bids} asks={asks} currentPrice={parseFloat(ticker?.lastPrice ?? "0")} />
                </TabsContent>
              </Tabs>
            </div>
          </div>
        )}
        {view === "orders" && (
          <div className="h-full">
            <BottomPanel symbol={symbol} />
          </div>
        )}
      </div>

      <div className="flex border-t border-border/50 bg-card/60 backdrop-blur-sm shrink-0 safe-area-bottom">
        {NAV.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setView(key)}
            className={`flex-1 flex flex-col items-center justify-center py-2 text-[10px] font-bold gap-1 transition-all ${
              view === key ? "text-primary" : "text-muted-foreground"
            }`}>
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {!showOrderForm && (
        <div className="fixed bottom-[calc(56px+env(safe-area-inset-bottom))] left-0 right-0 flex gap-2 px-4 py-2 z-40">
          <button onClick={() => { setOrderSide("buy"); setShowOrderForm(true); }}
            className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm rounded-xl shadow-lg shadow-emerald-500/30 transition-all active:scale-95">
            Buy {symbol.replace("USDT", "")}
          </button>
          <button onClick={() => { setOrderSide("sell"); setShowOrderForm(true); }}
            className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-black text-sm rounded-xl shadow-lg shadow-red-500/30 transition-all active:scale-95">
            Sell {symbol.replace("USDT", "")}
          </button>
        </div>
      )}

      {showOrderForm && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border/50 shrink-0">
            <span className="font-bold">{symbol.replace("USDT", "")} / USDT</span>
            <button onClick={() => setShowOrderForm(false)} className="p-1.5 hover:bg-muted rounded-lg transition-colors">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <OrderForm symbol={symbol} ticker={ticker} />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MAIN TRADE PAGE ──────────────────────────────────────────────────────────

export default function TradePage() {
  const { symbol = "BTCUSDT" } = useParams();
  const sym = symbol.toUpperCase();

  const { timeframe, setTimeframe, showMarketSelector, activeRightTab, setActiveRightTab } = useTradeStore();

  const { data: restTicker } = useGetTicker(sym, { query: { refetchInterval: 3000, staleTime: 1000 } as any });
  const { data: restBook, isLoading: bookLoading } = useGetOrderBook(sym, undefined, { query: { refetchInterval: 3000 } as any });
  const { data: restTrades } = useGetRecentTrades(sym, undefined, { query: { refetchInterval: 3000 } as any });
  const { data: pairs } = useListPairs();

  const { ticker: wsTicker, orderBook: wsBook, recentTrades: wsTrades, connected: wsConnected } = useTradeWebSocket(sym);

  const ticker = wsTicker ? { ...restTicker, ...wsTicker } : restTicker;
  const bids: [string, string][] = (wsBook?.bids ?? (restBook as any)?.bids ?? []);
  const asks: [string, string][] = (wsBook?.asks ?? (restBook as any)?.asks ?? []);

  useEffect(() => {
    useTradeStore.getState().addRecentlyViewed(sym);
  }, [sym]);

  const pairsList = Array.isArray(pairs) ? pairs : [];

  const RIGHT_TABS = [
    { key: "book" as const, label: "Book", icon: BookOpen },
    { key: "trades" as const, label: "Trades", icon: History },
    { key: "depth" as const, label: "Depth", icon: Activity },
  ];

  const [priceClickHandler] = useState<((p: string) => void)[]>([]);

  return (
    <>
      {/* ── DESKTOP / TABLET ──────────────────────────────────────── */}
      <div className="hidden md:flex flex-col h-screen overflow-hidden bg-background">
        <TradeHeader symbol={sym} ticker={ticker} pairs={pairsList} wsConnected={wsConnected} />

        <div className="flex flex-1 min-h-0 overflow-hidden">
          {showMarketSelector && (
            <div className="w-[220px] shrink-0 overflow-hidden">
              <MarketSelector currentSymbol={sym} />
            </div>
          )}

          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <TradingChart
              symbol={sym}
              ticker={ticker}
              timeframe={timeframe}
              onTimeframeChange={setTimeframe}
            />

            <div className="h-52 shrink-0 overflow-hidden">
              <BottomPanel symbol={sym} />
            </div>
          </div>

          <div className="w-[240px] shrink-0 flex flex-col border-l border-border/50 overflow-hidden">
            <div className="flex border-b border-border/50 shrink-0 bg-muted/5">
              {RIGHT_TABS.map(({ key, label, icon: Icon }) => (
                <button key={key} onClick={() => setActiveRightTab(key as any)}
                  className={`flex-1 flex items-center justify-center gap-1 py-2 text-[10px] font-bold transition-all ${
                    activeRightTab === key ? "text-foreground bg-muted/20 border-b-2 border-primary" : "text-muted-foreground hover:text-foreground border-b-2 border-transparent"
                  }`}>
                  <Icon className="h-3 w-3" /> {label}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-hidden min-h-0">
              {activeRightTab === "book" && (
                <OrderBook symbol={sym} wsBook={wsBook} restBook={restBook} ticker={ticker} />
              )}
              {activeRightTab === "trades" && (
                <RecentTrades wsTrades={wsTrades} restTrades={Array.isArray(restTrades) ? restTrades : []} />
              )}
              {activeRightTab === "depth" && (
                <div className="h-full p-2">
                  <DepthChart bids={bids} asks={asks} currentPrice={parseFloat(ticker?.lastPrice ?? "0")} />
                </div>
              )}
            </div>
          </div>

          <div className="w-[280px] shrink-0 border-l border-border/50 flex flex-col overflow-hidden">
            <OrderForm symbol={sym} ticker={ticker} />
          </div>
        </div>
      </div>

      {/* ── MOBILE ──────────────────────────────────────────────────── */}
      <div className="flex md:hidden flex-col h-screen overflow-hidden bg-background">
        <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border/50 bg-card/40 shrink-0">
          <Link href="/markets" className="text-muted-foreground">
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="text-sm font-black">{sym.replace("USDT","")}/USDT</div>
            <div className={`text-xs font-bold ${parseFloat(ticker?.priceChangePercent??"0")>=0?"text-emerald-400":"text-red-400"}`}>
              {formatPrice(ticker?.lastPrice)} · {formatChange(ticker?.priceChangePercent)}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <PriceAlertsDialog symbol={sym} currentPrice={parseFloat(ticker?.lastPrice ?? "0")} />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">
          <MobileTrade
            symbol={sym}
            ticker={ticker}
            bids={bids}
            asks={asks}
            wsTrades={wsTrades}
            restTrades={Array.isArray(restTrades) ? restTrades : []}
          />
        </div>
      </div>
    </>
  );
}
