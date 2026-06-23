import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { apiClient } from "@/lib/api";
import { Flame, TrendingUp, TrendingDown, BarChart3, Sparkles, RefreshCw, Globe } from "lucide-react";

type Ticker = { symbol: string; lastPrice: string; priceChangePercent24h: string; volume24h: string; };
type Sector = { name: string; change: string; coins: string[]; };

export default function InsightsPage() {
  const [trending, setTrending] = useState<Ticker[]>([]);
  const [hot, setHot] = useState<Ticker[]>([]);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const [{ data: t }, { data: h }, { data: s }, { data: o }] = await Promise.all([
        apiClient.get("/api/v1/insights/trending"),
        apiClient.get("/api/v1/insights/hot-coins"),
        apiClient.get("/api/v1/insights/sectors"),
        apiClient.get("/api/v1/insights/market-overview"),
      ]);
      setTrending(t.trending ?? []);
      setHot(h.hotCoins ?? []);
      setSectors(s.sectors ?? []);
      setOverview(o);
    } catch { } finally { setLoading(false); }
  }

  const MOCK_TRENDING: Ticker[] = [
    { symbol: "SOLUSDT", lastPrice: "178.32", priceChangePercent24h: "12.4", volume24h: "2100000000" },
    { symbol: "AVAXUSDT", lastPrice: "39.82", priceChangePercent24h: "8.7", volume24h: "890000000" },
    { symbol: "LINKUSDT", lastPrice: "18.94", priceChangePercent24h: "6.2", volume24h: "760000000" },
    { symbol: "DOTUSDT", lastPrice: "7.82", priceChangePercent24h: "5.1", volume24h: "540000000" },
    { symbol: "MATICUSDT", lastPrice: "0.78", priceChangePercent24h: "-3.2", volume24h: "420000000" },
  ];

  const displayTrending = trending.length > 0 ? trending : MOCK_TRENDING;
  const displayHot = hot.length > 0 ? hot : MOCK_TRENDING.slice(0).reverse();
  const displaySectors: Sector[] = sectors.length > 0 ? sectors : [
    { name: "DeFi", change: "+3.2%", coins: ["UNI", "AAVE", "COMP"] },
    { name: "Layer 1", change: "+1.8%", coins: ["ETH", "SOL", "AVAX"] },
    { name: "Layer 2", change: "+5.1%", coins: ["MATIC", "ARB", "OP"] },
    { name: "Meme", change: "-2.4%", coins: ["DOGE", "SHIB"] },
    { name: "AI", change: "+7.3%", coins: ["FET", "AGIX"] },
    { name: "Gaming", change: "+4.2%", coins: ["AXS", "SAND", "MANA"] },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Sparkles className="w-6 h-6 text-yellow-400" />Market Insights</h1>
          <p className="text-sm text-white/50 mt-1">Trending pairs • Hot coins • Sector analysis • Market overview</p>
        </div>

        {/* Market Overview */}
        {overview && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass-card p-4 text-center"><p className="text-white/40 text-xs">Total Volume 24h</p><p className="text-white font-bold">${((overview.totalVolume ?? 0) / 1e9).toFixed(2)}B</p></div>
            <div className="glass-card p-4 text-center"><p className="text-white/40 text-xs">Markets</p><p className="text-white font-bold">{overview.totalMarkets ?? 0}</p></div>
            <div className="glass-card p-4 text-center"><p className="text-white/40 text-xs">Top Gainer</p><p className="text-emerald-400 font-bold">{overview.gainers?.[0]?.symbol?.replace("USDT", "") ?? "—"} +{parseFloat(overview.gainers?.[0]?.priceChangePercent24h ?? "0").toFixed(1)}%</p></div>
            <div className="glass-card p-4 text-center"><p className="text-white/40 text-xs">Top Loser</p><p className="text-red-400 font-bold">{overview.losers?.[0]?.symbol?.replace("USDT", "") ?? "—"} {parseFloat(overview.losers?.[0]?.priceChangePercent24h ?? "0").toFixed(1)}%</p></div>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 text-blue-400 animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {/* Trending */}
            <div className="glass-card p-5">
              <h2 className="text-white font-semibold mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-emerald-400" />Trending</h2>
              <div className="space-y-3">
                {displayTrending.slice(0, 5).map((t, i) => (
                  <div key={t.symbol} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-white/30 text-xs w-4">{i + 1}</span>
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                        {t.symbol.slice(0, 2)}
                      </div>
                      <span className="text-white font-medium text-sm">{t.symbol.replace("USDT", "")}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-white/70 text-sm font-mono">${parseFloat(t.lastPrice).toLocaleString()}</p>
                      <p className={`text-xs font-semibold ${parseFloat(t.priceChangePercent24h ?? "0") >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                        {parseFloat(t.priceChangePercent24h ?? "0") >= 0 ? "+" : ""}{parseFloat(t.priceChangePercent24h ?? "0").toFixed(2)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hot by Volume */}
            <div className="glass-card p-5">
              <h2 className="text-white font-semibold mb-4 flex items-center gap-2"><Flame className="w-4 h-4 text-orange-400" />Hot by Volume</h2>
              <div className="space-y-3">
                {displayHot.slice(0, 5).map((t, i) => (
                  <div key={t.symbol} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-white/30 text-xs w-4">{i + 1}</span>
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center text-white text-xs font-bold">
                        {t.symbol.slice(0, 2)}
                      </div>
                      <span className="text-white font-medium text-sm">{t.symbol.replace("USDT", "")}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-white/70 text-xs">${((parseFloat(t.volume24h ?? "0")) / 1e6).toFixed(0)}M Vol</p>
                      <p className={`text-xs font-semibold ${parseFloat(t.priceChangePercent24h ?? "0") >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                        {parseFloat(t.priceChangePercent24h ?? "0") >= 0 ? "+" : ""}{parseFloat(t.priceChangePercent24h ?? "0").toFixed(2)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Sector Analysis */}
            <div className="glass-card p-5">
              <h2 className="text-white font-semibold mb-4 flex items-center gap-2"><Globe className="w-4 h-4 text-blue-400" />Sector Analysis</h2>
              <div className="space-y-3">
                {displaySectors.map(s => {
                  const isPos = s.change.startsWith("+");
                  return (
                    <div key={s.name} className="flex items-center justify-between">
                      <div>
                        <p className="text-white font-medium text-sm">{s.name}</p>
                        <p className="text-white/30 text-xs">{s.coins.join(", ")}</p>
                      </div>
                      <span className={`text-sm font-bold ${isPos ? "text-emerald-400" : "text-red-400"}`}>{s.change}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Fear & Greed Placeholder */}
        <div className="glass-card p-6">
          <h2 className="text-white font-semibold mb-4 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-purple-400" />Fear & Greed Index</h2>
          <div className="flex items-center gap-6">
            <div className="relative w-24 h-24">
              <div className="absolute inset-0 rounded-full bg-gradient-conic from-red-500 via-yellow-500 to-emerald-500 opacity-30" />
              <div className="absolute inset-2 rounded-full bg-[#0d1117] flex items-center justify-center">
                <div className="text-center"><p className="text-2xl font-bold text-yellow-400">62</p><p className="text-xs text-white/40">Greed</p></div>
              </div>
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex justify-between text-xs text-white/40 mb-1"><span>Extreme Fear</span><span>Extreme Greed</span></div>
              <div className="h-3 bg-gradient-to-r from-red-500 via-yellow-500 to-emerald-500 rounded-full relative">
                <div className="absolute w-3 h-3 bg-white rounded-full border-2 border-[#0d1117] top-0 transform -translate-y-0 -translate-x-1/2" style={{ left: "62%" }} />
              </div>
              <p className="text-white/50 text-xs mt-2">Market sentiment is currently in the "Greed" zone. Investors show strong confidence but elevated risk appetite.</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
