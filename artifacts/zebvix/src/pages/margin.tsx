import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { RefreshCw, ArrowDownLeft, ArrowUpRight, AlertTriangle, Shield } from "lucide-react";

type MarginAccount = {
  id: string; coin: string; marginType: string; totalAsset: string;
  borrowed: string; interest: string; netAsset: string;
  marginRatio: string; riskRatio: string; status: string;
};
type BorrowRecord = {
  id: string; coin: string; amount: string; interestRate: string;
  repaidAmount: string; status: string; createdAt: string;
};

const COINS = ["USDT", "BTC", "ETH", "BNB"];

export default function MarginPage() {
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<MarginAccount[]>([]);
  const [borrows, setBorrows] = useState<BorrowRecord[]>([]);
  const [tab, setTab] = useState<"borrow" | "repay">("borrow");
  const [marginType, setMarginType] = useState<"cross" | "isolated">("cross");
  const [coin, setCoin] = useState("USDT");
  const [amount, setAmount] = useState("");
  const [repayBorrowId, setRepayBorrowId] = useState("");
  const [repayPrincipal, setRepayPrincipal] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const [{ data: a }, { data: b }] = await Promise.all([
        apiClient.get("/api/v1/margin/accounts"),
        apiClient.get("/api/v1/margin/borrow-history"),
      ]);
      setAccounts(a.accounts ?? []);
      setBorrows(b.records ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function borrow() {
    if (!amount) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/margin/borrow", { coin, amount, marginType });
      toast({ title: `Borrowed ${amount} ${coin}` });
      setAmount(""); load();
    } catch (e: any) {
      toast({ title: "Borrow failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function repay() {
    if (!repayBorrowId || !repayPrincipal) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/margin/repay", { borrowId: repayBorrowId, principalAmount: repayPrincipal });
      toast({ title: "Repaid successfully" });
      setRepayBorrowId(""); setRepayPrincipal(""); load();
    } catch (e: any) {
      toast({ title: "Repay failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  const riskColor = (ratio: string) => {
    const r = parseFloat(ratio ?? "100");
    if (r > 150) return "text-emerald-400";
    if (r > 110) return "text-yellow-400";
    return "text-red-400";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div>
          <h1 className="text-2xl font-bold text-white">Margin Trading</h1>
          <p className="text-sm text-white/50 mt-1">Cross & Isolated Margin • Borrow & Repay • Real-time Risk Monitoring</p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Borrow/Repay Panel */}
          <div className="glass-card p-6 space-y-5">
            <div className="flex gap-2">
              {(["borrow", "repay"] as const).map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium capitalize transition-all ${tab === t ? "bg-blue-500 text-white" : "bg-white/5 text-white/50"}`}>
                  {t}
                </button>
              ))}
            </div>

            {tab === "borrow" ? (
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Margin Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["cross", "isolated"] as const).map(t => (
                      <button key={t} onClick={() => setMarginType(t)}
                        className={`py-2 rounded-xl text-xs capitalize font-medium ${marginType === t ? "bg-blue-500/20 text-blue-400 border border-blue-500/40" : "bg-white/5 text-white/40"}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Coin</label>
                  <select value={coin} onChange={e => setCoin(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                    {COINS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Amount</label>
                  <input value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
                </div>
                <div className="text-xs text-white/30 space-y-1">
                  <div className="flex justify-between"><span>Daily Interest Rate</span><span>0.01%</span></div>
                  <div className="flex justify-between"><span>Max Borrowable</span><span>10,000 {coin}</span></div>
                </div>
                <button onClick={borrow} disabled={submitting}
                  className="w-full py-3 bg-blue-500 hover:bg-blue-400 text-white rounded-xl font-semibold text-sm transition-all disabled:opacity-50">
                  {submitting ? "Borrowing..." : <><ArrowDownLeft className="w-4 h-4 inline mr-1" />Borrow {coin}</>}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Select Loan</label>
                  <select value={repayBorrowId} onChange={e => setRepayBorrowId(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                    <option value="">-- Select --</option>
                    {borrows.filter(b => b.status === "active").map(b => (
                      <option key={b.id} value={b.id}>{b.coin} — {parseFloat(b.amount).toFixed(6)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Principal to Repay</label>
                  <input value={repayPrincipal} onChange={e => setRepayPrincipal(e.target.value)} placeholder="0.00"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
                </div>
                <button onClick={repay} disabled={submitting}
                  className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl font-semibold text-sm transition-all disabled:opacity-50">
                  {submitting ? "Repaying..." : <><ArrowUpRight className="w-4 h-4 inline mr-1" />Repay</>}
                </button>
              </div>
            )}
          </div>

          {/* Margin Accounts */}
          <div className="xl:col-span-2 space-y-4">
            <div className="glass-card p-6">
              <h2 className="text-white font-semibold mb-4">Margin Accounts</h2>
              {loading ? (
                <div className="flex justify-center py-8"><RefreshCw className="w-5 h-5 text-blue-400 animate-spin" /></div>
              ) : accounts.length === 0 ? (
                <div className="text-center py-8 text-white/30"><Shield className="w-8 h-8 mx-auto mb-2 opacity-30" /><p>No margin accounts</p></div>
              ) : (
                <div className="space-y-3">
                  {accounts.map(a => (
                    <div key={a.id} className="bg-white/5 rounded-xl p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div><p className="text-xs text-white/40">Coin / Type</p><p className="text-white font-semibold">{a.coin} <span className="text-xs text-blue-400 capitalize">({a.marginType})</span></p></div>
                      <div><p className="text-xs text-white/40">Net Asset</p><p className="text-white font-mono">{parseFloat(a.netAsset).toFixed(6)}</p></div>
                      <div><p className="text-xs text-white/40">Borrowed</p><p className="text-orange-400 font-mono">{parseFloat(a.borrowed).toFixed(6)}</p></div>
                      <div><p className="text-xs text-white/40">Margin Ratio</p>
                        <p className={`font-semibold ${riskColor(a.marginRatio)}`}>{a.marginRatio ? (parseFloat(a.marginRatio)).toFixed(1) : "N/A"}%</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-card p-6">
              <h2 className="text-white font-semibold mb-4">Borrow History</h2>
              {borrows.length === 0 ? (
                <p className="text-white/30 text-sm text-center py-4">No borrow history</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="text-white/40 text-xs border-b border-white/5">
                      <th className="text-left pb-2">Coin</th><th className="text-right pb-2">Amount</th>
                      <th className="text-right pb-2">Repaid</th><th className="text-right pb-2">Status</th>
                    </tr></thead>
                    <tbody>
                      {borrows.map(b => (
                        <tr key={b.id} className="border-b border-white/5">
                          <td className="py-2 text-white">{b.coin}</td>
                          <td className="py-2 text-right text-white/70 font-mono">{parseFloat(b.amount).toFixed(6)}</td>
                          <td className="py-2 text-right text-white/60 font-mono">{parseFloat(b.repaidAmount ?? "0").toFixed(6)}</td>
                          <td className="py-2 text-right">
                            <span className={`px-2 py-0.5 rounded text-xs ${b.status === "active" ? "bg-blue-500/15 text-blue-400" : "bg-emerald-500/15 text-emerald-400"}`}>{b.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Risk Info */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Borrow Rate", value: "0.01% / day", icon: AlertTriangle, color: "text-orange-400" },
            { label: "Max Leverage", value: "10x Cross", icon: Shield, color: "text-blue-400" },
            { label: "Liquidation Ratio", value: "110%", icon: AlertTriangle, color: "text-red-400" },
            { label: "Collateral Type", value: "All Assets", icon: Shield, color: "text-emerald-400" },
          ].map(c => (
            <div key={c.label} className="glass-card p-4 flex items-center gap-3">
              <c.icon className={`w-5 h-5 ${c.color}`} />
              <div><p className="text-white/40 text-xs">{c.label}</p><p className="text-white font-semibold text-sm">{c.value}</p></div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
