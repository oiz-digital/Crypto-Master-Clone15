import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Users, TrendingUp, Shield, Star, RefreshCw, Copy, CheckCircle, X } from "lucide-react";

type MasterTrader = {
  id: string; displayName: string; bio: string; winRate: string;
  totalPnl: string; monthlyReturn: string; maxDrawdown: string;
  followersCount: number; aum: string; commissionRate: string;
  minCopyAmount: string; riskLevel: string; isVerified: boolean; rank: number | null;
};
type Subscription = {
  id: string; masterId: string; investAmount: string; totalPnl: string; status: string;
};

const RISK_COLORS: Record<string, string> = {
  low: "text-emerald-400 bg-emerald-500/10",
  medium: "text-yellow-400 bg-yellow-500/10",
  high: "text-red-400 bg-red-500/10",
};

export default function CopyTradingPage() {
  const { toast } = useToast();
  const [masters, setMasters] = useState<MasterTrader[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [selected, setSelected] = useState<MasterTrader | null>(null);
  const [investAmount, setInvestAmount] = useState("");
  const [maxInvestment, setMaxInvestment] = useState("");
  const [takeProfitPercent, setTakeProfitPercent] = useState("");
  const [stopLossPercent, setStopLossPercent] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const [{ data: m }, { data: s }] = await Promise.all([
        apiClient.get("/api/v1/copy/masters"),
        apiClient.get("/api/v1/copy/subscriptions"),
      ]);
      setMasters(m.masters ?? []);
      setSubs(s.subscriptions ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function follow() {
    if (!selected || !investAmount) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/copy/subscribe", {
        masterId: selected.id, investAmount,
        maxInvestment: maxInvestment || undefined,
        takeProfitPercent: takeProfitPercent || undefined,
        stopLossPercent: stopLossPercent || undefined,
      });
      toast({ title: `Now copying ${selected.displayName}` });
      setSelected(null); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function stopCopy(id: string) {
    try {
      await apiClient.post(`/api/v1/copy/stop/${id}`);
      toast({ title: "Copy trading stopped" }); load();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  }

  const followingIds = new Set(subs.filter(s => s.status === "active").map(s => s.masterId));

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div>
          <h1 className="text-2xl font-bold text-white">Copy Trading</h1>
          <p className="text-sm text-white/50 mt-1">Follow top traders • Auto-copy positions • Risk-managed</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="glass-card p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{masters.length}</p>
            <p className="text-white/40 text-xs mt-1">Master Traders</p>
          </div>
          <div className="glass-card p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{subs.filter(s => s.status === "active").length}</p>
            <p className="text-white/40 text-xs mt-1">Following</p>
          </div>
          <div className="glass-card p-4 text-center">
            <p className="text-2xl font-bold text-purple-400">
              {subs.reduce((t, s) => t + parseFloat(s.totalPnl ?? "0"), 0).toFixed(2)}
            </p>
            <p className="text-white/40 text-xs mt-1">Copy PnL (USDT)</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 text-blue-400 animate-spin" /></div>
        ) : masters.length === 0 ? (
          <div className="text-center py-12 text-white/30">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>No master traders available yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {masters.map((m, i) => (
              <div key={m.id} className="glass-card p-5 space-y-4 hover:border-blue-500/30 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                        {m.displayName.slice(0, 1)}
                      </div>
                      {m.isVerified && <CheckCircle className="w-4 h-4 text-blue-400 absolute -bottom-1 -right-1 bg-[#0d1117] rounded-full" />}
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">{m.displayName}</p>
                      <p className="text-white/40 text-xs">#{m.rank ?? i + 1} • {m.followersCount} followers</p>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${RISK_COLORS[m.riskLevel] ?? "text-white/40 bg-white/5"}`}>
                    {m.riskLevel}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white/3 rounded-xl p-2">
                    <p className="text-emerald-400 font-bold text-sm">{parseFloat(m.winRate ?? "0").toFixed(1)}%</p>
                    <p className="text-white/40 text-xs">Win Rate</p>
                  </div>
                  <div className="bg-white/3 rounded-xl p-2">
                    <p className={`font-bold text-sm ${parseFloat(m.monthlyReturn ?? "0") >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {parseFloat(m.monthlyReturn ?? "0") >= 0 ? "+" : ""}{parseFloat(m.monthlyReturn ?? "0").toFixed(1)}%
                    </p>
                    <p className="text-white/40 text-xs">30D ROI</p>
                  </div>
                  <div className="bg-white/3 rounded-xl p-2">
                    <p className="text-red-400 font-bold text-sm">-{parseFloat(m.maxDrawdown ?? "0").toFixed(1)}%</p>
                    <p className="text-white/40 text-xs">Max DD</p>
                  </div>
                </div>

                <div className="flex justify-between text-xs text-white/50">
                  <span>AUM: {parseFloat(m.aum ?? "0").toLocaleString()} USDT</span>
                  <span>Commission: {m.commissionRate}%</span>
                </div>

                {followingIds.has(m.id) ? (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 py-2 bg-emerald-500/10 text-emerald-400 rounded-xl text-xs text-center font-medium">
                      <CheckCircle className="w-3 h-3 inline mr-1" />Copying
                    </div>
                    <button onClick={() => { const sub = subs.find(s => s.masterId === m.id && s.status === "active"); if (sub) stopCopy(sub.id); }}
                      className="px-3 py-2 bg-red-500/10 text-red-400 rounded-xl text-xs hover:bg-red-500/20 transition-all">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setSelected(m)}
                    className="w-full py-2.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-xl text-sm font-medium transition-all">
                    <Copy className="w-4 h-4 inline mr-1" />Copy Trade
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Copy Modal */}
        {selected && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="glass-card p-6 w-full max-w-md space-y-4">
              <h3 className="text-white font-bold text-lg">Copy {selected.displayName}</h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-white/5 rounded-xl p-3"><p className="text-white/40">Win Rate</p><p className="text-emerald-400 font-bold">{selected.winRate}%</p></div>
                <div className="bg-white/5 rounded-xl p-3"><p className="text-white/40">Commission</p><p className="text-white font-bold">{selected.commissionRate}%</p></div>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Copy Amount (USDT)*</label>
                <input value={investAmount} onChange={e => setInvestAmount(e.target.value)} placeholder={`Min: ${selected.minCopyAmount}`}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Take Profit %</label>
                  <input value={takeProfitPercent} onChange={e => setTakeProfitPercent(e.target.value)} placeholder="Optional"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Stop Loss %</label>
                  <input value={stopLossPercent} onChange={e => setStopLossPercent(e.target.value)} placeholder="Optional"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setSelected(null)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
                <button onClick={follow} disabled={submitting}
                  className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                  {submitting ? "Starting..." : "Start Copy Trading"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
