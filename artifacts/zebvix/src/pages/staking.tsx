import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Shield, Lock, Zap, RefreshCw, TrendingUp } from "lucide-react";

type StakingProduct = {
  id: string; name: string; coin: string; stakingType: string;
  apy: string; minAmount: string; durationDays: number | null;
  earlyRedemptionAllowed: boolean; earlyRedemptionPenalty: string;
  totalStaked: string; isActive: boolean;
};
type Position = {
  id: string; productId: string; amount: string; rewardEarned: string;
  status: string; maturityDate: string | null; createdAt: string;
};

export default function StakingPage() {
  const { toast } = useToast();
  const [products, setProducts] = useState<StakingProduct[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [tab, setTab] = useState<"flexible" | "locked">("flexible");
  const [selected, setSelected] = useState<StakingProduct | null>(null);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const [{ data: p }, { data: pos }] = await Promise.all([
        apiClient.get("/api/v1/staking/products"),
        apiClient.get("/api/v1/staking/positions"),
      ]);
      setProducts(p.products ?? []);
      setPositions(pos.positions ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function stake() {
    if (!selected || !amount) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/staking/stake", { productId: selected.id, amount });
      toast({ title: `Staked ${amount} ${selected.coin}` });
      setSelected(null); setAmount(""); load();
    } catch (e: any) {
      toast({ title: "Staking failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function unstake(id: string) {
    try {
      await apiClient.post(`/api/v1/staking/unstake/${id}`);
      toast({ title: "Unstaked successfully" }); load();
    } catch (e: any) {
      toast({ title: "Unstake failed", description: e.message, variant: "destructive" });
    }
  }

  const filtered = products.filter(p => p.stakingType === tab);
  const totalStaked = positions.filter(p => p.status === "active").reduce((s, p) => s + parseFloat(p.amount), 0);

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Staking</h1>
            <p className="text-sm text-white/50 mt-1">Flexible & Locked Staking • Real APY • Earn While You Hold</p>
          </div>
          <div className="glass-card px-4 py-2 text-center">
            <p className="text-xs text-white/40">Total Staked Value</p>
            <p className="text-white font-bold">{totalStaked.toFixed(2)} USDT</p>
          </div>
        </div>

        <div className="flex gap-2">
          {(["flexible", "locked"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-6 py-2 rounded-xl text-sm font-medium capitalize transition-all ${tab === t ? "bg-blue-500 text-white" : "bg-white/5 text-white/50 hover:bg-white/10"}`}>
              {t === "flexible" ? <><Zap className="w-4 h-4 inline mr-1" />Flexible</> : <><Lock className="w-4 h-4 inline mr-1" />Locked</>}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 text-blue-400 animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.length === 0 ? (
              <div className="col-span-3 text-center py-12 text-white/30">
                <Shield className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No {tab} staking products available</p>
              </div>
            ) : filtered.map(p => (
              <div key={p.id} className="glass-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-xs font-bold">
                      {p.coin.slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">{p.name}</p>
                      <p className="text-white/40 text-xs">{p.coin}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs ${p.stakingType === "flexible" ? "bg-blue-500/15 text-blue-400" : "bg-purple-500/15 text-purple-400"}`}>
                    {p.stakingType}
                  </span>
                </div>

                <div className="text-center py-3 bg-purple-500/5 rounded-xl">
                  <p className="text-3xl font-bold text-purple-400">{parseFloat(p.apy).toFixed(2)}%</p>
                  <p className="text-white/40 text-xs mt-0.5">APY</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><p className="text-white/40">Min Stake</p><p className="text-white">{p.minAmount} {p.coin}</p></div>
                  {p.durationDays && <div><p className="text-white/40">Lock Period</p><p className="text-white">{p.durationDays} days</p></div>}
                  <div><p className="text-white/40">Early Redeem</p><p className="text-white">{p.earlyRedemptionAllowed ? `Yes (${p.earlyRedemptionPenalty}% fee)` : "No"}</p></div>
                  <div><p className="text-white/40">Total Staked</p><p className="text-white">{parseFloat(p.totalStaked ?? "0").toLocaleString()}</p></div>
                </div>

                <button onClick={() => { setSelected(p); setAmount(""); }}
                  className="w-full py-2.5 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-xl text-sm font-medium transition-all">
                  Stake Now
                </button>
              </div>
            ))}
          </div>
        )}

        {selected && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="glass-card p-6 w-full max-w-md space-y-4">
              <h3 className="text-white font-bold text-lg">Stake {selected.coin}</h3>
              <div className="bg-purple-500/5 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-purple-400">{parseFloat(selected.apy).toFixed(2)}% APY</p>
                {selected.durationDays && <p className="text-white/40 text-xs">{selected.durationDays} day lock-up period</p>}
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Amount ({selected.coin})</label>
                <input value={amount} onChange={e => setAmount(e.target.value)} placeholder={`Min: ${selected.minAmount}`}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
              </div>
              {!selected.earlyRedemptionAllowed && selected.stakingType === "locked" && (
                <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-3 text-xs text-orange-400">
                  ⚠️ Locked staking — early redemption not available.
                </div>
              )}
              <div className="flex gap-2">
                <button onClick={() => setSelected(null)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
                <button onClick={stake} disabled={submitting}
                  className="flex-1 py-2.5 bg-purple-500 hover:bg-purple-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                  {submitting ? "Staking..." : "Stake"}
                </button>
              </div>
            </div>
          </div>
        )}

        {positions.length > 0 && (
          <div className="glass-card p-6">
            <h2 className="text-white font-semibold mb-4">My Staking Positions</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-white/40 text-xs border-b border-white/5">
                  <th className="text-left pb-3">Product</th><th className="text-right pb-3">Amount</th>
                  <th className="text-right pb-3">Rewards</th><th className="text-right pb-3">Maturity</th>
                  <th className="text-right pb-3">Status</th><th className="text-right pb-3"></th>
                </tr></thead>
                <tbody>
                  {positions.map(pos => (
                    <tr key={pos.id} className="border-b border-white/5">
                      <td className="py-3 text-white">{products.find(p => p.id === pos.productId)?.name ?? "—"}</td>
                      <td className="py-3 text-right text-white/80 font-mono">{parseFloat(pos.amount).toFixed(4)}</td>
                      <td className="py-3 text-right text-purple-400 font-mono">+{parseFloat(pos.rewardEarned ?? "0").toFixed(6)}</td>
                      <td className="py-3 text-right text-white/50 text-xs">{pos.maturityDate ? new Date(pos.maturityDate).toLocaleDateString() : "Flexible"}</td>
                      <td className="py-3 text-right">
                        <span className={`px-2 py-0.5 rounded text-xs ${pos.status === "active" ? "bg-purple-500/15 text-purple-400" : "bg-white/10 text-white/40"}`}>{pos.status}</span>
                      </td>
                      <td className="py-3 text-right">
                        {pos.status === "active" && <button onClick={() => unstake(pos.id)} className="text-xs text-red-400 hover:text-red-300 transition-colors">Unstake</button>}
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
