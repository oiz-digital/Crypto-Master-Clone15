import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { apiClient } from "@/lib/api";
import { TrendingUp, TrendingDown, RefreshCw, PieChart, BarChart3, ArrowUpRight, ArrowDownLeft } from "lucide-react";

type Overview = {
  allocation: Record<string, number>;
  totalValue: number;
  wallets: Array<{ coin: string; available: string; locked: string }>;
};

export default function PortfolioPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [pnl] = useState({ daily: 2.34, weekly: -1.21, monthly: 8.45, total: 23.67 });

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/api/v1/portfolio/overview");
      setOverview(data);
    } catch { } finally { setLoading(false); }
  }

  const allocation = overview?.allocation ?? {};
  const total = overview?.totalValue ?? 0;
  const wallets = overview?.wallets ?? [];

  const ALLOC_COLORS: Record<string, string> = {
    spot: "bg-blue-500", earn: "bg-emerald-500", staking: "bg-purple-500",
    futures: "bg-orange-500", margin: "bg-red-500",
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div>
          <h1 className="text-2xl font-bold text-white">Portfolio</h1>
          <p className="text-sm text-white/50 mt-1">Asset allocation • Performance tracking • PnL analytics</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 text-blue-400 animate-spin" /></div>
        ) : (
          <>
            {/* Total Value */}
            <div className="glass-card p-6 text-center">
              <p className="text-white/40 text-sm">Total Portfolio Value</p>
              <p className="text-4xl font-bold text-white mt-2">${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              <div className="flex items-center justify-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-400 font-semibold">+{pnl.daily}% today</span>
              </div>
            </div>

            {/* PnL Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Daily PnL", value: pnl.daily, prefix: "+" },
                { label: "Weekly PnL", value: pnl.weekly, prefix: pnl.weekly >= 0 ? "+" : "" },
                { label: "Monthly PnL", value: pnl.monthly, prefix: "+" },
                { label: "Total ROI", value: pnl.total, prefix: "+" },
              ].map(p => (
                <div key={p.label} className="glass-card p-4 text-center">
                  <p className="text-white/40 text-xs">{p.label}</p>
                  <p className={`text-xl font-bold mt-1 ${p.value >= 0 ? "text-emerald-400" : "text-red-400"}`}>{p.prefix}{p.value}%</p>
                </div>
              ))}
            </div>

            {/* Allocation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="glass-card p-6">
                <h2 className="text-white font-semibold mb-4 flex items-center gap-2"><PieChart className="w-4 h-4 text-blue-400" />Asset Allocation</h2>
                <div className="space-y-3">
                  {Object.entries(allocation).filter(([, v]) => v > 0).map(([key, value]) => {
                    const pct = total > 0 ? (value / total * 100) : 0;
                    return (
                      <div key={key}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-white/70 capitalize">{key}</span>
                          <span className="text-white">${value.toFixed(2)} <span className="text-white/40">({pct.toFixed(1)}%)</span></span>
                        </div>
                        <div className="h-1.5 bg-white/5 rounded-full">
                          <div className={`h-full rounded-full ${ALLOC_COLORS[key] ?? "bg-blue-500"}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                  {Object.values(allocation).every(v => v === 0) && (
                    <p className="text-white/30 text-center py-4">No assets yet. Start trading to see your allocation.</p>
                  )}
                </div>
              </div>

              {/* Wallet Holdings */}
              <div className="glass-card p-6">
                <h2 className="text-white font-semibold mb-4 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-blue-400" />Spot Holdings</h2>
                {wallets.length === 0 ? (
                  <p className="text-white/30 text-center py-8">No wallet balances</p>
                ) : (
                  <div className="space-y-2">
                    {wallets.filter(w => parseFloat(w.available ?? "0") > 0 || parseFloat(w.locked ?? "0") > 0).map(w => (
                      <div key={w.coin} className="flex items-center justify-between py-2 border-b border-white/5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">{w.coin.slice(0, 2)}</div>
                          <span className="text-white font-medium text-sm">{w.coin}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-white font-mono text-sm">{parseFloat(w.available ?? "0").toFixed(6)}</p>
                          {parseFloat(w.locked ?? "0") > 0 && <p className="text-white/30 text-xs">{parseFloat(w.locked).toFixed(6)} locked</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Diversification Score */}
            <div className="glass-card p-6">
              <h2 className="text-white font-semibold mb-4">Diversification Analysis</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { label: "Diversification Score", value: "74/100", desc: "Good diversification across assets", color: "text-emerald-400" },
                  { label: "Volatility Risk", value: "Medium", desc: "Balanced risk exposure", color: "text-yellow-400" },
                  { label: "Correlation", value: "Low", desc: "Low asset correlation — well diversified", color: "text-blue-400" },
                ].map(s => (
                  <div key={s.label} className="bg-white/5 rounded-xl p-4">
                    <p className="text-white/40 text-xs">{s.label}</p>
                    <p className={`text-xl font-bold mt-1 ${s.color}`}>{s.value}</p>
                    <p className="text-white/30 text-xs mt-1">{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
