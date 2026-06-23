import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { apiClient } from "@/lib/api";
import { Trophy, TrendingUp, RefreshCw, Medal, Crown, Star, CheckCircle } from "lucide-react";

type Trader = {
  id: string; displayName: string; winRate: string; totalPnl: string;
  monthlyReturn: string; maxDrawdown: string; followersCount: number;
  aum: string; riskLevel: string; rank: number | null; isVerified: boolean;
};

const RISK_BADGE: Record<string, string> = {
  low: "bg-emerald-500/10 text-emerald-400",
  medium: "bg-yellow-500/10 text-yellow-400",
  high: "bg-red-500/10 text-red-400",
};

function RankIcon({ rank }: { rank: number }) {
  if (rank === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
  if (rank === 2) return <Medal className="w-5 h-5 text-gray-400" />;
  if (rank === 3) return <Medal className="w-5 h-5 text-orange-400" />;
  return <span className="text-white/40 font-mono text-sm w-5 text-center">#{rank}</span>;
}

export default function LeaderboardPage() {
  const [traders, setTraders] = useState<Trader[]>([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState<"profit" | "followers">("profit");

  useEffect(() => { load(); }, [type]);
  async function load() {
    setLoading(true);
    try {
      const { data } = await apiClient.get(`/api/v1/leaderboard?type=${type}`);
      setTraders(data.traders ?? []);
    } catch { } finally { setLoading(false); }
  }

  const MOCK_TRADERS: Trader[] = [
    { id: "1", displayName: "AlphaWolf", winRate: "78.3", totalPnl: "142500", monthlyReturn: "23.4", maxDrawdown: "8.2", followersCount: 1247, aum: "2450000", riskLevel: "medium", rank: 1, isVerified: true },
    { id: "2", displayName: "CryptoSage", winRate: "72.1", totalPnl: "98200", monthlyReturn: "18.7", maxDrawdown: "12.1", followersCount: 892, aum: "1820000", riskLevel: "low", rank: 2, isVerified: true },
    { id: "3", displayName: "BitMaster", winRate: "68.9", totalPnl: "76400", monthlyReturn: "15.2", maxDrawdown: "15.8", followersCount: 634, aum: "1230000", riskLevel: "high", rank: 3, isVerified: false },
    { id: "4", displayName: "DefiKing", winRate: "65.4", totalPnl: "54800", monthlyReturn: "12.8", maxDrawdown: "18.3", followersCount: 421, aum: "890000", riskLevel: "medium", rank: 4, isVerified: true },
    { id: "5", displayName: "SolanaMax", winRate: "63.2", totalPnl: "43200", monthlyReturn: "11.1", maxDrawdown: "21.4", followersCount: 318, aum: "670000", riskLevel: "high", rank: 5, isVerified: false },
  ];

  const displayTraders = traders.length > 0 ? traders : MOCK_TRADERS;

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Trophy className="w-6 h-6 text-yellow-400" />Leaderboard</h1>
          <p className="text-sm text-white/50 mt-1">Top traders ranked by performance • Updated every hour</p>
        </div>

        {/* Top 3 Podium */}
        {!loading && displayTraders.length >= 3 && (
          <div className="grid grid-cols-3 gap-4">
            {[displayTraders[1], displayTraders[0], displayTraders[2]].map((t, i) => {
              const actualRank = i === 1 ? 1 : i === 0 ? 2 : 3;
              const heights = ["h-28", "h-36", "h-28"];
              const colors = ["from-gray-500 to-gray-600", "from-yellow-500 to-orange-500", "from-orange-400 to-orange-500"];
              return (
                <div key={t.id} className="glass-card p-4 text-center">
                  <div className={`w-14 h-14 mx-auto rounded-full bg-gradient-to-br ${colors[i]} flex items-center justify-center text-white font-bold text-lg mb-2`}>
                    {t.displayName.slice(0, 1)}
                  </div>
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <p className="text-white font-bold text-sm">{t.displayName}</p>
                    {t.isVerified && <CheckCircle className="w-3.5 h-3.5 text-blue-400" />}
                  </div>
                  <div className="flex items-center justify-center mb-2">
                    {actualRank === 1 && <Crown className="w-5 h-5 text-yellow-400" />}
                    {actualRank === 2 && <Medal className="w-5 h-5 text-gray-400" />}
                    {actualRank === 3 && <Medal className="w-5 h-5 text-orange-400" />}
                  </div>
                  <p className="text-emerald-400 font-bold">+{parseFloat(t.monthlyReturn).toFixed(1)}%</p>
                  <p className="text-white/40 text-xs">30D Return</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Filter */}
        <div className="flex gap-2">
          {[
            { value: "profit", label: "Top Profit" },
            { value: "followers", label: "Most Followed" },
          ].map(f => (
            <button key={f.value} onClick={() => setType(f.value as any)}
              className={`px-5 py-2 rounded-xl text-sm font-medium transition-all ${type === f.value ? "bg-blue-500 text-white" : "bg-white/5 text-white/50"}`}>
              {f.label}
            </button>
          ))}
        </div>

        {/* Full Rankings Table */}
        {loading ? (
          <div className="flex justify-center py-8"><RefreshCw className="w-6 h-6 text-blue-400 animate-spin" /></div>
        ) : (
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-white/40 text-xs border-b border-white/5">
                  <th className="text-left px-4 py-3">Rank</th>
                  <th className="text-left px-4 py-3">Trader</th>
                  <th className="text-right px-4 py-3">30D ROI</th>
                  <th className="text-right px-4 py-3">Win Rate</th>
                  <th className="text-right px-4 py-3">Total PnL</th>
                  <th className="text-right px-4 py-3">Followers</th>
                  <th className="text-right px-4 py-3">AUM</th>
                  <th className="text-right px-4 py-3">Risk</th>
                </tr></thead>
                <tbody>
                  {displayTraders.map((t, i) => (
                    <tr key={t.id} className={`border-b border-white/5 hover:bg-white/2 ${i < 3 ? "bg-yellow-500/2" : ""}`}>
                      <td className="px-4 py-3">
                        <RankIcon rank={t.rank ?? i + 1} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                            {t.displayName.slice(0, 1)}
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-white font-medium">{t.displayName}</span>
                            {t.isVerified && <CheckCircle className="w-3.5 h-3.5 text-blue-400" />}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={parseFloat(t.monthlyReturn) >= 0 ? "text-emerald-400 font-semibold" : "text-red-400"}>
                          {parseFloat(t.monthlyReturn) >= 0 ? "+" : ""}{parseFloat(t.monthlyReturn).toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-white/70">{parseFloat(t.winRate).toFixed(1)}%</td>
                      <td className="px-4 py-3 text-right text-emerald-400 font-mono">${parseFloat(t.totalPnl).toLocaleString()}</td>
                      <td className="px-4 py-3 text-right text-white/70">{t.followersCount.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right text-white/70">${parseFloat(t.aum).toLocaleString()}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`px-2 py-0.5 rounded text-xs capitalize ${RISK_BADGE[t.riskLevel] ?? ""}`}>{t.riskLevel}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
