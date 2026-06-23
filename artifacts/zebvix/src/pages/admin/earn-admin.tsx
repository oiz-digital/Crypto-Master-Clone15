import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Coins, Plus, RefreshCw, Edit2, Trash2, ToggleLeft, ToggleRight } from "lucide-react";

type EarnProduct = {
  id: string; name: string; coin: string; productType: string;
  apy: string; minAmount: string; durationDays: number | null;
  totalSubscribed: string; isActive: boolean; createdAt: string;
};

export default function AdminEarnPage() {
  const { toast } = useToast();
  const [products, setProducts] = useState<EarnProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: "", coin: "USDT", productType: "flexible", apy: "", minAmount: "0", maxAmount: "", durationDays: "", quota: "", autoRenew: false, earlyRedemptionPenalty: "0" });

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/api/v1/admin/advanced/earn/products");
      setProducts(data.products ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function create() {
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/admin/advanced/earn/products", {
        ...form,
        durationDays: form.durationDays ? parseInt(form.durationDays) : undefined,
      });
      toast({ title: "Earn product created" }); setShowCreate(false); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function toggle(id: string, current: boolean) {
    try {
      await apiClient.patch(`/api/v1/admin/advanced/earn/products/${id}`, { isActive: !current });
      load();
    } catch { }
  }

  async function remove(id: string) {
    try {
      await apiClient.delete(`/api/v1/admin/advanced/earn/products/${id}`);
      toast({ title: "Product removed" }); load();
    } catch { }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Coins className="w-6 h-6 text-emerald-400" />Earn Products</h1>
            <p className="text-white/50 text-sm mt-1">Manage flexible and fixed earn products</p>
          </div>
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold transition-all">
            <Plus className="w-4 h-4" />Add Product
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-white">{products.length}</p><p className="text-white/40 text-xs">Total Products</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-emerald-400">{products.filter(p => p.isActive).length}</p><p className="text-white/40 text-xs">Active</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-blue-400">{products.reduce((s, p) => s + parseFloat(p.totalSubscribed ?? "0"), 0).toFixed(0)}</p><p className="text-white/40 text-xs">Total Subscribed</p></div>
        </div>

        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-white/40 text-xs border-b border-white/5">
                <th className="text-left px-4 py-3">Product</th><th className="text-right px-4 py-3">APY</th>
                <th className="text-right px-4 py-3">Min Amount</th><th className="text-right px-4 py-3">Duration</th>
                <th className="text-right px-4 py-3">Subscribed</th><th className="text-right px-4 py-3">Status</th>
                <th className="text-right px-4 py-3"></th>
              </tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-white/30"><RefreshCw className="w-5 h-5 animate-spin mx-auto" /></td></tr>
                ) : products.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-white/30">No products yet</td></tr>
                ) : products.map(p => (
                  <tr key={p.id} className="border-b border-white/5 hover:bg-white/2">
                    <td className="px-4 py-3">
                      <p className="text-white font-medium">{p.name}</p>
                      <p className="text-white/40 text-xs">{p.coin} • {p.productType}</p>
                    </td>
                    <td className="px-4 py-3 text-right text-emerald-400 font-bold">{parseFloat(p.apy).toFixed(2)}%</td>
                    <td className="px-4 py-3 text-right text-white/60">{parseFloat(p.minAmount ?? "0").toFixed(2)} {p.coin}</td>
                    <td className="px-4 py-3 text-right text-white/60">{p.durationDays ? `${p.durationDays}D` : "Flexible"}</td>
                    <td className="px-4 py-3 text-right text-white/60">{parseFloat(p.totalSubscribed ?? "0").toFixed(2)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => toggle(p.id, p.isActive)}>
                        {p.isActive ? <ToggleRight className="w-7 h-7 text-emerald-400 ml-auto" /> : <ToggleLeft className="w-7 h-7 text-white/20 ml-auto" />}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => remove(p.id)} className="text-white/20 hover:text-red-400 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card p-6 w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-white font-bold">Add Earn Product</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "name", label: "Name", placeholder: "ETH Flexible Earn" },
                { key: "coin", label: "Coin", placeholder: "ETH" },
                { key: "apy", label: "APY (%)", placeholder: "5.00" },
                { key: "minAmount", label: "Min Amount", placeholder: "0" },
                { key: "maxAmount", label: "Max Amount", placeholder: "Optional" },
                { key: "durationDays", label: "Duration (days)", placeholder: "Leave empty for flexible" },
                { key: "quota", label: "Total Quota", placeholder: "Optional" },
                { key: "earlyRedemptionPenalty", label: "Early Redeem Penalty (%)", placeholder: "0" },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs text-white/50 mb-1 block">{f.label}</label>
                  <input value={(form as any)[f.key]} onChange={e => setForm(r => ({ ...r, [f.key]: e.target.value }))} placeholder={f.placeholder}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
                </div>
              ))}
              <div>
                <label className="text-xs text-white/50 mb-1 block">Type</label>
                <select value={form.productType} onChange={e => setForm(r => ({ ...r, productType: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                  <option value="flexible">Flexible</option><option value="fixed">Fixed</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={form.autoRenew} onChange={e => setForm(r => ({ ...r, autoRenew: e.target.checked }))} className="w-4 h-4" />
                <label className="text-xs text-white/50">Auto Renew by default</label>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowCreate(false)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
              <button onClick={create} disabled={submitting} className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                {submitting ? "Creating..." : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
