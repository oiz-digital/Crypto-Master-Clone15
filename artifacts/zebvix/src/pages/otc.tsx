import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Briefcase, Phone, Clock, CheckCircle, RefreshCw, Building2 } from "lucide-react";

type OtcOrder = {
  id: string; side: string; baseCoin: string; quoteCoin: string;
  quantity: string; quotedPrice: string; totalValue: string; status: string;
  quoteExpiresAt: string | null; settledAt: string | null; createdAt: string;
};

const COINS = ["BTC", "ETH", "SOL", "BNB", "XRP", "AVAX"];
const STATUS_STYLES: Record<string, string> = {
  pending: "text-yellow-400 bg-yellow-500/10",
  quoted: "text-blue-400 bg-blue-500/10",
  accepted: "text-purple-400 bg-purple-500/10",
  settled: "text-emerald-400 bg-emerald-500/10",
  cancelled: "text-white/40 bg-white/5",
  expired: "text-red-400 bg-red-500/10",
};

export default function OtcPage() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<OtcOrder[]>([]);
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [baseCoin, setBaseCoin] = useState("BTC");
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/api/v1/otc/orders");
      setOrders(data.orders ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function submitRfq() {
    if (!quantity) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/otc/rfq", { side, baseCoin, quoteCoin: "USDT", quantity, notes });
      toast({ title: "RFQ submitted", description: "Our desk will contact you with a quote within 5 minutes" });
      setQuantity(""); setNotes(""); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function acceptQuote(id: string) {
    try {
      await apiClient.post(`/api/v1/otc/accept/${id}`);
      toast({ title: "Quote accepted! Settlement in progress." }); load();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-blue-400" />OTC Desk
          </h1>
          <p className="text-sm text-white/50 mt-1">Large Block Trades • Negotiated Pricing • Institutional Service</p>
        </div>

        {/* Benefits */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { icon: Briefcase, title: "Large Orders", desc: "Minimum $10,000 USDT per trade", color: "text-blue-400" },
            { icon: CheckCircle, title: "Best Pricing", desc: "Negotiated rates better than spot", color: "text-emerald-400" },
            { icon: Phone, title: "Dedicated Desk", desc: "24/7 institutional support", color: "text-purple-400" },
          ].map(b => (
            <div key={b.title} className="glass-card p-5 flex items-center gap-3">
              <b.icon className={`w-8 h-8 ${b.color} shrink-0`} />
              <div><p className="text-white font-semibold">{b.title}</p><p className="text-white/40 text-xs mt-0.5">{b.desc}</p></div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* RFQ Form */}
          <div className="glass-card p-6 space-y-5">
            <h2 className="text-white font-semibold">Request for Quote (RFQ)</h2>
            <div className="grid grid-cols-2 gap-2">
              {(["buy", "sell"] as const).map(s => (
                <button key={s} onClick={() => setSide(s)}
                  className={`py-2.5 rounded-xl text-sm font-semibold capitalize transition-all ${side === s ? (s === "buy" ? "bg-emerald-500 text-white" : "bg-red-500 text-white") : "bg-white/5 text-white/50"}`}>
                  {s}
                </button>
              ))}
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Asset</label>
              <select value={baseCoin} onChange={e => setBaseCoin(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                {COINS.map(c => <option key={c} value={c}>{c}/USDT</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Quantity ({baseCoin})</label>
              <input value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="e.g. 10"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Notes (optional)</label>
              <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Settlement preferences, special requirements..."
                rows={3} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500 resize-none" />
            </div>
            <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-3 text-xs text-blue-400">
              <Clock className="w-3 h-3 inline mr-1" />Quote will be delivered within 5 minutes via platform notification. Quote expires in 5 minutes.
            </div>
            <button onClick={submitRfq} disabled={submitting || !quantity}
              className="w-full py-3 bg-blue-500 hover:bg-blue-400 text-white rounded-xl font-semibold text-sm transition-all disabled:opacity-50">
              {submitting ? "Submitting..." : "Submit RFQ"}
            </button>
          </div>

          {/* Order History */}
          <div className="xl:col-span-2 glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-semibold">My OTC Orders</h2>
              <button onClick={load} className="text-white/40 hover:text-white transition-colors"><RefreshCw className="w-4 h-4" /></button>
            </div>
            {loading ? (
              <div className="flex justify-center py-8"><RefreshCw className="w-5 h-5 text-blue-400 animate-spin" /></div>
            ) : orders.length === 0 ? (
              <div className="text-center py-12 text-white/30">
                <Briefcase className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No OTC orders yet</p>
                <p className="text-sm mt-1">Submit an RFQ to get started</p>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map(o => (
                  <div key={o.id} className="bg-white/5 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold uppercase ${o.side === "buy" ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}>{o.side}</span>
                        <span className="text-white font-semibold">{parseFloat(o.quantity).toFixed(4)} {o.baseCoin}/USDT</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-xs ${STATUS_STYLES[o.status] ?? ""}`}>{o.status}</span>
                    </div>
                    {o.quotedPrice && (
                      <div className="grid grid-cols-3 gap-3 text-xs mt-2">
                        <div><p className="text-white/40">Quoted Price</p><p className="text-white font-mono">${parseFloat(o.quotedPrice).toLocaleString()}</p></div>
                        <div><p className="text-white/40">Total Value</p><p className="text-white font-mono">${parseFloat(o.totalValue ?? "0").toLocaleString()}</p></div>
                        {o.quoteExpiresAt && <div><p className="text-white/40">Expires</p><p className="text-orange-400">{new Date(o.quoteExpiresAt).toLocaleTimeString()}</p></div>}
                      </div>
                    )}
                    {o.status === "quoted" && (
                      <button onClick={() => acceptQuote(o.id)} className="mt-3 px-4 py-1.5 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 rounded-xl text-xs font-semibold transition-all">
                        Accept Quote
                      </button>
                    )}
                    <p className="text-white/20 text-xs mt-2">{new Date(o.createdAt).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
