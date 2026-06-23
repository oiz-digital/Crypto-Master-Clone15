import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Briefcase, RefreshCw, CheckCircle, DollarSign } from "lucide-react";

export default function AdminOtcPage() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [quoting, setQuoting] = useState<string | null>(null);
  const [quoteForm, setQuoteForm] = useState({ quotedPrice: "", totalValue: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/api/v1/admin/advanced/otc/orders");
      setOrders(data.orders ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function submitQuote(id: string) {
    setSubmitting(true);
    try {
      await apiClient.patch(`/api/v1/admin/advanced/otc/orders/${id}/quote`, quoteForm);
      toast({ title: "Quote submitted" }); setQuoting(null); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function settle(id: string) {
    try {
      await apiClient.patch(`/api/v1/admin/advanced/otc/orders/${id}/settle`);
      toast({ title: "Order settled" }); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    }
  }

  const STATUS_COLORS: Record<string, string> = {
    pending: "text-yellow-400 bg-yellow-500/10", quoted: "text-blue-400 bg-blue-500/10",
    accepted: "text-purple-400 bg-purple-500/10", settled: "text-emerald-400 bg-emerald-500/10",
    cancelled: "text-white/40 bg-white/5", expired: "text-red-400 bg-red-500/10",
  };

  const totalSettled = orders.filter((o: any) => o.status === "settled").reduce((s, o: any) => s + parseFloat(o.totalValue ?? "0"), 0);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Briefcase className="w-6 h-6 text-blue-400" />OTC Desk</h1>
          <p className="text-white/50 text-sm mt-1">Manage RFQs, submit quotes, settle institutional orders</p>
        </div>
        <div className="grid grid-cols-4 gap-4">
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-yellow-400">{orders.filter((o: any) => o.status === "pending").length}</p><p className="text-white/40 text-xs">Pending RFQs</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-blue-400">{orders.filter((o: any) => o.status === "quoted").length}</p><p className="text-white/40 text-xs">Awaiting Accept</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-emerald-400">{orders.filter((o: any) => o.status === "settled").length}</p><p className="text-white/40 text-xs">Settled</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-white">${totalSettled.toLocaleString()}</p><p className="text-white/40 text-xs">Total Volume</p></div>
        </div>
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-white/40 text-xs border-b border-white/5">
                <th className="text-left px-4 py-3">Order</th><th className="text-right px-4 py-3">Quantity</th>
                <th className="text-right px-4 py-3">Quoted Price</th><th className="text-right px-4 py-3">Total Value</th>
                <th className="text-right px-4 py-3">Status</th><th className="text-right px-4 py-3">Actions</th>
              </tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={6} className="text-center py-8"><RefreshCw className="w-5 h-5 animate-spin mx-auto text-white/30" /></td></tr>
                  : orders.length === 0 ? <tr><td colSpan={6} className="text-center py-8 text-white/30">No OTC orders</td></tr>
                  : orders.map((o: any) => (
                    <tr key={o.id} className="border-b border-white/5 hover:bg-white/2">
                      <td className="px-4 py-3">
                        <p className="text-white font-medium capitalize">{o.side} {o.baseCoin}/{o.quoteCoin}</p>
                        <p className="text-white/30 text-xs">{new Date(o.createdAt).toLocaleString()}</p>
                      </td>
                      <td className="px-4 py-3 text-right text-white/70 font-mono">{parseFloat(o.quantity ?? "0").toFixed(4)} {o.baseCoin}</td>
                      <td className="px-4 py-3 text-right text-white/60">{o.quotedPrice ? `$${parseFloat(o.quotedPrice).toLocaleString()}` : "—"}</td>
                      <td className="px-4 py-3 text-right text-white/60">{o.totalValue ? `$${parseFloat(o.totalValue).toLocaleString()}` : "—"}</td>
                      <td className="px-4 py-3 text-right"><span className={`px-2 py-0.5 rounded text-xs ${STATUS_COLORS[o.status] ?? ""}`}>{o.status}</span></td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {o.status === "pending" && (
                            <button onClick={() => { setQuoting(o.id); setQuoteForm({ quotedPrice: "", totalValue: "" }); }}
                              className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs hover:bg-blue-500/30">Quote</button>
                          )}
                          {o.status === "accepted" && (
                            <button onClick={() => settle(o.id)} className="px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded text-xs hover:bg-emerald-500/30">Settle</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {quoting && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card p-6 w-full max-w-md space-y-4">
            <h3 className="text-white font-bold">Submit Quote</h3>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Quoted Price (USDT per unit)</label>
              <input value={quoteForm.quotedPrice} onChange={e => setQuoteForm(f => ({ ...f, quotedPrice: e.target.value }))} placeholder="e.g. 67500"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Total Value (USDT)</label>
              <input value={quoteForm.totalValue} onChange={e => setQuoteForm(f => ({ ...f, totalValue: e.target.value }))} placeholder="e.g. 675000"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
            </div>
            <div className="flex gap-2">
              <button onClick={() => setQuoting(null)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
              <button onClick={() => submitQuote(quoting)} disabled={submitting}
                className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                {submitting ? "Submitting..." : "Send Quote"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
