import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { apiClient } from "@/lib/api";
import { Crown, Star, Shield, Zap, Gift, RefreshCw, CheckCircle } from "lucide-react";

type VipData = {
  vip: { vipLevel: number; thirtyDayVolume: string; lifetimeVolume: string };
  currentLevel: { level: number; name: string; makerFee: string; takerFee: string; minVolume: string } | null;
  levels: Array<{ level: number; name: string; makerFee: string; takerFee: string; minVolume: string }>;
};

const VIP_COLORS = ["text-white/60", "text-blue-400", "text-purple-400", "text-emerald-400", "text-yellow-400", "text-orange-400"];
const VIP_BG = ["bg-white/5", "bg-blue-500/10", "bg-purple-500/10", "bg-emerald-500/10", "bg-yellow-500/10", "bg-orange-500/10"];

const VIP_BENEFITS: Record<number, string[]> = {
  0: ["Standard maker/taker fees", "Basic support"],
  1: ["Reduced fees", "Priority queue"],
  2: ["Further fee reduction", "Priority support"],
  3: ["Significant fee discount", "Dedicated support"],
  4: ["Elite fee rates", "Account manager"],
  5: ["Ultra-low fees", "White-glove service", "API priority"],
};

export default function VipPage() {
  const [data, setData] = useState<VipData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const { data: d } = await apiClient.get("/api/v1/vip/my-vip");
      setData(d);
    } catch { } finally { setLoading(false); }
  }

  const vipLevel = data?.vip?.vipLevel ?? 0;
  const volume30d = parseFloat(data?.vip?.thirtyDayVolume ?? "0");
  const allLevels = data?.levels ?? [];

  // Find next level
  const nextLevel = allLevels.find(l => l.level === vipLevel + 1);
  const nextVolReq = parseFloat(nextLevel?.minVolume ?? "0");
  const progress = nextVolReq > 0 ? Math.min((volume30d / nextVolReq) * 100, 100) : 100;

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Crown className="w-6 h-6 text-yellow-400" />VIP Program</h1>
          <p className="text-sm text-white/50 mt-1">Trading volume-based rewards • Exclusive benefits • Priority service</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 text-blue-400 animate-spin" /></div>
        ) : (
          <>
            {/* Current VIP Status */}
            <div className="glass-card p-6 flex flex-col md:flex-row items-center gap-6">
              <div className={`w-24 h-24 rounded-2xl ${VIP_BG[Math.min(vipLevel, 5)]} flex flex-col items-center justify-center border border-white/10`}>
                <Crown className={`w-8 h-8 ${VIP_COLORS[Math.min(vipLevel, 5)]}`} />
                <p className={`text-sm font-bold mt-1 ${VIP_COLORS[Math.min(vipLevel, 5)]}`}>VIP {vipLevel}</p>
              </div>
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-white text-xl font-bold">{data?.currentLevel?.name ?? `VIP ${vipLevel}`}</h2>
                <p className="text-white/40 text-sm mt-1">30-Day Volume: <span className="text-white font-semibold">${volume30d.toLocaleString()} USDT</span></p>
                {nextLevel && (
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-white/40 mb-1">
                      <span>Progress to VIP {vipLevel + 1}</span>
                      <span>${nextVolReq.toLocaleString()} required</span>
                    </div>
                    <div className="h-2 bg-white/5 rounded-full"><div className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full" style={{ width: `${progress}%` }} /></div>
                    <p className="text-white/30 text-xs mt-1">${Math.max(0, nextVolReq - volume30d).toLocaleString()} more volume needed</p>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="bg-white/5 rounded-xl p-3">
                  <p className="text-white/40 text-xs">Maker Fee</p>
                  <p className="text-emerald-400 font-bold">{data?.currentLevel?.makerFee ?? "0.1000"}%</p>
                </div>
                <div className="bg-white/5 rounded-xl p-3">
                  <p className="text-white/40 text-xs">Taker Fee</p>
                  <p className="text-blue-400 font-bold">{data?.currentLevel?.takerFee ?? "0.1000"}%</p>
                </div>
              </div>
            </div>

            {/* Benefits */}
            <div className="glass-card p-6">
              <h2 className="text-white font-semibold mb-4">Your VIP {vipLevel} Benefits</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(VIP_BENEFITS[Math.min(vipLevel, 5)] ?? VIP_BENEFITS[0]).map(b => (
                  <div key={b} className="flex items-center gap-2 bg-white/5 rounded-xl p-3">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-white/80 text-sm">{b}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* All VIP Levels */}
            <div className="glass-card overflow-hidden">
              <div className="p-4 border-b border-white/5"><h2 className="text-white font-semibold">VIP Level Comparison</h2></div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-white/40 text-xs border-b border-white/5">
                    <th className="text-left px-4 py-3">Level</th>
                    <th className="text-right px-4 py-3">30D Volume</th>
                    <th className="text-right px-4 py-3">Maker Fee</th>
                    <th className="text-right px-4 py-3">Taker Fee</th>
                    <th className="text-right px-4 py-3">Status</th>
                  </tr></thead>
                  <tbody>
                    {allLevels.length === 0 ? (
                      [0, 1, 2, 3, 4, 5].map(l => (
                        <tr key={l} className={`border-b border-white/5 ${l === vipLevel ? "bg-blue-500/5" : ""}`}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Crown className={`w-4 h-4 ${VIP_COLORS[l]}`} />
                              <span className={`font-semibold ${VIP_COLORS[l]}`}>VIP {l}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right text-white/60">{["$0", "$10K", "$100K", "$500K", "$2M", "$10M"][l]}</td>
                          <td className="px-4 py-3 text-right text-emerald-400">{["0.100", "0.090", "0.070", "0.050", "0.030", "0.010"][l]}%</td>
                          <td className="px-4 py-3 text-right text-blue-400">{["0.100", "0.090", "0.070", "0.050", "0.030", "0.010"][l]}%</td>
                          <td className="px-4 py-3 text-right">
                            {l === vipLevel ? <span className="px-2 py-0.5 rounded text-xs bg-blue-500/15 text-blue-400">Current</span>
                              : l < vipLevel ? <span className="text-white/30 text-xs">✓ Achieved</span>
                              : <span className="text-white/20 text-xs">Locked</span>}
                          </td>
                        </tr>
                      ))
                    ) : allLevels.map(l => (
                      <tr key={l.level} className={`border-b border-white/5 ${l.level === vipLevel ? "bg-blue-500/5" : ""}`}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Crown className={`w-4 h-4 ${VIP_COLORS[Math.min(l.level, 5)]}`} />
                            <span className={`font-semibold ${VIP_COLORS[Math.min(l.level, 5)]}`}>{l.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right text-white/60">${parseFloat(l.minVolume ?? "0").toLocaleString()}</td>
                        <td className="px-4 py-3 text-right text-emerald-400">{l.makerFee}%</td>
                        <td className="px-4 py-3 text-right text-blue-400">{l.takerFee}%</td>
                        <td className="px-4 py-3 text-right">
                          {l.level === vipLevel ? <span className="px-2 py-0.5 rounded text-xs bg-blue-500/15 text-blue-400">Current</span>
                            : l.level < vipLevel ? <span className="text-white/30 text-xs">✓ Achieved</span>
                            : <span className="text-white/20 text-xs">Locked</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
