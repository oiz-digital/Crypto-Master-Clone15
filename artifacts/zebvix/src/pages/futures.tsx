import { useState, useEffect, useCallback, useMemo, memo, useRef } from "react";
import { useParams, Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import {
  useGetTicker, useGetOrderBook, useGetRecentTrades, useListTickers, useGetWalletBalances,
} from "@workspace/api-client-react";
import { apiClient } from "@/lib/api";
import { formatPrice, formatChange, getChangeClass, formatDate, formatVolume } from "@/lib/format";
import { useFuturesStore } from "@/hooks/useFuturesStore";
import { useTradeWebSocket } from "@/hooks/useTradeWebSocket";
import { DepthChart } from "@/components/trade/DepthChart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  TrendingUp, TrendingDown, X, Star, ChevronLeft, ChevronRight, Search,
  Maximize2, Minimize2, BarChart2, History, Wallet, RefreshCw, Activity,
  BookOpen, AlertTriangle, Shield, Clock, Zap, ChevronDown, Download,
  Wifi, WifiOff, ArrowUpDown, CandlestickChart, LineChart,
} from "lucide-react";

// ─── TYPES ────────────────────────────────────────────────────────────────────

type FuturesPosition = {
  id: string; symbol: string; side: string; marginType: string; positionMode: string;
  leverage: number; size: string; entryPrice: string; markPrice?: string;
  liquidationPrice?: string; margin: string; initialMargin?: string;
  maintenanceMargin?: string; unrealizedPnl?: string; realizedPnl?: string;
  fundingFee?: string; status: string; closedAt?: string; createdAt: string;
};
type FundingRate = { id: string; symbol: string; rate: string; fundingTime: string; markPrice?: string; indexPrice?: string };
type FOrderType = "limit" | "market" | "stop_market" | "stop_limit";
type Timeframe = "1m" | "5m" | "15m" | "30m" | "1h" | "4h" | "1d" | "1w";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

const LEVERAGE_PRESETS = [1, 2, 3, 5, 10, 20, 50, 75, 100, 125];
const FUTURES_SYMBOLS = ["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT","XRPUSDT","DOGEUSDT","AVAXUSDT","LINKUSDT","DOTUSDT","ADAUSDT"];
const FUNDING_RATE = 0.0001;

// ─── UTILITIES ────────────────────────────────────────────────────────────────

function calcLiqPrice(entry: number, lev: number, side: "long"|"short") {
  return side === "long" ? entry * (1 - 0.9/lev) : entry * (1 + 0.9/lev);
}
function calcPnl(p: FuturesPosition, mark: number) {
  const entry = parseFloat(p.entryPrice), size = parseFloat(p.size);
  return p.side === "long" ? (mark - entry)*size : (entry - mark)*size;
}
function calcRoi(pnl: number, margin: string) {
  const m = parseFloat(margin); return m > 0 ? (pnl/m)*100 : 0;
}
function nextFundingTime() {
  const now = new Date(), h = now.getUTCHours();
  const next = new Date(now);
  const nextH = h < 8 ? 8 : h < 16 ? 16 : 24;
  next.setUTCHours(nextH % 24, 0, 0, 0);
  if (nextH === 24) next.setUTCDate(next.getUTCDate()+1);
  return next;
}

// ─── FUNDING COUNTDOWN ────────────────────────────────────────────────────────

