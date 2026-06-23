import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Coins, TrendingUp, Lock, Zap, RefreshCw, CheckCircle, Clock } from "lucide-react";

type EarnProduct = {
  id: string; name: string; coin: string; productType: string;
  apy: string; minAmount: string; maxAmount: string; durationDays: number | null;
  totalSubscribed: string; quota: string | null; autoRenew: boolean; isActive: boolean;
};
type Subscription = {
  id: string; productId: string; amount: string; accruedInterest: string;
  totalEarned: string; status: string; autoRenew: boolean; maturityDate: string | null;
  createdAt: string;
};

export default function EarnPage() {
  const { toast } = useToast();
  const [products, setProducts] = useState<EarnProduct[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [tab, setTab] = useState<"flexible" | "fixed">("flexible");
  const [selected, setSelected] = useState<EarnProduct | null>(null);
  const [amount, setAmount] = useState("");
  const [autoRenew, setAutoRenew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const [{ data: p }, { data: s }] = await Promise.all([
        apiClient.get("/api/v1/earn/products"),
        apiClient.get("/api/v1/earn/subscriptions"),
      ]);
      setProducts(p.products ?? []);
      setSubs(s.subscriptions ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function subscribe() {
    if (!selected || !amount) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/earn/subscribe", { productId: selected.id, amount, autoRenew });
      toast({ title: `Subscribed to ${selected.name}` });
      setSelected(null); setAmount(""); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function redeem(id: string) {
    try {
      await apiClient.post(`/api/v1/earn/redeem/${id}`);
      toast({ title: "Redeemed successfully" }); load();
    } catch (e: any) {
      toast({ title: "Redeem failed", description: e.message, variant: "destructive" });
    }
  }

  const filtered = products.filter(p => p.productType === tab);
  const totalEarned = subs.reduce((s, sub) => s + parseFloat(sub.totalEarned ?? "0"), 0);
  const activeCount = subs.filter(s => s.status === "active").length;

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Earn</h1>
            <p className="text-sm text-white/50 mt-1">Flexible & Fixed Earn • Daily Rewards • Auto Renew</p>
          </div>
          <div className="flex gap-4">
            <div className="glass-card px-4 py-2 text-center">
              <p className="text-xs text-white/40">Total Earned</p>
              <p className="text-emerald-400 font-bold">{totalEarned.toFixed(4)} USDT</p>
            </div>
            <div className="glass-card px-4 py-2 text-center">
              <p className="text-xs text-white/40">Active</p>
              <p className="text-white font-bold">{activeCount}</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          {(["flexible", "fixed"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-6 py-2 rounded-xl text-sm font-medium capitalize transition-all ${tab === t ? "bg-blue-500 text-white" : "bg-white/5 text-white/50 hover:bg-white/10"}`}>
              {t === "flexible" ? <><Zap className="w-4 h-4 inline mr-1" />Flexible</> : <><Lock className="w-4 h-4 inline mr-1" />Fixed</>}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 text-blue-400 animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.length === 0 ? (
              <div className="col-span-3 text-center py-12 text-white/30">
                <Coins className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No {tab} earn products available</p>
              </div>
            ) : filtered.map(p => (
              <div key={p.id} className="glass-card p-5 space-y-4 hover:border-blue-500/30 transition-colors cursor-pointer"
                onClick={() => { setSelected(p); setAmount(""); }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                      {p.coin.slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">{p.name}</p>
                      <p className="text-white/40 text-xs">{p.coin}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs ${p.productType === "flexible" ? "bg-blue-500/15 text-blue-400" : "bg-purple-500/15 text-purple-400"}`}>
                    {p.productType}
                  </span>
                </div>

                <div className="text-center py-3 bg-emerald-500/5 rounded-xl">
                  <p className="text-3xl font-bold text-emerald-400">{parseFloat(p.apy).toFixed(2)}%</p>
                  <p className="text-white/40 text-xs mt-0.5">APY</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><p className="text-white/40">Min</p><p className="text-white">{parseFloat(p.minAmount || "0").toFixed(2)} {p.coin}</p></div>
                  {p.durationDays && <div><p className="text-white/40">Duration</p><p className="text-white">{p.durationDays}D</p></div>}
                  {p.quota && <div><p className="text-white/40">Quota</p><p className="text-white">{parseFloat(p.quota).toLocaleString()}</p></div>}
                  <div><p className="text-white/40">Auto Renew</p><p className="text-white">{p.autoRenew ? "Yes" : "No"}</p></div>
                </div>

                <button className="w-full py-2.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-xl text-sm font-medium transition-all">
                  Subscribe
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Subscribe Modal */}
        {selected && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="glass-card p-6 w-full max-w-md space-y-4">
              <h3 className="text-white font-bold text-lg">Subscribe to {selected.name}</h3>
              <div className="bg-emerald-500/5 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-emerald-400">{parseFloat(selected.apy).toFixed(2)}% APY</p>
                <p className="text-white/40 text-xs">{selected.productType === "flexible" ? "Daily rewards, redeem anytime" : `${selected.durationDays} day lock-up`}</p>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Amount ({selected.coin})</label>
                <input value={amount} onChange={e => setAmount(e.target.value)} placeholder={`Min: ${selected.minAmount}`}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
              </div>
              {selected.productType === "fixed" && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={autoRenew} onChange={e => setAutoRenew(e.target.checked)} className="w-4 h-4 rounded" />
                  <span className="text-white/70 text-sm">Auto-renew on maturity</span>
                </label>
              )}
              <div className="text-xs text-white/30 space-y-1">
                {amount && <div className="flex justify-between"><span>Est. Daily Reward</span><span className="text-emerald-400">{(parseFloat(amount || "0") * parseFloat(selected.apy) / 100 / 365).toFixed(6)} {selected.coin}</span></div>}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setSelected(null)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
                <button onClick={subscribe} disabled={submitting}
                  className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                  {submitting ? "Subscribing..." : "Confirm"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* My Subscriptions */}
        {subs.length > 0 && (
          <div className="glass-card p-6">
            <h2 className="text-white font-semibold mb-4">My Earn Positions</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-white/40 text-xs border-b border-white/5">
                  <th className="text-left pb-3">Product</th><th className="text-right pb-3">Amount</th>
                  <th className="text-right pb-3">Earned</th><th className="text-right pb-3">Status</th><th className="text-right pb-3"></th>
                </tr></thead>
                <tbody>
                  {subs.map(s => (
                    <tr key={s.id} className="border-b border-white/5">
                      <td className="py-3 text-white">{products.find(p => p.id === s.productId)?.name ?? "—"}</td>
                      <td className="py-3 text-right text-white/80 font-mono">{parseFloat(s.amount).toFixed(4)}</td>
                      <td className="py-3 text-right text-emerald-400 font-mono">+{parseFloat(s.totalEarned ?? "0").toFixed(6)}</td>
                      <td className="py-3 text-right">
                        <span className={`px-2 py-0.5 rounded text-xs ${s.status === "active" ? "bg-emerald-500/15 text-emerald-400" : "bg-white/10 text-white/40"}`}>{s.status}</span>
                      </td>
                      <td className="py-3 text-right">
                        {s.status === "active" && (
                          <button onClick={() => redeem(s.id)} className="text-xs text-red-400 hover:text-red-300 transition-colors">Redeem</button>
                        )}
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
