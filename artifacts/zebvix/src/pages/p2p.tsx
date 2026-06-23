import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Users, ArrowLeftRight, Plus, Shield, Clock, Star, RefreshCw, CheckCircle, X } from "lucide-react";

type Ad = {
  id: string; adType: string; coin: string; fiatCurrency: string;
  price: string; minAmount: string; maxAmount: string; availableAmount: string;
  paymentMethods: string[]; paymentWindow: number; totalTrades: number;
  completionRate: string; rating: string; userId: string;
};
type Order = {
  id: string; cryptoAmount: string; fiatAmount: string; fiatCurrency: string;
  coin: string; price: string; status: string; paymentDeadline: string; createdAt: string;
};

const COINS = ["USDT", "BTC", "ETH", "BNB"];
const FIATS = ["USD", "EUR", "GBP", "INR", "CNY"];
const PAYMENT_METHODS = ["Bank Transfer", "PayPal", "Wise", "Revolut", "Cash App"];

const STATUS_STYLES: Record<string, string> = {
  pending: "text-yellow-400 bg-yellow-500/10",
  paid: "text-blue-400 bg-blue-500/10",
  completed: "text-emerald-400 bg-emerald-500/10",
  cancelled: "text-white/40 bg-white/5",
  disputed: "text-red-400 bg-red-500/10",
};

