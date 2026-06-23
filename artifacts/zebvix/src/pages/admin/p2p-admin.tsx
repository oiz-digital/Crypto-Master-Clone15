import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Users, RefreshCw, CheckCircle, X } from "lucide-react";

export default function AdminP2PPage() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<any[]>([]);
  const [ads, setAds] = useState<any[]>([]);
  const [tab, setTab] = useState<"orders" | "ads">("orders");
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const [{ data: o }, { data: a }] = await Promise.all([
        apiClient.get("/api/v1/admin/advanced/p2p/orders"),
        apiClient.get("/api/v1/admin/advanced/p2p/ads"),
      ]);
      setOrders(o.orders ?? []); setAds(a.ads ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function resolve(id: string, resolution: "completed" | "cancelled") {
    try {
      await apiClient.patch(`/api/v1/admin/advanced/p2p/orders/${id}/resolve`, { resolution });
      toast({ title: `Order ${resolution}` }); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    }
  }

  const STATUS_COLORS: Record<string, string> = {
    pending: "text-yellow-400 bg-yellow-500/10", paid: "text-blue-400 bg-blue-500/10",
    completed: "text-emerald-400 bg-emerald-500/10", cancelled: "text-white/40 bg-white/5",
    disputed: "text-red-400 bg-red-500/10",
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Users className="w-6 h-6 text-blue-400" />P2P Admin</h1>
          <p className="text-white/50 text-sm mt-1">Monitor orders, resolve disputes, manage ads</p>
        </div>
        <div className="grid grid-cols-4 gap-4">
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-white">{orders.length}</p><p className="text-white/40 text-xs">Total Orders</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-yellow-400">{orders.filter((o: any) => o.status === "pending").length}</p><p className="text-white/40 text-xs">Pending</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-red-400">{orders.filter((o: any) => o.status === "disputed").length}</p><p className="text-white/40 text-xs">Disputed</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-blue-400">{ads.length}</p><p className="text-white/40 text-xs">Active Ads</p></div>
        </div>
        <div className="flex gap-2">
          {(["orders", "ads"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all ${tab === t ? "bg-blue-500 text-white" : "bg-white/5 text-white/50"}`}>{t}</button>
          ))}
        </div>
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            {tab === "orders" ? (
              <table className="w-full text-sm">
                <thead><tr className="text-white/40 text-xs border-b border-white/5">
                  <th className="text-left px-4 py-3">Order</th><th className="text-right px-4 py-3">Amount</th>
                  <th className="text-right px-4 py-3">Fiat</th><th className="text-right px-4 py-3">Status</th>
                  <th className="text-right px-4 py-3">Actions</th>
                </tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={5} className="text-center py-8"><RefreshCw className="w-5 h-5 animate-spin mx-auto text-white/30" /></td></tr>
                    : orders.map((o: any) => (
                      <tr key={o.id} className="border-b border-white/5">
                        <td className="px-4 py-3 text-white">{o.coin} Order</td>
                        <td className="px-4 py-3 text-right text-white/70 font-mono">{parseFloat(o.cryptoAmount ?? "0").toFixed(6)}</td>
                        <td className="px-4 py-3 text-right text-white/60">{parseFloat(o.fiatAmount ?? "0").toFixed(2)} {o.fiatCurrency}</td>
                        <td className="px-4 py-3 text-right"><span className={`px-2 py-0.5 rounded text-xs ${STATUS_COLORS[o.status] ?? ""}`}>{o.status}</span></td>
                        <td className="px-4 py-3 text-right">
                          {["pending", "paid", "disputed"].includes(o.status) && (
                            <div className="flex justify-end gap-1">
                              <button onClick={() => resolve(o.id, "completed")} className="px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded text-xs hover:bg-emerald-500/30">Resolve</button>
                              <button onClick={() => resolve(o.id, "cancelled")} className="px-2 py-1 bg-red-500/20 text-red-400 rounded text-xs hover:bg-red-500/30">Cancel</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-sm">
                <thead><tr className="text-white/40 text-xs border-b border-white/5">
                  <th className="text-left px-4 py-3">Ad</th><th className="text-right px-4 py-3">Price</th>
                  <th className="text-right px-4 py-3">Available</th><th className="text-right px-4 py-3">Trades</th><th className="text-right px-4 py-3">Status</th>
                </tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={5} className="text-center py-8"><RefreshCw className="w-5 h-5 animate-spin mx-auto text-white/30" /></td></tr>
                    : ads.map((a: any) => (
                      <tr key={a.id} className="border-b border-white/5">
                        <td className="px-4 py-3 text-white capitalize">{a.adType} {a.coin}/{a.fiatCurrency}</td>
                        <td className="px-4 py-3 text-right text-white/70">{parseFloat(a.price ?? "0").toFixed(2)} {a.fiatCurrency}</td>
                        <td className="px-4 py-3 text-right text-white/60">{parseFloat(a.availableAmount ?? "0").toFixed(4)} {a.coin}</td>
                        <td className="px-4 py-3 text-right text-white/60">{a.totalTrades}</td>
                        <td className="px-4 py-3 text-right">
                          <span className={`px-2 py-0.5 rounded text-xs ${a.isActive ? "text-emerald-400 bg-emerald-500/10" : "text-white/30 bg-white/5"}`}>{a.isActive ? "Active" : "Inactive"}</span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
