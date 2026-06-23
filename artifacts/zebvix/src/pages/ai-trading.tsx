import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Cpu, TrendingUp, Shield, Zap, RefreshCw, Play, Pause, ChevronRight } from "lucide-react";

type Strategy = {
  id: string; name: string; description: string; riskLevel: string;
  winRate: string; monthlyReturn: string; maxDrawdown: string;
  subscribersCount: number; minInvestment: string; subscriptionFee: string;
  performanceFee: string; tags: string[]; isSimulation: boolean; isActive: boolean;
};
type Subscription = {
  id: string; strategyId: string; investAmount: string; totalPnl: string; status: string; createdAt: string;
};

const RISK_COLORS: Record<string, string> = {
  low: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  medium: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30",
  high: "bg-red-500/10 text-red-400 border-red-500/30",
};

export default function AiTradingPage() {
  const { toast } = useToast();
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [selected, setSelected] = useState<Strategy | null>(null);
  const [investAmount, setInvestAmount] = useState("");
  const [allocation, setAllocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [riskFilter, setRiskFilter] = useState<string>("all");

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const [{ data: s }, { data: sub }] = await Promise.all([
        apiClient.get("/api/v1/ai/strategies"),
        apiClient.get("/api/v1/ai/subscriptions"),
      ]);
      setStrategies(s.strategies ?? []);
      setSubs(sub.subscriptions ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function subscribe() {
    if (!selected || !investAmount) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/ai/subscribe", {
        strategyId: selected.id, investAmount,
        portfolioAllocation: allocation || undefined,
      });
      toast({ title: `Subscribed to ${selected.name}` });
      setSelected(null); setInvestAmount(""); setAllocation(""); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function unsubscribe(id: string) {
    try {
      await apiClient.post(`/api/v1/ai/unsubscribe/${id}`);
      toast({ title: "Unsubscribed" }); load();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  }

  const activeIds = new Set(subs.filter(s => s.status === "active").map(s => s.strategyId));
  const filtered = strategies.filter(s => riskFilter === "all" || s.riskLevel === riskFilter);

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">AI Trading</h1>
            <p className="text-sm text-white/50 mt-1">Strategy Marketplace • Risk Profiling • Automated Portfolio Management</p>
          </div>
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-blue-400 animate-pulse" />
            <span className="text-blue-400 text-sm font-medium">AI Engine Active</span>
          </div>
        </div>

        {/* Filter */}
        <div className="flex gap-2">
          {["all", "low", "medium", "high"].map(r => (
            <button key={r} onClick={() => setRiskFilter(r)}
              className={`px-4 py-2 rounded-xl text-xs font-medium capitalize transition-all ${riskFilter === r ? "bg-blue-500 text-white" : "bg-white/5 text-white/50 hover:bg-white/10"}`}>
              {r === "all" ? "All Strategies" : `${r} Risk`}
            </button>
          ))}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="glass-card p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{strategies.length}</p>
            <p className="text-white/40 text-xs mt-1">Available Strategies</p>
          </div>
          <div className="glass-card p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{subs.filter(s => s.status === "active").length}</p>
            <p className="text-white/40 text-xs mt-1">Active Subscriptions</p>
          </div>
          <div className="glass-card p-4 text-center">
            <p className="text-2xl font-bold text-purple-400">
              {subs.reduce((t, s) => t + parseFloat(s.totalPnl ?? "0"), 0).toFixed(2)}
            </p>
            <p className="text-white/40 text-xs mt-1">AI PnL (USDT)</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 text-blue-400 animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-white/30">
            <Cpu className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>No strategies available</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(s => (
              <div key={s.id} className="glass-card p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-white font-semibold">{s.name}</p>
                      {s.isSimulation && <span className="px-1.5 py-0.5 bg-purple-500/15 text-purple-400 text-xs rounded">Sim</span>}
                    </div>
                    <p className="text-white/40 text-xs line-clamp-2">{s.description}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded border text-xs font-medium capitalize ${RISK_COLORS[s.riskLevel] ?? ""}`}>{s.riskLevel}</span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white/3 rounded-xl p-2">
                    <p className="text-emerald-400 font-bold text-sm">{parseFloat(s.winRate ?? "0").toFixed(1)}%</p>
                    <p className="text-white/40 text-xs">Win Rate</p>
                  </div>
                  <div className="bg-white/3 rounded-xl p-2">
                    <p className={`font-bold text-sm ${parseFloat(s.monthlyReturn ?? "0") >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {parseFloat(s.monthlyReturn ?? "0") >= 0 ? "+" : ""}{parseFloat(s.monthlyReturn ?? "0").toFixed(1)}%
                    </p>
                    <p className="text-white/40 text-xs">30D ROI</p>
                  </div>
                  <div className="bg-white/3 rounded-xl p-2">
                    <p className="text-red-400 font-bold text-sm">-{parseFloat(s.maxDrawdown ?? "0").toFixed(1)}%</p>
                    <p className="text-white/40 text-xs">Max DD</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {(Array.isArray(s.tags) ? s.tags : []).map((tag: string) => (
                    <span key={tag} className="px-2 py-0.5 bg-white/5 text-white/40 text-xs rounded-full">{tag}</span>
                  ))}
                </div>

                <div className="flex justify-between text-xs text-white/40">
                  <span>{s.subscribersCount} subscribers</span>
                  <span>Perf fee: {s.performanceFee}%</span>
                </div>

                {activeIds.has(s.id) ? (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 py-2 bg-emerald-500/10 text-emerald-400 rounded-xl text-xs text-center font-medium">
                      <Zap className="w-3 h-3 inline mr-1" />Running
                    </div>
                    <button onClick={() => { const sub = subs.find(sub => sub.strategyId === s.id && sub.status === "active"); if (sub) unsubscribe(sub.id); }}
                      className="px-3 py-2 bg-red-500/10 text-red-400 rounded-xl text-xs hover:bg-red-500/20 transition-all">
                      <Pause className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button onClick={() => { setSelected(s); setInvestAmount(""); setAllocation(""); }}
                    className="w-full py-2.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-xl text-sm font-medium transition-all">
                    <Play className="w-4 h-4 inline mr-1" />Subscribe
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {selected && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="glass-card p-6 w-full max-w-md space-y-4">
              <h3 className="text-white font-bold text-lg">{selected.name}</h3>
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-white/5 rounded-xl p-2 text-center"><p className="text-white/40 text-xs">Win Rate</p><p className="text-emerald-400 font-bold">{selected.winRate}%</p></div>
                <div className="bg-white/5 rounded-xl p-2 text-center"><p className="text-white/40 text-xs">30D ROI</p><p className="text-emerald-400 font-bold">+{selected.monthlyReturn}%</p></div>
                <div className="bg-white/5 rounded-xl p-2 text-center"><p className="text-white/40 text-xs">Max DD</p><p className="text-red-400 font-bold">-{selected.maxDrawdown}%</p></div>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Investment Amount (USDT)*</label>
                <input value={investAmount} onChange={e => setInvestAmount(e.target.value)} placeholder={`Min: ${selected.minInvestment}`}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Portfolio Allocation % (optional)</label>
                <input value={allocation} onChange={e => setAllocation(e.target.value)} placeholder="e.g. 20"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
              </div>
              <div className="text-xs text-white/30 space-y-1">
                <div className="flex justify-between"><span>Performance Fee</span><span>{selected.performanceFee}% of profits</span></div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setSelected(null)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
                <button onClick={subscribe} disabled={submitting}
                  className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                  {submitting ? "Subscribing..." : "Subscribe"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
