import { useRef, useState, useCallback, useEffect } from "react";

interface DepthEntry { price: number; size: number; total: number }

interface TooltipState { x: number; y: number; price: number; total: number; side: "bid" | "ask" }

interface Props {
  bids: [string, string][];
  asks: [string, string][];
  currentPrice?: number;
}

function buildDepth(entries: [string, string][], side: "bid" | "ask"): DepthEntry[] {
  const sorted = [...entries]
    .map(([p, q]) => ({ price: parseFloat(p), size: parseFloat(q) }))
    .filter((e) => e.price > 0 && e.size > 0)
    .sort((a, b) => side === "bid" ? b.price - a.price : a.price - b.price);

  let cum = 0;
  return sorted.slice(0, 60).map((e) => {
    cum += e.size;
    return { price: e.price, size: e.size, total: cum };
  });
}

export function DepthChart({ bids, asks, currentPrice }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [zoom, setZoom] = useState(1);
  const [dim, setDim] = useState({ w: 400, h: 160 });

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const e = entries[0];
      setDim({ w: e.contentRect.width, h: e.contentRect.height });
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const bidDepth = buildDepth(bids, "bid");
  const askDepth = buildDepth(asks, "ask");

  if (!bidDepth.length && !askDepth.length) {
    return (
      <div ref={containerRef} className="flex items-center justify-center h-full text-muted-foreground text-xs">
        Waiting for depth data…
      </div>
    );
  }

  const allPrices = [...bidDepth.map((d) => d.price), ...askDepth.map((d) => d.price)];
  const mid = currentPrice ?? ((allPrices[0] ?? 0) + (allPrices[allPrices.length - 1] ?? 0)) / 2;
  const spread = zoom;
  const priceRange = mid * 0.03 * spread;
  const minP = mid - priceRange;
  const maxP = mid + priceRange;

  const filteredBids = bidDepth.filter((d) => d.price >= minP);
  const filteredAsks = askDepth.filter((d) => d.price <= maxP);

  const maxTotal = Math.max(
    filteredBids[filteredBids.length - 1]?.total ?? 0,
    filteredAsks[filteredAsks.length - 1]?.total ?? 0,
    0.001
  );

  const W = dim.w, H = dim.h;
  const PAD = { t: 12, b: 24, l: 8, r: 8 };
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;

  const toX = (price: number) => PAD.l + ((price - minP) / (maxP - minP)) * innerW;
  const toY = (total: number) => PAD.t + innerH - (total / maxTotal) * innerH;

  const bidPath = (fill: boolean) => {
    if (!filteredBids.length) return "";
    const pts = [...filteredBids].reverse();
    let d = `M${toX(mid)},${PAD.t + innerH}`;
    pts.forEach((pt) => { d += ` L${toX(pt.price)},${toY(pt.total)}`; });
    if (fill) { d += ` L${toX(pts[pts.length - 1]?.price ?? minP)},${PAD.t + innerH} Z`; }
    return d;
  };

  const askPath = (fill: boolean) => {
    if (!filteredAsks.length) return "";
    const pts = filteredAsks;
    let d = `M${toX(mid)},${PAD.t + innerH}`;
    pts.forEach((pt) => { d += ` L${toX(pt.price)},${toY(pt.total)}`; });
    if (fill) { d += ` L${toX(pts[pts.length - 1]?.price ?? maxP)},${PAD.t + innerH} Z`; }
    return d;
  };

  const handleMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const price = minP + ((mx - PAD.l) / innerW) * (maxP - minP);
    const side: "bid" | "ask" = price < mid ? "bid" : "ask";
    const arr = side === "bid" ? [...filteredBids].reverse() : filteredAsks;
    const closest = arr.reduce((prev, curr) =>
      Math.abs(curr.price - price) < Math.abs(prev.price - price) ? curr : prev,
      arr[0] ?? { price: 0, size: 0, total: 0 }
    );
    if (closest) {
      setTooltip({ x: mx, y: toY(closest.total), price: closest.price, total: closest.total, side });
    }
  }, [filteredBids, filteredAsks, mid, minP, maxP, innerW, PAD.l]);

  const midX = toX(mid);
  const priceLabelCount = 5;
  const priceLabels = Array.from({ length: priceLabelCount }, (_, i) => {
    const p = minP + (i / (priceLabelCount - 1)) * (maxP - minP);
    return { price: p, x: toX(p) };
  });

  return (
    <div ref={containerRef} className="relative w-full h-full select-none">
      <div className="absolute top-1 right-2 flex items-center gap-1 z-10">
        {[2, 1, 0.5].map((z) => (
          <button
            key={z}
            onClick={() => setZoom(z)}
            className={`text-[9px] px-1.5 py-0.5 rounded font-bold border transition-all ${zoom === z ? "bg-primary/20 text-primary border-primary/30" : "border-border/40 text-muted-foreground hover:text-foreground"}`}
          >
            {z === 0.5 ? "0.5×" : z === 1 ? "1×" : "2×"}
          </button>
        ))}
      </div>

      <svg
        ref={svgRef}
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-full"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTooltip(null)}
      >
        <defs>
          <linearGradient id="bidGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity={0.25} />
            <stop offset="100%" stopColor="#10b981" stopOpacity={0.03} />
          </linearGradient>
          <linearGradient id="askGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ef4444" stopOpacity={0.25} />
            <stop offset="100%" stopColor="#ef4444" stopOpacity={0.03} />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((p) => (
          <line key={p} x1={PAD.l} y1={PAD.t + innerH * (1 - p)} x2={PAD.l + innerW} y2={PAD.t + innerH * (1 - p)}
            stroke="rgba(255,255,255,0.04)" strokeWidth={0.5} />
        ))}

        <path d={bidPath(true)} fill="url(#bidGrad)" />
        <path d={bidPath(false)} stroke="#10b981" strokeWidth={1.5} fill="none" />
        <path d={askPath(true)} fill="url(#askGrad)" />
        <path d={askPath(false)} stroke="#ef4444" strokeWidth={1.5} fill="none" />

        <line x1={midX} y1={PAD.t} x2={midX} y2={PAD.t + innerH}
          stroke="rgba(255,255,255,0.2)" strokeWidth={1} strokeDasharray="3,3" />

        {priceLabels.map((l, i) => (
          <text key={i} x={l.x} y={H - 4} textAnchor="middle"
            className="fill-muted-foreground" fontSize={9} opacity={0.6}>
            {l.price.toFixed(0)}
          </text>
        ))}

        {tooltip && (
          <>
            <line x1={tooltip.x} y1={PAD.t} x2={tooltip.x} y2={PAD.t + innerH}
              stroke="rgba(255,255,255,0.3)" strokeWidth={1} strokeDasharray="2,2" />
            <circle cx={tooltip.x} cy={tooltip.y} r={3}
              fill={tooltip.side === "bid" ? "#10b981" : "#ef4444"} />
          </>
        )}
      </svg>

      {tooltip && (
        <div
          className={`absolute z-20 text-[10px] px-2 py-1.5 rounded border pointer-events-none shadow-lg backdrop-blur-sm
            ${tooltip.side === "bid" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300" : "bg-red-500/10 border-red-500/20 text-red-300"}`}
          style={{
            left: Math.min(tooltip.x + 8, W - 110),
            top: Math.max(tooltip.y - 32, PAD.t),
          }}
        >
          <div className="font-mono font-bold">${tooltip.price.toFixed(2)}</div>
          <div className="text-muted-foreground">{tooltip.total.toFixed(4)} {tooltip.side === "bid" ? "bid" : "ask"}</div>
        </div>
      )}
    </div>
  );
}