export default function P2PPage() {
  const { toast } = useToast();
  const [ads, setAds] = useState<Ad[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<"buy" | "sell">("buy");
  const [view, setView] = useState<"market" | "myads" | "myorders">("market");
  const [coin, setCoin] = useState("USDT");
  const [fiat, setFiat] = useState("USD");
  const [showCreate, setShowCreate] = useState(false);
  const [selectedAd, setSelectedAd] = useState<Ad | null>(null);
  const [orderAmount, setOrderAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [createForm, setCreateForm] = useState({
    adType: "sell", coin: "USDT", fiatCurrency: "USD", price: "",
    minAmount: "", maxAmount: "", availableAmount: "", paymentMethods: [] as string[],
    paymentWindow: 15, terms: "",
  });

  useEffect(() => { load(); }, [coin, fiat]);
  async function load() {
    setLoading(true);
    try {
      const [{ data: a }, { data: o }] = await Promise.all([
        apiClient.get(`/api/v1/p2p/ads?coin=${coin}&adType=${tab}&fiat=${fiat}`),
        apiClient.get("/api/v1/p2p/orders"),
      ]);
      setAds(a.ads ?? []);
      setOrders(o.orders ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function createAd() {
    if (!createForm.price || !createForm.minAmount || !createForm.maxAmount || !createForm.availableAmount) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/p2p/ads", createForm);
      toast({ title: "Ad created successfully" });
      setShowCreate(false); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function placeOrder() {
    if (!selectedAd || !orderAmount) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/p2p/orders", { adId: selectedAd.id, cryptoAmount: orderAmount });
      toast({ title: "Order placed!" });
      setSelectedAd(null); setOrderAmount(""); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function markPaid(id: string) {
    try { await apiClient.patch(`/api/v1/p2p/orders/${id}/paid`); toast({ title: "Marked as paid" }); load(); } catch { }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Users className="w-6 h-6 text-blue-400" />P2P Trading
            </h1>
            <p className="text-sm text-white/50 mt-1">Peer-to-peer crypto exchange • Multiple payment methods • Escrow protected</p>
          </div>
          <button onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold transition-all">
            <Plus className="w-4 h-4" />Post Ad
          </button>
        </div>

        {/* View Tabs */}
        <div className="flex gap-2 border-b border-white/10 pb-3">
          {(["market", "myads", "myorders"] as const).map(v => (
            <button key={v} onClick={() => setView(v)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${view === v ? "bg-white/10 text-white" : "text-white/40 hover:text-white"}`}>
              {v === "market" ? "Market" : v === "myads" ? "My Ads" : "My Orders"}
            </button>
          ))}
        </div>

        {view === "market" && (
          <>
            {/* Filters */}
            <div className="flex flex-wrap gap-3">
              <div className="flex gap-1 bg-white/5 rounded-xl p-1">
                {(["buy", "sell"] as const).map(t => (
                  <button key={t} onClick={() => { setTab(t); load(); }}
                    className={`px-5 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${tab === t ? (t === "buy" ? "bg-emerald-500 text-white" : "bg-red-500 text-white") : "text-white/50"}`}>
                    {t}
                  </button>
                ))}
              </div>
              <select value={coin} onChange={e => setCoin(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                {COINS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={fiat} onChange={e => setFiat(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                {FIATS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>

            {loading ? (
              <div className="flex justify-center py-8"><RefreshCw className="w-6 h-6 text-blue-400 animate-spin" /></div>
            ) : ads.filter(a => a.adType === tab).length === 0 ? (
              <div className="text-center py-12 text-white/30">
                <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No {tab} orders for {coin}/{fiat}</p>
              </div>
            ) : (
              <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="text-white/40 text-xs border-b border-white/5">
                      <th className="text-left px-4 py-3">Trader</th>
                      <th className="text-right px-4 py-3">Price</th>
                      <th className="text-right px-4 py-3">Limit</th>
                      <th className="text-right px-4 py-3">Payment</th>
                      <th className="text-right px-4 py-3">Rating</th>
                      <th className="text-right px-4 py-3"></th>
                    </tr></thead>
                    <tbody>
                      {ads.filter(a => a.adType === tab).map(ad => (
                        <tr key={ad.id} className="border-b border-white/5 hover:bg-white/2">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-xs font-bold">T</div>
                              <div>
                                <p className="text-white text-xs font-medium">Trader</p>
                                <p className="text-white/30 text-xs">{ad.totalTrades} orders • {parseFloat(ad.completionRate ?? "100").toFixed(0)}%</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span className="text-white font-semibold font-mono">{parseFloat(ad.price).toFixed(2)}</span>
                            <span className="text-white/40 text-xs ml-1">{ad.fiatCurrency}</span>
                          </td>
                          <td className="px-4 py-3 text-right text-white/60 text-xs">
                            {parseFloat(ad.minAmount).toFixed(2)} - {parseFloat(ad.maxAmount).toFixed(2)} {ad.fiatCurrency}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex flex-wrap justify-end gap-1">
                              {(Array.isArray(ad.paymentMethods) ? ad.paymentMethods.slice(0, 2) : []).map((m: string) => (
                                <span key={m} className="px-1.5 py-0.5 bg-white/5 text-white/50 text-xs rounded">{m}</span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span className="text-yellow-400 text-xs">⭐ {parseFloat(ad.rating ?? "5").toFixed(1)}</span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button onClick={() => { setSelectedAd(ad); setOrderAmount(""); }}
                              className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${tab === "buy" ? "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30" : "bg-red-500/20 text-red-400 hover:bg-red-500/30"}`}>
                              {tab === "buy" ? "Buy" : "Sell"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {view === "myorders" && (
          <div className="glass-card p-6">
            <h2 className="text-white font-semibold mb-4">My Orders</h2>
            {orders.length === 0 ? (
              <p className="text-white/30 text-center py-8">No orders yet</p>
            ) : (
              <div className="space-y-3">
                {orders.map(o => (
                  <div key={o.id} className="bg-white/5 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <p className="text-white font-medium">{parseFloat(o.cryptoAmount).toFixed(6)} {o.coin}</p>
                      <p className="text-white/40 text-xs">{parseFloat(o.fiatAmount).toFixed(2)} {o.fiatCurrency} @ {parseFloat(o.price).toFixed(2)}</p>
                      {o.paymentDeadline && <p className="text-orange-400 text-xs"><Clock className="w-3 h-3 inline mr-1" />Pay by: {new Date(o.paymentDeadline).toLocaleTimeString()}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-xs ${STATUS_STYLES[o.status] ?? ""}`}>{o.status}</span>
                      {o.status === "pending" && (
                        <button onClick={() => markPaid(o.id)} className="px-3 py-1.5 bg-blue-500/20 text-blue-400 rounded-lg text-xs hover:bg-blue-500/30 transition-all">Mark Paid</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Order Modal */}
      {selectedAd && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card p-6 w-full max-w-md space-y-4">
            <h3 className="text-white font-bold text-lg">{tab === "buy" ? "Buy" : "Sell"} {selectedAd.coin}</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white/5 rounded-xl p-2"><p className="text-white/40">Price</p><p className="text-white font-bold">{parseFloat(selectedAd.price).toFixed(2)} {selectedAd.fiatCurrency}</p></div>
              <div className="bg-white/5 rounded-xl p-2"><p className="text-white/40">Limit</p><p className="text-white font-bold">{selectedAd.minAmount}–{selectedAd.maxAmount} {selectedAd.fiatCurrency}</p></div>
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Amount ({selectedAd.coin})</label>
              <input value={orderAmount} onChange={e => setOrderAmount(e.target.value)} placeholder="0.00"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
            </div>
            {orderAmount && <div className="text-xs text-white/40 flex justify-between">
              <span>Total Pay</span>
              <span className="text-white font-semibold">{(parseFloat(orderAmount || "0") * parseFloat(selectedAd.price)).toFixed(2)} {selectedAd.fiatCurrency}</span>
            </div>}
            <div className="flex items-center gap-2 text-xs text-white/30">
              <Shield className="w-3 h-3 text-blue-400" /><span>Funds held in escrow until payment confirmed</span>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setSelectedAd(null)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
              <button onClick={placeOrder} disabled={submitting}
                className={`flex-1 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 text-white transition-all ${tab === "buy" ? "bg-emerald-500 hover:bg-emerald-400" : "bg-red-500 hover:bg-red-400"}`}>
                {submitting ? "Placing..." : `Confirm ${tab === "buy" ? "Buy" : "Sell"}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Ad Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card p-6 w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-white font-bold text-lg">Post P2P Ad</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-white/50 mb-1 block">Type</label>
                <select value={createForm.adType} onChange={e => setCreateForm(f => ({ ...f, adType: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                  <option value="buy">Buy</option><option value="sell">Sell</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Coin</label>
                <select value={createForm.coin} onChange={e => setCreateForm(f => ({ ...f, coin: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                  {COINS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Fiat</label>
                <select value={createForm.fiatCurrency} onChange={e => setCreateForm(f => ({ ...f, fiatCurrency: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                  {FIATS.map(ff => <option key={ff} value={ff}>{ff}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Price ({createForm.fiatCurrency})</label>
                <input value={createForm.price} onChange={e => setCreateForm(f => ({ ...f, price: e.target.value }))} placeholder="0.00"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Min ({createForm.fiatCurrency})</label>
                <input value={createForm.minAmount} onChange={e => setCreateForm(f => ({ ...f, minAmount: e.target.value }))} placeholder="10"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Max ({createForm.fiatCurrency})</label>
                <input value={createForm.maxAmount} onChange={e => setCreateForm(f => ({ ...f, maxAmount: e.target.value }))} placeholder="10000"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Available ({createForm.coin})</label>
                <input value={createForm.availableAmount} onChange={e => setCreateForm(f => ({ ...f, availableAmount: e.target.value }))} placeholder="0.00"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Payment Window (min)</label>
                <input type="number" value={createForm.paymentWindow} onChange={e => setCreateForm(f => ({ ...f, paymentWindow: parseInt(e.target.value) }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="text-xs text-white/50 mb-2 block">Payment Methods</label>
              <div className="flex flex-wrap gap-2">
                {PAYMENT_METHODS.map(m => (
                  <button key={m} onClick={() => setCreateForm(f => ({
                    ...f,
                    paymentMethods: f.paymentMethods.includes(m) ? f.paymentMethods.filter(x => x !== m) : [...f.paymentMethods, m]
                  }))}
                    className={`px-3 py-1 rounded-lg text-xs transition-all ${createForm.paymentMethods.includes(m) ? "bg-blue-500 text-white" : "bg-white/5 text-white/50"}`}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowCreate(false)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
              <button onClick={createAd} disabled={submitting} className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                {submitting ? "Creating..." : "Post Ad"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