function FundingCountdown({ rate }: { rate?: number }) {
  const [remaining, setRemaining] = useState("");
  useEffect(() => {
    const tick = () => {
      const diff = nextFundingTime().getTime() - Date.now();
      const h = Math.floor(diff/3600000), m = Math.floor((diff%3600000)/60000), s = Math.floor((diff%60000)/1000);
      setRemaining(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`);
    };
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, []);
  const pct = (rate ?? FUNDING_RATE) * 100;
  return (
    <div className="flex flex-col shrink-0">
      <span className="text-[9px] text-muted-foreground uppercase tracking-wide">Funding / Countdown</span>
      <div className="flex items-center gap-1.5">
        <span className={`text-xs font-mono font-bold ${pct >= 0 ? "text-emerald-400":"text-red-400"}`}>{pct >= 0 ? "+":""}{pct.toFixed(4)}%</span>
        <span className="text-muted-foreground text-[10px] font-mono">{remaining}</span>
      </div>
    </div>
  );
}

// ─── LEVERAGE MODAL ───────────────────────────────────────────────────────────

function LeverageModal({ symbol }: { symbol: string }) {
  const { getLeverage, setLeverage } = useFuturesStore();
  const [val, setVal] = useState(getLeverage(symbol));
  const [open, setOpen] = useState(false);
  const riskColor = val<=5?"text-emerald-400":val<=20?"text-amber-400":val<=50?"text-orange-400":"text-red-400";
  const riskLabel = val<=5?"Low Risk":val<=20?"Medium Risk":val<=50?"High Risk":"Very High Risk";
  return (
    <Dialog open={open} onOpenChange={(o) => { if (o) setVal(getLeverage(symbol)); setOpen(o); }}>
      <DialogTrigger asChild>
        <button className="flex items-center gap-1 px-2 py-1 rounded-md bg-amber-400/10 border border-amber-400/20 text-amber-400 text-xs font-black hover:bg-amber-400/20 transition-all">
          {getLeverage(symbol)}× <ChevronDown className="h-3 w-3" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><Zap className="h-4 w-4 text-amber-400"/>Adjust Leverage — {symbol}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Leverage</span>
            <div className="flex items-center gap-2">
              <span className={`text-2xl font-black ${riskColor}`}>{val}×</span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${riskColor} ${riskColor.replace("text-","bg-")}/10`}>{riskLabel}</span>
            </div>
          </div>
          <Slider value={[val]} min={1} max={125} step={1} onValueChange={([v])=>setVal(v!)}
            className="[&_[data-slot=thumb]]:bg-amber-400 [&_[data-slot=range]]:bg-amber-400"/>
          <div className="grid grid-cols-5 gap-1.5">
            {LEVERAGE_PRESETS.map((l) => (
              <button key={l} onClick={()=>setVal(l)}
                className={`py-1.5 text-xs font-bold rounded-lg border transition-all ${val===l?"bg-amber-400/20 border-amber-400/40 text-amber-400":"border-border/50 text-muted-foreground hover:text-foreground"}`}>{l}×</button>
            ))}
          </div>
          <div className="p-3 rounded-lg bg-amber-400/5 border border-amber-400/10 text-xs text-amber-400/80 flex items-start gap-2">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5"/>
            High leverage significantly increases liquidation risk. Trade responsibly.
          </div>
          <Button className="w-full bg-amber-400 hover:bg-amber-500 text-black font-black" onClick={()=>{setLeverage(symbol,val);setOpen(false);}}>
            Confirm {val}× Leverage
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── MARGIN MODE DIALOG ───────────────────────────────────────────────────────

function MarginModeDialog({ symbol }: { symbol: string }) {
  const { getMarginMode, setMarginMode } = useFuturesStore();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<"cross"|"isolated">(getMarginMode(symbol));
  return (
    <Dialog open={open} onOpenChange={(o)=>{if(o)setSel(getMarginMode(symbol));setOpen(o);}}>
      <DialogTrigger asChild>
        <button className="flex items-center gap-1 px-2 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary text-xs font-bold hover:bg-primary/20 transition-all">
          {getMarginMode(symbol)==="cross"?"Cross":"Isolated"} <ChevronDown className="h-3 w-3"/>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><Shield className="h-4 w-4 text-primary"/>Margin Mode — {symbol}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          {([["cross","Cross Margin","All available balance used as margin. Lower liquidation risk."],["isolated","Isolated Margin","Only allocated margin at risk. Loss capped at margin amount."]] as const).map(([mode,label,desc])=>(
            <button key={mode} onClick={()=>setSel(mode as any)} className={`w-full p-4 rounded-xl border text-left transition-all ${sel===mode?"border-primary bg-primary/10":"border-border/50 hover:border-border"}`}>
              <div className="font-bold text-sm">{label}</div><p className="text-[10px] text-muted-foreground mt-0.5">{desc}</p>
            </button>
          ))}
          <Button className="w-full" onClick={()=>{setMarginMode(symbol,sel);setOpen(false);}}>Confirm {sel==="cross"?"Cross":"Isolated"} Margin</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── POSITION MODE DIALOG ─────────────────────────────────────────────────────

function PositionModeDialog() {
  const { positionMode, setPositionMode } = useFuturesStore();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(positionMode);
  return (
    <Dialog open={open} onOpenChange={(o)=>{if(o)setSel(positionMode);setOpen(o);}}>
      <DialogTrigger asChild>
        <button className="flex items-center gap-1 px-2 py-1 text-[10px] text-muted-foreground border border-border/50 rounded hover:text-foreground hover:border-border transition-all">
          <ArrowUpDown className="h-3 w-3"/>{positionMode==="one_way"?"One-Way":"Hedge"}
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><ArrowUpDown className="h-4 w-4"/>Position Mode</DialogTitle></DialogHeader>
        <div className="space-y-3">
          {[["one_way","One-Way Mode","Hold positions in one direction only."],["hedge","Hedge Mode","Hold long and short simultaneously."]]
            .map(([k,l,d])=>(
            <button key={k} onClick={()=>setSel(k as any)} className={`w-full p-4 rounded-xl border text-left transition-all ${sel===k?"border-primary bg-primary/10":"border-border/50 hover:border-border"}`}>
              <div className="font-bold text-sm">{l}</div><p className="text-[10px] text-muted-foreground mt-0.5">{d}</p>
            </button>
          ))}
          <Button className="w-full" onClick={()=>{setPositionMode(sel as any);setOpen(false);}}>Confirm</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── FUTURES CANDLESTICK CHART ────────────────────────────────────────────────

type Candle = {o:number;h:number;l:number;c:number;v:number};

function genCandles(base:number, n:number, seed:number): Candle[] {
  let p=base, r=seed;
  const rng=()=>{r=(r*1664525+1013904223)&0xffffffff;return(r>>>0)/0xffffffff;};
  return Array.from({length:n},()=>{
    const ch=(rng()-0.49)*p*0.009, o=p, c=p+ch, sw=Math.abs(ch)*(1+rng()*2);
    p=c; return {o,h:Math.max(o,c)+rng()*sw,l:Math.min(o,c)-rng()*sw,c,v:100+rng()*9900};
  });
}

const FuturesChart = memo(function FuturesChart({symbol,ticker,liqPrice}:{symbol:string;ticker:any;liqPrice?:number}) {
  const ref = useRef<HTMLDivElement>(null);
  const [dim, setDim] = useState({w:800,h:300});
  const [hIdx, setHIdx] = useState<number|null>(null);
  const [tf, setTf] = useState<Timeframe>("1h");
  const [ct, setCt] = useState<"candle"|"line">("candle");
  const [fs, setFs] = useState(false);
  useEffect(()=>{
    if(!ref.current)return;
    const ro=new ResizeObserver(e=>{const r=e[0]!.contentRect;setDim({w:r.width,h:r.height});});
    ro.observe(ref.current); return()=>ro.disconnect();
  },[]);
  const last=parseFloat(ticker?.lastPrice??"50000");
  const isPos=parseFloat(ticker?.priceChangePercent??"0")>=0;
  const color=isPos?"#10b981":"#ef4444";
  const seed=useMemo(()=>symbol.charCodeAt(0)*13+symbol.charCodeAt(1)*7,[symbol]);
  const candles=useMemo(()=>{
    const cs=genCandles(last*0.985,60,seed);
    cs[cs.length-1]={...cs[cs.length-1]!,c:last,h:Math.max(cs[cs.length-1]!.h,last),l:Math.min(cs[cs.length-1]!.l,last)};
    return cs;
  },[last,seed]);
  const W=dim.w,H=dim.h,PAD={t:16,b:28,l:8,r:60};
  const iW=W-PAD.l-PAD.r,iH=H-PAD.t-PAD.b;
  const hs=candles.map(c=>c.h),ls=candles.map(c=>c.l);
  const maxH=Math.max(...hs),minL=Math.min(...ls),range=maxH-minL||1;
  const toX=(i:number)=>PAD.l+(i/(candles.length-1))*iW;
  const toY=(p:number)=>PAD.t+iH-((p-minL)/range)*iH;
  const line=candles.map((c,i)=>`${i===0?"M":"L"}${toX(i)},${toY(c.c)}`).join(" ");
  const fill=`${line} L${toX(candles.length-1)},${PAD.t+iH} L${toX(0)},${PAD.t+iH} Z`;
  const TFS:Timeframe[]=["1m","5m","15m","30m","1h","4h","1d","1w"];
  const hov=hIdx!==null?candles[hIdx]:null;
  return (
    <div className={`relative flex flex-col ${fs?"fixed inset-0 z-50 bg-background":"flex-1"}`}>
      <div className="flex items-center gap-1 px-3 py-2 border-b border-border/40 bg-muted/5 shrink-0 overflow-x-auto scrollbar-hide">
        <div className="flex gap-0.5 mr-2">
          {TFS.map(t=><button key={t} onClick={()=>setTf(t)} className={`px-2 py-1 text-[10px] font-bold rounded transition-all ${tf===t?"bg-primary/20 text-primary":"text-muted-foreground hover:text-foreground"}`}>{t}</button>)}
        </div>
        <div className="h-4 w-px bg-border/50 mx-1 shrink-0"/>
        <div className="flex gap-0.5">
          <button onClick={()=>setCt("candle")} className={`p-1.5 rounded ${ct==="candle"?"bg-primary/20 text-primary":"text-muted-foreground"}`}><CandlestickChart className="h-3 w-3"/></button>
          <button onClick={()=>setCt("line")} className={`p-1.5 rounded ${ct==="line"?"bg-primary/20 text-primary":"text-muted-foreground"}`}><LineChart className="h-3 w-3"/></button>
        </div>
        {hov && (
          <div className="ml-3 flex items-center gap-3 text-[10px] font-mono shrink-0">
            {[["O",hov.o,""],["H",hov.h,"text-emerald-400"],["L",hov.l,"text-red-400"],["C",hov.c,hov.c>=hov.o?"text-emerald-400":"text-red-400"]].map(([l,v,c])=>(
              <span key={String(l)} className="text-muted-foreground">{l}:<span className={`ml-0.5 ${c}`}>{formatPrice(Number(v))}</span></span>
            ))}
          </div>
        )}
        <div className="ml-auto">
          <button onClick={()=>setFs(!fs)} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded">
            {fs?<Minimize2 className="h-3.5 w-3.5"/>:<Maximize2 className="h-3.5 w-3.5"/>}
          </button>
        </div>
      </div>
      <div ref={ref} className="flex-1 relative overflow-hidden min-h-[180px]">
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full"
          onMouseMove={e=>{const rect=e.currentTarget.getBoundingClientRect();const mx=e.clientX-rect.left-PAD.l;setHIdx(Math.max(0,Math.min(candles.length-1,Math.round((mx/iW)*(candles.length-1)))));}}
          onMouseLeave={()=>setHIdx(null)}>
          <defs><linearGradient id={`fg-${symbol}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.18}/><stop offset="100%" stopColor={color} stopOpacity={0}/>
          </linearGradient></defs>
          {[0.25,0.5,0.75,1].map(p=><line key={p} x1={PAD.l} y1={PAD.t+iH*(1-p)} x2={W-PAD.r} y2={PAD.t+iH*(1-p)} stroke="rgba(255,255,255,0.04)" strokeWidth={1}/>)}
          {ct==="line"?(<><path d={fill} fill={`url(#fg-${symbol})`}/><path d={line} stroke={color} strokeWidth={1.5} fill="none" strokeLinejoin="round"/></>)
            :candles.map((c,i)=>{
              const x=toX(i),cw=Math.max(1.5,iW/candles.length*0.65);
              const bull=c.c>=c.o,clr=bull?"#10b981":"#ef4444";
              const yH=toY(c.h),yL=toY(c.l),yO=toY(c.o),yC=toY(c.c);
              return <g key={i}><line x1={x} y1={yH} x2={x} y2={yL} stroke={clr} strokeWidth={0.8} opacity={0.7}/><rect x={x-cw/2} y={Math.min(yO,yC)} width={cw} height={Math.max(1,Math.abs(yO-yC))} fill={clr} opacity={0.85} rx={0.5}/></g>;
            })}
          {[0.25,0.5,0.75,1].map((p,i)=><text key={i} x={W-PAD.r+4} y={toY(minL+p*range)+3.5} fontSize={8} fill="rgba(148,163,184,0.7)" fontFamily="monospace">{(minL+p*range).toFixed(0)}</text>)}
          <line x1={PAD.l} y1={toY(last)} x2={W-PAD.r} y2={toY(last)} stroke={color} strokeWidth={0.8} strokeDasharray="4,3" opacity={0.7}/>
          <rect x={W-PAD.r} y={toY(last)-7} width={PAD.r-2} height={14} fill={color} opacity={0.15} rx={2}/>
          <text x={W-PAD.r+3} y={toY(last)+3.5} fontSize={9} fill={color} fontFamily="monospace" fontWeight="bold">{last.toFixed(1)}</text>
          {liqPrice && liqPrice>minL && liqPrice<maxH && (
            <><line x1={PAD.l} y1={toY(liqPrice)} x2={W-PAD.r} y2={toY(liqPrice)} stroke="#f59e0b" strokeWidth={1} strokeDasharray="4,2" opacity={0.7}/>
            <text x={PAD.l+4} y={toY(liqPrice)-3} fontSize={8} fill="#f59e0b" fontFamily="monospace">Liq {liqPrice.toFixed(1)}</text></>
          )}
          {hIdx!==null && <line x1={toX(hIdx)} y1={PAD.t} x2={toX(hIdx)} y2={PAD.t+iH} stroke="rgba(255,255,255,0.2)" strokeWidth={1} strokeDasharray="3,2"/>}
        </svg>
      </div>
    </div>
  );
});

// ─── ORDER BOOK ───────────────────────────────────────────────────────────────

const FuturesOrderBook = memo(function FuturesOrderBook({bids,asks,ticker,onPriceClick}:{bids:[string,string][];asks:[string,string][];ticker:any;onPriceClick?:(p:string)=>void}) {
  const [rows,setRows]=useState(14);
  const maxB=Math.max(...bids.slice(0,rows).map(([,q])=>parseFloat(q)),0.001);
  const maxA=Math.max(...asks.slice(0,rows).map(([,q])=>parseFloat(q)),0.001);
  const spread=asks[0]&&bids[0]?(parseFloat(asks[0][0])-parseFloat(bids[0][0])).toFixed(2):"—";
  const spreadPct=asks[0]&&bids[0]&&parseFloat(bids[0][0])>0?((parseFloat(asks[0][0])-parseFloat(bids[0][0]))/parseFloat(bids[0][0])*100).toFixed(3):"—";
  const isPos=parseFloat(ticker?.priceChangePercent??"0")>=0;
  return (
    <div className="flex flex-col h-full text-[11px] font-mono select-none">
      <div className="flex items-center justify-between px-2 py-1.5 border-b border-border/40 shrink-0">
        <span className="text-[9px] text-muted-foreground uppercase tracking-wider font-semibold">Order Book</span>
        <div className="flex gap-1">{[10,14,20].map(r=><button key={r} onClick={()=>setRows(r)} className={`text-[9px] px-1.5 py-0.5 rounded border font-bold ${rows===r?"bg-muted text-foreground border-border/60":"border-border/40 text-muted-foreground"}`}>{r}</button>)}</div>
      </div>
      <div className="grid grid-cols-3 text-[9px] font-semibold text-muted-foreground/60 uppercase px-3 py-1 border-b border-border/30 shrink-0">
        <span>Price</span><span className="text-center">Size</span><span className="text-right">Total</span>
      </div>
      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-hidden flex flex-col justify-end">
          {[...asks].reverse().slice(0,rows).map(([price,qty],i)=>{
            const total=parseFloat(price)*parseFloat(qty),pct=(parseFloat(qty)/maxA)*100;
            return (<div key={`a${i}`} onClick={()=>onPriceClick?.(price)} className="relative grid grid-cols-3 px-3 py-[2.5px] hover:bg-red-500/5 cursor-pointer">
              <div className="absolute inset-y-0 right-0 bg-red-500/6" style={{width:`${pct}%`}}/>
              <span className="text-red-400 relative z-10">{parseFloat(price).toFixed(2)}</span>
              <span className="text-center text-muted-foreground relative z-10">{parseFloat(qty).toFixed(4)}</span>
              <span className="text-right text-muted-foreground/60 relative z-10">{formatPrice(total,0)}</span>
            </div>);
          })}
        </div>
        <div className="flex items-center justify-between px-3 py-1.5 border-y border-border/40 bg-muted/10 shrink-0">
          <span className={`text-sm font-black tabular-nums ${isPos?"text-emerald-400":"text-red-400"}`}>{formatPrice(ticker?.lastPrice)}</span>
          <div className="text-right"><div className="text-[9px] text-muted-foreground">Spread</div><div className="text-[10px] font-bold">{spread} <span className="text-muted-foreground font-normal">({spreadPct}%)</span></div></div>
        </div>
        <div className="flex-1 overflow-hidden">
          {bids.slice(0,rows).map(([price,qty],i)=>{
            const total=parseFloat(price)*parseFloat(qty),pct=(parseFloat(qty)/maxB)*100;
            return (<div key={`b${i}`} onClick={()=>onPriceClick?.(price)} className="relative grid grid-cols-3 px-3 py-[2.5px] hover:bg-emerald-500/5 cursor-pointer">
              <div className="absolute inset-y-0 right-0 bg-emerald-500/6" style={{width:`${pct}%`}}/>
              <span className="text-emerald-400 relative z-10">{parseFloat(price).toFixed(2)}</span>
              <span className="text-center text-muted-foreground relative z-10">{parseFloat(qty).toFixed(4)}</span>
              <span className="text-right text-muted-foreground/60 relative z-10">{formatPrice(total,0)}</span>
            </div>);
          })}
        </div>
      </div>
    </div>
  );
});

// ─── RECENT TRADES ────────────────────────────────────────────────────────────

const FuturesRecentTrades = memo(function FuturesRecentTrades({trades}:{trades:any[]}) {
  return (
    <div className="flex flex-col h-full text-[11px] font-mono">
      <div className="grid grid-cols-3 text-[9px] font-semibold text-muted-foreground/60 uppercase px-3 py-1.5 border-b border-border/30 shrink-0">
        <span>Price</span><span className="text-center">Amount</span><span className="text-right">Time</span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {trades.map((t:any,i)=>(
          <div key={t.id??i} className="grid grid-cols-3 px-3 py-[2.5px] hover:bg-muted/10">
            <span className={t.side==="buy"?"text-emerald-400":"text-red-400"}>{parseFloat(t.price??"0").toFixed(2)}</span>
            <span className="text-center text-muted-foreground">{parseFloat(t.quantity??"0").toFixed(4)}</span>
            <span className="text-right text-muted-foreground/60">{t.executedAt?new Date(t.executedAt).toLocaleTimeString("en-US",{hour12:false,hour:"2-digit",minute:"2-digit",second:"2-digit"}):"—"}</span>
          </div>
        ))}
      </div>
    </div>
  );
});

// ─── ORDER FORM ───────────────────────────────────────────────────────────────

function FuturesOrderForm({symbol,ticker,onOpened}:{symbol:string;ticker:any;onOpened:()=>void}) {
  const {user}=useAuth();
  const {toast}=useToast();
  const {getLeverage,getMarginMode,positionMode}=useFuturesStore();
  const [side,setSide]=useState<"long"|"short">("long");
  const [ot,setOt]=useState<FOrderType>("limit");
  const [price,setPrice]=useState("");
  const [amount,setAmount]=useState("");
  const [trigPrice,setTrigPrice]=useState("");
  const [tp,setTp]=useState("");
  const [sl,setSl]=useState("");
  const [showTpSl,setShowTpSl]=useState(false);
  const [reduceOnly,setReduceOnly]=useState(false);
  const [postOnly,setPostOnly]=useState(false);
  const [pct,setPct]=useState(0);
  const [submitting,setSubmitting]=useState(false);
  const {data:wallet}=useGetWalletBalances({query:{enabled:!!user}as any});
  const spot=(wallet as any)?.spot??[];
  const usdtBal=parseFloat(spot.find((b:any)=>b.coin==="USDT")?.available??"0");
  const lev=getLeverage(symbol);
  const mm=getMarginMode(symbol);
  const mark=parseFloat(ticker?.lastPrice??"0");
  const effPrice=ot==="market"?mark:parseFloat(price||String(mark));
  const posVal=effPrice*parseFloat(amount||"0");
  const marginReq=posVal/lev;
  const estFee=posVal*(postOnly?0.0002:0.0006);
  const liqEst=effPrice>0?calcLiqPrice(effPrice,lev,side):0;
  const maxSize=usdtBal*lev/Math.max(effPrice,0.0001);
  const isLong=side==="long";
  const ORDER_TYPES:[FOrderType,string][]=[["limit","Limit"],["market","Market"],["stop_market","Stop Mkt"],["stop_limit","Stop Limit"]];

  const handlePct=(p:number)=>{setPct(p);setAmount((maxSize*p/100).toFixed(4));};
  const handleSubmit=async()=>{
    if(!user){toast({variant:"destructive",title:"Login to trade futures"});return;}
    if(!amount||parseFloat(amount)<=0){toast({variant:"destructive",title:"Enter amount"});return;}
    if(ot!=="market"&&(!price||parseFloat(price)<=0)){toast({variant:"destructive",title:"Enter price"});return;}
    if(marginReq>usdtBal){toast({variant:"destructive",title:"Insufficient balance",description:`Need ${marginReq.toFixed(2)} USDT`});return;}
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/futures/positions",{symbol,side,marginType:mm,positionMode,leverage:lev,size:amount,entryPrice:effPrice.toFixed(8),margin:marginReq.toFixed(8)});
      toast({title:"✓ Position opened",description:`${isLong?"Long":"Short"} ${amount} ${symbol.replace("USDT","")} @ ${effPrice.toFixed(2)}`});
      setAmount("");setPrice("");setPct(0);setTp("");setSl("");onOpened();
    } catch(err:any){toast({variant:"destructive",title:"Failed",description:err?.response?.data?.error??"Try again"});}
    finally{setSubmitting(false);}
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="flex border-b border-border/50 shrink-0">
        <button onClick={()=>setSide("long")} className={`flex-1 py-3 text-xs font-black flex items-center justify-center gap-1.5 transition-all border-b-2 ${isLong?"bg-emerald-500/15 text-emerald-400 border-emerald-500":"text-muted-foreground hover:bg-muted/10 border-transparent"}`}>
          <TrendingUp className="h-3.5 w-3.5"/> LONG
        </button>
        <button onClick={()=>setSide("short")} className={`flex-1 py-3 text-xs font-black flex items-center justify-center gap-1.5 transition-all border-b-2 ${!isLong?"bg-red-500/15 text-red-400 border-red-500":"text-muted-foreground hover:bg-muted/10 border-transparent"}`}>
          <TrendingDown className="h-3.5 w-3.5"/> SHORT
        </button>
      </div>
      <div className="p-3 flex flex-col gap-3">
        <div className="flex gap-0.5 p-0.5 bg-muted/30 rounded-lg border border-border/40">
          {ORDER_TYPES.map(([v,l])=>(
            <button key={v} onClick={()=>setOt(v)} className={`flex-1 py-1.5 text-[9px] font-bold rounded-md transition-all ${ot===v?"bg-background border border-border/50 shadow text-foreground":"text-muted-foreground hover:text-foreground"}`}>{l}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <LeverageModal symbol={symbol}/>
          <MarginModeDialog symbol={symbol}/>
          <PositionModeDialog/>
        </div>
        <div className="flex justify-between text-xs px-2.5 py-2 rounded-lg bg-muted/20 border border-border/40">
          <span className="text-muted-foreground">Available</span>
          <span className="font-mono font-bold">{usdtBal.toLocaleString("en",{maximumFractionDigits:2})} USDT</span>
        </div>
        {(ot==="stop_market"||ot==="stop_limit")&&(
          <div className="space-y-1">
            <Label className="text-[10px] font-semibold text-muted-foreground">Trigger Price (USDT)</Label>
            <div className="relative"><Input value={trigPrice} onChange={e=>setTrigPrice(e.target.value)} placeholder={mark.toFixed(2)} className="h-9 pr-14 font-mono text-sm bg-muted/30 border-border/40"/><span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">USDT</span></div>
          </div>
        )}
        {ot!=="market"&&ot!=="stop_market"&&(
          <div className="space-y-1">
            <Label className="text-[10px] font-semibold text-muted-foreground">Price (USDT)</Label>
            <div className="relative"><Input value={price} onChange={e=>setPrice(e.target.value)} placeholder={mark.toFixed(2)} className="h-9 pr-14 font-mono text-sm bg-muted/30 border-border/40"/><span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">USDT</span></div>
          </div>
        )}
        <div className="space-y-1">
          <div className="flex justify-between"><Label className="text-[10px] font-semibold text-muted-foreground">Amount</Label><span className="text-[9px] text-muted-foreground">Max: {maxSize.toFixed(4)}</span></div>
          <div className="relative"><Input value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.0000" className="h-9 pr-16 font-mono text-sm bg-muted/30 border-border/40"/><span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">{symbol.replace("USDT","")}</span></div>
          <div className="px-0.5 pt-1">
            <Slider value={[pct]} min={0} max={100} step={1} onValueChange={([v])=>handlePct(v!)} className={`${isLong?"[&_[data-slot=thumb]]:bg-emerald-500 [&_[data-slot=range]]:bg-emerald-500":"[&_[data-slot=thumb]]:bg-red-500 [&_[data-slot=range]]:bg-red-500"}`}/>
          </div>
          <div className="grid grid-cols-4 gap-1 pt-1">
            {[25,50,75,100].map(p=>(
              <button key={p} onClick={()=>handlePct(p)} className={`py-1 text-[9px] font-bold rounded border transition-all ${pct===p?isLong?"bg-emerald-500/20 border-emerald-500/40 text-emerald-400":"bg-red-500/20 border-red-500/40 text-red-400":"border-border/40 text-muted-foreground hover:text-foreground"}`}>{p}%</button>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-border/40 overflow-hidden">
          <button onClick={()=>setShowTpSl(!showTpSl)} className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted/10 transition-all">
            <span className="flex items-center gap-1.5"><Shield className="h-3 w-3"/>Take Profit / Stop Loss</span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showTpSl?"rotate-180":""}`}/>
          </button>
          {showTpSl&&(
            <div className="px-3 pb-3 space-y-2 bg-muted/5">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-[9px] text-emerald-400 font-semibold">Take Profit</Label>
                  <div className="relative"><Input value={tp} onChange={e=>setTp(e.target.value)} placeholder="—" className="h-8 pr-12 font-mono text-xs bg-emerald-500/5 border-emerald-500/20"/><span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground">USDT</span></div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[9px] text-red-400 font-semibold">Stop Loss</Label>
                  <div className="relative"><Input value={sl} onChange={e=>setSl(e.target.value)} placeholder="—" className="h-8 pr-12 font-mono text-xs bg-red-500/5 border-red-500/20"/><span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground">USDT</span></div>
                </div>
              </div>
              {tp&&sl&&amount&&(
                <div className="flex justify-between text-[9px] text-muted-foreground">
                  <span>Risk/Reward: <span className="text-foreground font-bold">{Math.abs((parseFloat(tp)-effPrice)/(effPrice-parseFloat(sl))).toFixed(2)}:1</span></span>
                  <span className="text-emerald-400">Est. profit: ${Math.abs((parseFloat(tp)-effPrice)*parseFloat(amount)).toFixed(2)}</span>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5"><Switch id="ro" checked={reduceOnly} onCheckedChange={setReduceOnly} className="scale-75"/><Label htmlFor="ro" className="text-[10px] cursor-pointer text-muted-foreground">Reduce Only</Label></div>
          {ot==="limit"&&<div className="flex items-center gap-1.5"><Switch id="po" checked={postOnly} onCheckedChange={setPostOnly} className="scale-75"/><Label htmlFor="po" className="text-[10px] cursor-pointer text-muted-foreground">Post Only</Label></div>}
        </div>
        {amount&&parseFloat(amount)>0&&(
          <div className={`p-3 rounded-lg border space-y-1.5 text-xs ${isLong?"bg-emerald-500/5 border-emerald-500/15":"bg-red-500/5 border-red-500/15"}`}>
            {[["Leverage",`${lev}×`,"text-amber-400"],["Position Value",`$${formatPrice(posVal)}`,""],["Margin Required",`$${formatPrice(marginReq)}`,""],["Est. Fee",`$${estFee.toFixed(4)}`,"text-muted-foreground"],["Est. Liq. Price",liqEst>0?`$${formatPrice(liqEst)}`:"—","text-orange-400"]].map(([label,value,cls])=>(
              <div key={String(label)} className="flex justify-between"><span className="text-muted-foreground">{label}</span><span className={`font-mono font-bold ${cls}`}>{value}</span></div>
            ))}
          </div>
        )}
        {user?(
          <Button className={`w-full font-black text-sm py-5 shadow-lg ${isLong?"bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/25":"bg-red-500 hover:bg-red-600 text-white shadow-red-500/25"}`} onClick={handleSubmit} disabled={submitting}>
            {submitting?<span className="flex items-center gap-2"><span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin"/>Opening…</span>:`${isLong?"Buy / Long":"Sell / Short"} ${symbol.replace("USDT","")}`}
          </Button>
        ):(
          <div className="space-y-2">
            <Link href="/auth/login"><Button className="w-full font-bold py-4">Login to Trade Futures</Button></Link>
            <p className="text-center text-[10px] text-muted-foreground">No account? <Link href="/auth/register" className="text-primary font-semibold hover:underline">Register free</Link></p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── RISK SUMMARY BAR ─────────────────────────────────────────────────────────

function RiskSummaryBar({positions,ticker,wallet}:{positions:FuturesPosition[];ticker:any;wallet:any}) {
  const spot=(wallet as any)?.spot??[];
  const usdtAvail=parseFloat(spot.find((b:any)=>b.coin==="USDT")?.available??"0");
  const mark=parseFloat(ticker?.lastPrice??"0");
  const totalPnl=positions.reduce((s,p)=>s+calcPnl(p,mark),0);
  const totalMargin=positions.reduce((s,p)=>s+parseFloat(p.initialMargin??p.margin),0);
  const totalMaint=positions.reduce((s,p)=>s+parseFloat(p.maintenanceMargin??"0"),0);
  const marginBal=usdtAvail+totalMargin+totalPnl;
  const ratio=totalMaint>0&&marginBal>0?(totalMaint/marginBal)*100:0;
  const riskColor=ratio<=5?"text-emerald-400":ratio<=30?"text-amber-400":ratio<=80?"text-orange-400":"text-red-400";
  const riskBg=ratio<=5?"bg-emerald-500":ratio<=30?"bg-amber-400":ratio<=80?"bg-orange-400":"bg-red-500";
  const riskLabel=ratio<=5?"Low":ratio<=30?"Medium":ratio<=80?"High":"Critical";
  const METRICS=[
    {l:"Margin Balance",v:`$${formatPrice(marginBal)}`,c:""},
    {l:"Available",v:`$${formatPrice(usdtAvail)}`,c:"text-emerald-400"},
    {l:"Position Margin",v:`$${formatPrice(totalMargin)}`,c:""},
    {l:"Unrealized PnL",v:`${totalPnl>=0?"+":""}$${formatPrice(totalPnl)}`,c:totalPnl>=0?"text-emerald-400":"text-red-400"},
    {l:"Today's Realized",v:"$0.00",c:"text-muted-foreground"},
  ];
  return (
    <div className="flex items-center gap-4 px-3 py-2 bg-muted/10 border-b border-border/40 overflow-x-auto scrollbar-hide shrink-0">
      {METRICS.map(({l,v,c})=>(
        <div key={l} className="flex flex-col shrink-0">
          <span className="text-[9px] text-muted-foreground uppercase tracking-wide">{l}</span>
          <span className={`text-xs font-mono font-bold tabular-nums ${c}`}>{v}</span>
        </div>
      ))}
      <div className="flex flex-col shrink-0 ml-2">
        <div className="flex items-center gap-2">
          <span className="text-[9px] text-muted-foreground uppercase tracking-wide">Margin Ratio</span>
          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${riskColor} bg-current/10`} style={{backgroundColor:"currentColor/10"}}>{riskLabel}</span>
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <div className="w-24 h-1.5 bg-muted/40 rounded-full overflow-hidden">
            <div className={`h-full ${riskBg} rounded-full transition-all duration-500`} style={{width:`${Math.min(100,ratio)}%`}}/>
          </div>
          <span className={`text-[10px] font-mono font-bold ${riskColor}`}>{ratio.toFixed(2)}%</span>
        </div>
      </div>
    </div>
  );
}

// ─── POSITIONS TABLE ──────────────────────────────────────────────────────────

function PositionsPanel({positions,ticker,loading,onClose}:{positions:FuturesPosition[];ticker:any;loading:boolean;onClose:(id:string,price:number)=>void}) {
  const mark=parseFloat(ticker?.lastPrice??"0");
  const open=positions.filter(p=>p.status==="open");
  if(loading)return <div className="p-4 space-y-2">{[0,1].map(i=><Skeleton key={i} className="h-12 w-full"/>)}</div>;
  if(!open.length)return (
    <div className="flex flex-col items-center justify-center h-full py-8 gap-2 text-muted-foreground">
      <Activity className="h-7 w-7 opacity-20"/><p className="text-xs">No open positions</p>
      <p className="text-[10px] text-muted-foreground/60">Open a long or short using the order form</p>
    </div>
  );
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs min-w-[900px]">
        <thead><tr className="text-muted-foreground border-b border-border/40 text-[10px]">
          {["Symbol","Side","Size","Entry Price","Mark Price","Liq. Price","Leverage","Mode","Margin","Unrealized PnL","ROI","Actions"].map((h,i)=>(
            <th key={i} className={`px-3 py-2 font-semibold uppercase ${i===0?"text-left":i===11?"":"text-right"}`}>{h}</th>
          ))}
        </tr></thead>
        <tbody>
          {open.map(p=>{
            const pnl=calcPnl(p,mark), roi=calcRoi(pnl,p.initialMargin??p.margin);
            const liq=parseFloat(p.liquidationPrice??"0");
            const liqDist=liq>0&&mark>0?Math.abs(mark-liq)/mark*100:null;
            const nearLiq=liqDist!==null&&liqDist<10;
            const isLong=p.side==="long";
            return (
              <tr key={p.id} className={`border-b border-border/30 transition-colors ${nearLiq?"bg-red-500/5":"hover:bg-muted/10"}`}>
                <td className="px-3 py-2.5"><div className="font-bold font-mono">{p.symbol}</div><div className="text-[9px] text-muted-foreground">Perp</div></td>
                <td className="px-3 py-2.5 text-right"><span className={`px-2 py-0.5 rounded font-bold text-[10px] ${isLong?"bg-emerald-500/15 text-emerald-400":"bg-red-500/15 text-red-400"}`}>{isLong?"▲ Long":"▼ Short"}</span></td>
                <td className="px-3 py-2.5 text-right font-mono">{parseFloat(p.size).toFixed(4)}</td>
                <td className="px-3 py-2.5 text-right font-mono">{formatPrice(p.entryPrice)}</td>
                <td className="px-3 py-2.5 text-right font-mono font-bold">{formatPrice(mark)}</td>
                <td className="px-3 py-2.5 text-right">
                  <span className={`font-mono text-[10px] ${nearLiq?"text-red-400 font-bold animate-pulse":"text-muted-foreground"}`}>
                    {formatPrice(liq)}{nearLiq&&<span className="ml-1 text-[8px] bg-red-500/20 px-1 rounded">⚠ {liqDist?.toFixed(1)}%</span>}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right"><span className="text-amber-400 font-bold text-[10px] bg-amber-400/10 px-1.5 py-0.5 rounded">{p.leverage}×</span></td>
                <td className="px-3 py-2.5 text-right text-muted-foreground capitalize text-[10px]">{p.marginType}</td>
                <td className="px-3 py-2.5 text-right font-mono">${formatPrice(p.margin)}</td>
                <td className="px-3 py-2.5 text-right"><span className={`font-mono font-bold ${pnl>=0?"text-emerald-400":"text-red-400"}`}>{pnl>=0?"+":""}{pnl.toFixed(4)} USDT</span></td>
                <td className="px-3 py-2.5 text-right"><span className={`text-[10px] font-bold ${roi>=0?"text-emerald-400":"text-red-400"}`}>{roi>=0?"+":""}{roi.toFixed(2)}%</span></td>
                <td className="px-3 py-2.5"><button onClick={()=>onClose(p.id,mark)} className="text-xs px-2 py-1 rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 font-bold border border-red-500/20 transition-all">Close</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─── FUNDING PANEL ────────────────────────────────────────────────────────────

function FundingPanel({rates}:{rates:FundingRate[]}) {
  if(!rates.length)return <div className="flex flex-col items-center justify-center py-8 text-muted-foreground gap-1"><Clock className="h-6 w-6 opacity-20"/><p className="text-xs">No funding history</p></div>;
  return (
    <table className="w-full text-xs min-w-[400px]">
      <thead><tr className="text-muted-foreground border-b border-border/40 text-[10px]">
        {["Symbol","Rate","Mark Price","Index Price","Time"].map((h,i)=><th key={i} className={`px-3 py-2 font-semibold uppercase ${i===0?"text-left":"text-right"}`}>{h}</th>)}
      </tr></thead>
      <tbody>
        {rates.slice(0,20).map(r=>{
          const rate=parseFloat(r.rate);
          return (
            <tr key={r.id} className="border-b border-border/30 hover:bg-muted/10">
              <td className="px-3 py-2 font-bold font-mono">{r.symbol}</td>
              <td className={`px-3 py-2 text-right font-mono font-bold ${rate>=0?"text-emerald-400":"text-red-400"}`}>{rate>=0?"+":""}{(rate*100).toFixed(4)}%</td>
              <td className="px-3 py-2 text-right font-mono text-muted-foreground">{r.markPrice?formatPrice(r.markPrice):"—"}</td>
              <td className="px-3 py-2 text-right font-mono text-muted-foreground">{r.indexPrice?formatPrice(r.indexPrice):"—"}</td>
              <td className="px-3 py-2 text-right text-muted-foreground">{formatDate(r.fundingTime)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// ─── HISTORY PANEL ────────────────────────────────────────────────────────────

function HistoryPanel({positions}:{positions:FuturesPosition[]}) {
  const closed=positions.filter(p=>p.status!=="open");
  if(!closed.length)return <div className="flex flex-col items-center justify-center py-8 text-muted-foreground gap-1"><History className="h-6 w-6 opacity-20"/><p className="text-xs">No position history</p></div>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs min-w-[600px]">
        <thead><tr className="text-muted-foreground border-b border-border/40 text-[10px]">
          {["Symbol","Side","Size","Entry","Status","Realized PnL","Date"].map((h,i)=><th key={i} className={`px-3 py-2 font-semibold uppercase ${i===0||i===4?"text-left":"text-right"}`}>{h}</th>)}
        </tr></thead>
        <tbody>
          {closed.slice(0,20).map(p=>{
            const rpnl=parseFloat(p.realizedPnl??"0");
            return (
              <tr key={p.id} className="border-b border-border/30 hover:bg-muted/10">
                <td className="px-3 py-2 font-bold font-mono">{p.symbol}</td>
                <td className={`px-3 py-2 text-right font-bold ${p.side==="long"?"text-emerald-400":"text-red-400"}`}>{p.side}</td>
                <td className="px-3 py-2 text-right font-mono">{parseFloat(p.size).toFixed(4)}</td>
                <td className="px-3 py-2 text-right font-mono">{formatPrice(p.entryPrice)}</td>
                <td className="px-3 py-2"><span className={`px-1.5 py-0.5 rounded text-[9px] font-bold capitalize ${p.status==="closed"?"bg-muted text-muted-foreground":"bg-red-500/10 text-red-400"}`}>{p.status}</span></td>
                <td className={`px-3 py-2 text-right font-mono font-bold ${rpnl>=0?"text-emerald-400":"text-red-400"}`}>{rpnl>=0?"+":""}{rpnl.toFixed(4)}</td>
                <td className="px-3 py-2 text-right text-muted-foreground">{formatDate(p.createdAt)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─── BOTTOM PANEL ─────────────────────────────────────────────────────────────

function FuturesBottomPanel({positions,allPositions,fundingRates,ticker,loading,onClose,onRefresh}:{
  positions:FuturesPosition[];allPositions:FuturesPosition[];fundingRates:FundingRate[];ticker:any;loading:boolean;onClose:(id:string,price:number)=>void;onRefresh:()=>void;
}) {
  const {activeBottomTab:tab,setActiveBottomTab:setTab}=useFuturesStore();
  const openCount=positions.filter(p=>p.status==="open").length;
  const TABS=[
    {k:"positions" as const,l:`Positions${openCount?` (${openCount})`:""}`,I:Activity},
    {k:"orders" as const,l:"Open Orders",I:RefreshCw},
    {k:"history" as const,l:"History",I:History},
    {k:"funding" as const,l:"Funding",I:Clock},
  ];
  return (
    <div className="flex flex-col border-t border-border/50 h-full">
      <div className="flex items-center gap-1 px-3 border-b border-border/40 bg-muted/5 shrink-0">
        {TABS.map(({k,l,I})=>(
          <button key={k} onClick={()=>setTab(k)} className={`flex items-center gap-1.5 py-2.5 px-3 text-xs font-bold border-b-2 transition-all ${tab===k?"border-primary text-foreground":"border-transparent text-muted-foreground hover:text-foreground"}`}>
            <I className="h-3 w-3"/>{l}
          </button>
        ))}
        {(tab==="history"||tab==="funding")&&<button className="ml-auto text-[10px] text-muted-foreground hover:text-foreground font-bold px-2 py-1 rounded hover:bg-muted/30 flex items-center gap-1"><Download className="h-3 w-3"/>Export</button>}
        {tab==="positions"&&openCount>0&&<button className="ml-auto text-[10px] text-red-400 hover:text-red-300 font-bold px-2 py-1 rounded hover:bg-red-400/10">Close All</button>}
      </div>
      <div className="flex-1 overflow-y-auto">
        {tab==="positions"&&<PositionsPanel positions={positions} ticker={ticker} loading={loading} onClose={onClose}/>}
        {tab==="orders"&&<div className="flex flex-col items-center justify-center py-8 gap-1 text-muted-foreground"><RefreshCw className="h-6 w-6 opacity-20"/><p className="text-xs">No conditional orders</p></div>}
        {tab==="history"&&<HistoryPanel positions={allPositions}/>}
        {tab==="funding"&&<FundingPanel rates={fundingRates}/>}
      </div>
    </div>
  );
}

// ─── MARKET SELECTOR ─────────────────────────────────────────────────────────

function FuturesMarketSelector({currentSymbol}:{currentSymbol:string}) {
  const {data:tickers}=useListTickers({query:{refetchInterval:5000}as any});
  const {favorites,toggleFavorite}=useFuturesStore();
  const [search,setSearch]=useState("");
  const [cat,setCat]=useState<"all"|"favorites"|"trending">("all");
  const allTickers=useMemo(()=>{
    const arr=Array.isArray(tickers)?tickers.filter(t=>FUTURES_SYMBOLS.includes(t.symbol??"")):[];
    let list=[...arr];
    if(cat==="favorites")list=list.filter(t=>favorites.includes(t.symbol??""));
    else if(cat==="trending")list=[...list].sort((a,b)=>Math.abs(parseFloat(b.priceChangePercent??"0"))-Math.abs(parseFloat(a.priceChangePercent??"0"))).slice(0,8);
    if(search.trim())list=list.filter(t=>(t.symbol??"").toLowerCase().includes(search.toLowerCase()));
    return list;
  },[tickers,cat,search,favorites]);
  return (
    <div className="flex flex-col h-full border-r border-border/50 bg-card/20 overflow-hidden">
      <div className="px-3 py-2 border-b border-border/50 shrink-0">
        <div className="relative"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search…" className="w-full pl-7 pr-3 py-1.5 text-xs bg-muted/40 border border-border/50 rounded-lg focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground/60"/></div>
      </div>
      <div className="flex border-b border-border/50 shrink-0">
        {(["all","favorites","trending"] as const).map(c=>(
          <button key={c} onClick={()=>setCat(c)} className={`flex-1 py-2 text-[10px] font-bold capitalize border-b-2 transition-all ${cat===c?"border-primary text-primary":"border-transparent text-muted-foreground hover:text-foreground"}`}>{c}</button>
        ))}
      </div>
      <div className="grid grid-cols-3 text-[9px] font-semibold text-muted-foreground/60 uppercase tracking-wider px-3 py-1.5 border-b border-border/30 shrink-0">
        <span>Pair</span><span className="text-right">Price</span><span className="text-right">24h %</span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {allTickers.map(t=>{
          const sym=t.symbol??"", isFav=favorites.includes(sym), isCurr=sym===currentSymbol;
          const change=parseFloat(t.priceChangePercent??"0");
          return (
            <Link key={sym} href={`/futures/${sym}`} onClick={()=>useFuturesStore.getState().addRecentlyViewed(sym)}>
              <div className={`group flex items-center px-3 py-2 cursor-pointer transition-all hover:bg-muted/20 border-l-2 ${isCurr?"bg-primary/8 border-primary":"border-transparent"}`}>
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <button onClick={e=>{e.preventDefault();e.stopPropagation();toggleFavorite(sym);}} className={`shrink-0 transition-all ${isFav?"text-amber-400":"text-muted-foreground/20 group-hover:text-muted-foreground/50"}`}>
                    <Star className={`h-3 w-3 ${isFav?"fill-amber-400":""}`}/>
                  </button>
                  <div><span className="text-xs font-bold">{sym.replace("USDT","")}</span><span className="text-[8px] text-muted-foreground ml-0.5">PERP</span></div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] font-mono font-semibold tabular-nums">{formatPrice(t.lastPrice,parseFloat(t.lastPrice??"0")<1?4:2)}</div>
                  <div className={`text-[9px] font-bold ${change>=0?"text-emerald-400":"text-red-400"}`}>{formatChange(t.priceChangePercent)}</div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// ─── FUTURES HEADER ───────────────────────────────────────────────────────────

function FuturesHeader({symbol,ticker,wsConnected}:{symbol:string;ticker:any;wsConnected:boolean}) {
  const {favorites,toggleFavorite,showMarketSelector,setShowMarketSelector}=useFuturesStore();
  const [,navigate]=useLocation();
  const isFav=favorites.includes(symbol);
  const isPos=parseFloat(ticker?.priceChangePercent??"0")>=0;
  const mark=parseFloat(ticker?.lastPrice??"0");
  const index=mark*(1+Math.sin(Date.now()/10000)*0.0002);
  const STATS=[
    {l:"24h Change",v:formatChange(ticker?.priceChangePercent),c:getChangeClass(ticker?.priceChangePercent)},
    {l:"24h High",v:`$${formatPrice(ticker?.highPrice)}`,c:"text-emerald-400"},
    {l:"24h Low",v:`$${formatPrice(ticker?.lowPrice)}`,c:"text-red-400"},
    {l:"24h Vol",v:formatVolume(ticker?.volume),c:""},
    {l:"Index Price",v:`$${formatPrice(index)}`,c:"text-muted-foreground"},
  ];
  return (
    <div className="flex items-center gap-3 px-3 py-2 border-b border-border/50 bg-card/40 backdrop-blur-sm shrink-0 overflow-x-auto">
      <button onClick={()=>setShowMarketSelector(!showMarketSelector)} className="text-muted-foreground hover:text-foreground p-1 rounded transition-colors shrink-0">
        {showMarketSelector?<ChevronLeft className="h-4 w-4"/>:<ChevronRight className="h-4 w-4"/>}
      </button>
      <div className="flex items-center gap-2 shrink-0">
        <Select value={symbol} onValueChange={v=>navigate(`/futures/${v}`)}>
          <SelectTrigger className="border-0 bg-transparent p-0 h-auto focus:ring-0 w-auto gap-1.5 text-sm font-black">
            <SelectValue><span>{symbol.replace("USDT","")}<span className="text-muted-foreground text-xs font-normal">/USDT</span></span></SelectValue>
          </SelectTrigger>
          <SelectContent>{FUTURES_SYMBOLS.map(s=><SelectItem key={s} value={s}>{s} Perpetual</SelectItem>)}</SelectContent>
        </Select>
        <span className="text-[9px] bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded font-bold">PERP</span>
        <button onClick={()=>toggleFavorite(symbol)} className={`transition-all ${isFav?"text-amber-400":"text-muted-foreground hover:text-amber-400"}`}>
          <Star className={`h-4 w-4 ${isFav?"fill-amber-400":""}`}/>
        </button>
      </div>
      <div className="flex items-baseline gap-1.5 shrink-0">
        <span className={`text-2xl font-black font-mono tabular-nums ${isPos?"text-emerald-400":"text-red-400"}`}>{formatPrice(ticker?.lastPrice)}</span>
        <span className="text-xs text-muted-foreground">USDT</span>
      </div>
      {STATS.map(({l,v,c})=>(
        <div key={l} className="hidden lg:flex flex-col shrink-0">
          <span className="text-[9px] text-muted-foreground uppercase tracking-wide">{l}</span>
          <span className={`text-xs font-mono font-bold tabular-nums ${c}`}>{v}</span>
        </div>
      ))}
      <FundingCountdown rate={FUNDING_RATE}/>
      <div className="ml-auto flex items-center gap-2 shrink-0">
        <Link href={`/trade/${symbol}`} className="text-[10px] text-muted-foreground hover:text-foreground border border-border/50 hover:border-border px-2 py-1 rounded font-bold transition-all">Spot ↗</Link>
        <div className={`flex items-center gap-1 text-[9px] px-2 py-1 rounded-full border font-bold ${wsConnected?"bg-emerald-500/10 border-emerald-500/20 text-emerald-400":"bg-muted border-border/40 text-muted-foreground"}`}>
          {wsConnected?<Wifi className="h-3 w-3"/>:<WifiOff className="h-3 w-3"/>}{wsConnected?"Live":"REST"}
        </div>
      </div>
    </div>
  );
}

// ─── MOBILE UI ────────────────────────────────────────────────────────────────

function MobileFuturesUI({symbol,ticker,positions,bids,asks,trades,loading,onClose,onRefresh}:any) {
  const [view,setView]=useState<"chart"|"book"|"orders">("chart");
  const [showForm,setShowForm]=useState(false);
  const mark=parseFloat(ticker?.lastPrice??"0");
  const open=(positions as FuturesPosition[]).filter(p=>p.status==="open");
  const totalPnl=open.reduce((s,p)=>s+calcPnl(p,mark),0);
  return (
    <div className="flex flex-col h-full relative">
      <div className="flex-1 overflow-hidden min-h-0">
        {view==="chart"&&(
          <div className="h-full flex flex-col">
            <div className="h-44 shrink-0 border-b border-border/50"><FuturesChart symbol={symbol} ticker={ticker}/></div>
            <div className="flex-1 overflow-y-auto">
              {open.length>0&&(
                <div className="p-3 bg-muted/10 border-b border-border/40">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold">Open Positions ({open.length})</span>
                    <span className={`text-xs font-bold font-mono ${totalPnl>=0?"text-emerald-400":"text-red-400"}`}>{totalPnl>=0?"+":""}{totalPnl.toFixed(4)} USDT</span>
                  </div>
                  {open.map(p=>{
                    const pnl=calcPnl(p,mark);
                    return (
                      <div key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/20 border border-border/40 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${p.side==="long"?"bg-emerald-500/15 text-emerald-400":"bg-red-500/15 text-red-400"}`}>{p.side==="long"?"▲":"▼"}</span>
                          <span className="text-xs font-mono font-bold">{p.symbol}</span>
                          <span className="text-[9px] text-amber-400 bg-amber-400/10 px-1 rounded">{p.leverage}×</span>
                        </div>
                        <div className="text-right">
                          <div className={`text-xs font-mono font-bold ${pnl>=0?"text-emerald-400":"text-red-400"}`}>{pnl>=0?"+":""}{pnl.toFixed(4)}</div>
                          <button onClick={()=>onClose(p.id,mark)} className="text-[9px] text-red-400 font-bold hover:text-red-300">Close</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
        {view==="book"&&<div className="h-full overflow-hidden"><FuturesOrderBook bids={bids} asks={asks} ticker={ticker}/></div>}
        {view==="orders"&&<FuturesBottomPanel positions={positions} allPositions={positions} fundingRates={[]} ticker={ticker} loading={loading} onClose={onClose} onRefresh={onRefresh}/>}
      </div>
      <div className="flex border-t border-border/50 bg-card/60 backdrop-blur-sm shrink-0">
        {[{k:"chart" as const,l:"Chart",I:CandlestickChart},{k:"book" as const,l:"Book",I:BookOpen},{k:"orders" as const,l:`Orders(${open.length})`,I:Activity}].map(({k,l,I})=>(
          <button key={k} onClick={()=>setView(k)} className={`flex-1 flex flex-col items-center justify-center py-2 text-[10px] font-bold gap-1 transition-all ${view===k?"text-primary":"text-muted-foreground"}`}><I className="h-4 w-4"/>{l}</button>
        ))}
      </div>
      {!showForm&&(
        <div className="fixed bottom-[calc(56px+env(safe-area-inset-bottom))] left-0 right-0 flex gap-2 px-4 py-2 z-40">
          <button onClick={()=>setShowForm(true)} className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm rounded-xl shadow-lg shadow-emerald-500/30 active:scale-95">Long {symbol.replace("USDT","")}</button>
          <button onClick={()=>setShowForm(true)} className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-black text-sm rounded-xl shadow-lg shadow-red-500/30 active:scale-95">Short {symbol.replace("USDT","")}</button>
        </div>
      )}
      {showForm&&(
        <div className="fixed inset-0 z-50 flex flex-col bg-background">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border/50 shrink-0">
            <span className="font-bold">{symbol} Perpetual</span>
            <button onClick={()=>setShowForm(false)} className="p-1.5 hover:bg-muted rounded-lg"><X className="h-5 w-5"/></button>
          </div>
          <div className="flex-1 overflow-y-auto"><FuturesOrderForm symbol={symbol} ticker={ticker} onOpened={()=>{setShowForm(false);onRefresh();}}/></div>
        </div>
      )}
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

export default function FuturesPage() {
  const {symbol:ps}=useParams<{symbol?:string}>();
  const symbol=(ps??"BTCUSDT").toUpperCase();
  const {activeRightTab,setActiveRightTab,showMarketSelector}=useFuturesStore();
  const {user}=useAuth();
  const {toast}=useToast();

  const [positions,setPositions]=useState<FuturesPosition[]>([]);
  const [fundingRates,setFundingRates]=useState<FundingRate[]>([]);
  const [loading,setLoading]=useState(true);
  const [liqForChart,setLiqForChart]=useState<number|undefined>();

  const {data:ticker}=useGetTicker(symbol,{query:{refetchInterval:2000}as any});
  const {data:restBook}=useGetOrderBook(symbol,undefined,{query:{refetchInterval:3000}as any});
  const {data:restTrades}=useGetRecentTrades(symbol,undefined,{query:{refetchInterval:3000}as any});
  const {data:wallet}=useGetWalletBalances({query:{enabled:!!user,refetchInterval:10000}as any});
  const {ticker:wsTicker,orderBook:wsBook,recentTrades:wsTrades,connected:wsConnected}=useTradeWebSocket(symbol);

  const effectiveTicker=wsTicker?{...ticker,...wsTicker}:ticker;
  const bids:[string,string][]=wsBook?.bids??(restBook as any)?.bids??[];
  const asks:[string,string][]=wsBook?.asks??(restBook as any)?.asks??[];
  const trades=wsTrades.length?wsTrades:(Array.isArray(restTrades)?restTrades:[]);

  const load=useCallback(async()=>{
    if(!user){setLoading(false);return;}
    try {
      const [pr,fr]=await Promise.all([apiClient.get("/api/v1/futures/history"),apiClient.get("/api/v1/futures/funding-rates")]);
      const all=pr.data?.positions??[];
      setPositions(all);
      const openForSymbol=all.filter((p:FuturesPosition)=>p.status==="open"&&p.symbol===symbol);
      if(openForSymbol.length>0){const liq=parseFloat(openForSymbol[0].liquidationPrice??"0");setLiqForChart(liq>0?liq:undefined);}
      else setLiqForChart(undefined);
      setFundingRates(fr.data?.rates??[]);
    } catch{}finally{setLoading(false);}
  },[user,symbol]);

  useEffect(()=>{load();},[load]);
  useEffect(()=>{useFuturesStore.getState().addRecentlyViewed(symbol);},[symbol]);

  const mark=parseFloat(effectiveTicker?.lastPrice??"0");

  const handleClose=useCallback(async(id:string,price:number)=>{
    try{
      await apiClient.patch(`/api/v1/futures/positions/${id}/close`,{closePrice:price});
      toast({title:"✓ Position closed",description:`Closed at $${price.toFixed(2)}`});
      load();
    }catch{toast({variant:"destructive",title:"Failed to close position"});}
  },[load,toast]);

  const openPositions=positions.filter(p=>p.status==="open");
  const RIGHT_TABS=[{key:"book" as const,l:"Book",I:BookOpen},{key:"trades" as const,l:"Trades",I:History},{key:"depth" as const,l:"Depth",I:Activity}];

  return (
    <>
      {/* DESKTOP */}
      <div className="hidden md:flex flex-col h-screen overflow-hidden bg-background">
        <FuturesHeader symbol={symbol} ticker={effectiveTicker} wsConnected={wsConnected}/>
        {user&&openPositions.length>0&&<RiskSummaryBar positions={openPositions} ticker={effectiveTicker} wallet={wallet}/>}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {showMarketSelector&&<div className="w-[220px] shrink-0 overflow-hidden"><FuturesMarketSelector currentSymbol={symbol}/></div>}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <FuturesChart symbol={symbol} ticker={effectiveTicker} liqPrice={liqForChart}/>
            <div className="h-56 shrink-0 overflow-hidden">
              <FuturesBottomPanel positions={openPositions} allPositions={positions} fundingRates={fundingRates} ticker={effectiveTicker} loading={loading} onClose={handleClose} onRefresh={load}/>
            </div>
          </div>
          <div className="w-[240px] shrink-0 flex flex-col border-l border-border/50 overflow-hidden">
            <div className="flex border-b border-border/50 shrink-0 bg-muted/5">
              {RIGHT_TABS.map(({key,l,I})=>(
                <button key={key} onClick={()=>setActiveRightTab(key)} className={`flex-1 flex items-center justify-center gap-1 py-2 text-[10px] font-bold transition-all border-b-2 ${activeRightTab===key?"text-foreground bg-muted/20 border-primary":"text-muted-foreground hover:text-foreground border-transparent"}`}>
                  <I className="h-3 w-3"/>{l}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-hidden min-h-0">
              {activeRightTab==="book"&&<FuturesOrderBook bids={bids} asks={asks} ticker={effectiveTicker}/>}
              {activeRightTab==="trades"&&<FuturesRecentTrades trades={trades}/>}
              {activeRightTab==="depth"&&<div className="h-full p-2"><DepthChart bids={bids} asks={asks} currentPrice={mark}/></div>}
            </div>
          </div>
          <div className="w-[300px] shrink-0 border-l border-border/50 flex flex-col overflow-hidden">
            <FuturesOrderForm symbol={symbol} ticker={effectiveTicker} onOpened={load}/>
          </div>
        </div>
      </div>

      {/* MOBILE */}
      <div className="flex md:hidden flex-col h-screen overflow-hidden bg-background">
        <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border/50 bg-card/40 shrink-0">
          <Link href="/markets" className="text-muted-foreground"><ChevronLeft className="h-5 w-5"/></Link>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-black">{symbol.replace("USDT","")}/USDT</span>
              <span className="text-[9px] bg-primary/10 text-primary border border-primary/20 px-1 py-0.5 rounded font-bold">PERP</span>
            </div>
            <div className={`text-xs font-bold ${parseFloat(effectiveTicker?.priceChangePercent??"0")>=0?"text-emerald-400":"text-red-400"}`}>
              {formatPrice(effectiveTicker?.lastPrice)} · {formatChange(effectiveTicker?.priceChangePercent)}
            </div>
          </div>
          <div className={`ml-auto flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded-full border font-bold ${wsConnected?"bg-emerald-500/10 border-emerald-500/20 text-emerald-400":"bg-muted border-border/40 text-muted-foreground"}`}>
            {wsConnected?<Wifi className="h-3 w-3"/>:<WifiOff className="h-3 w-3"/>}
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">
          <MobileFuturesUI symbol={symbol} ticker={effectiveTicker} positions={positions} bids={bids} asks={asks} trades={trades} loading={loading} onClose={handleClose} onRefresh={load}/>
        </div>
      </div>
    </>
  );
}
