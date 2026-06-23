import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Users, RefreshCw, CheckCircle, Star } from "lucide-react";

export default function AdminCopyTradingPage() {
  const { toast } = useToast();
  const [masters, setMasters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({ isVerified: false, isActive: true, rank: 1, commissionRate: "10" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/api/v1/admin/advanced/copy/masters");
      setMasters(data.masters ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function save() {
    if (!editing) return;
    setSubmitting(true);
    try {
      await apiClient.patch(`/api/v1/admin/advanced/copy/masters/${editing.id}`, editForm);
      toast({ title: "Master trader updated" }); setEditing(null); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  const totalFollowers = masters.reduce((s, m) => s + (m.followersCount ?? 0), 0);
  const totalAum = masters.reduce((s, m) => s + parseFloat(m.aum ?? "0"), 0);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Users className="w-6 h-6 text-blue-400" />Copy Trading Admin</h1>
          <p className="text-white/50 text-sm mt-1">Manage master traders, verify accounts, set commissions and rankings</p>
        </div>
        <div className="grid grid-cols-4 gap-4">
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-white">{masters.length}</p><p className="text-white/40 text-xs">Master Traders</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-blue-400">{masters.filter((m: any) => m.isVerified).length}</p><p className="text-white/40 text-xs">Verified</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-emerald-400">{totalFollowers.toLocaleString()}</p><p className="text-white/40 text-xs">Total Followers</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-purple-400">${(totalAum / 1e6).toFixed(2)}M</p><p className="text-white/40 text-xs">Total AUM</p></div>
        </div>
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-white/40 text-xs border-b border-white/5">
                <th className="text-left px-4 py-3">Trader</th><th className="text-right px-4 py-3">Win Rate</th>
                <th className="text-right px-4 py-3">30D Return</th><th className="text-right px-4 py-3">Followers</th>
                <th className="text-right px-4 py-3">Commission</th><th className="text-right px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={7} className="text-center py-8"><RefreshCw className="w-5 h-5 animate-spin mx-auto text-white/30" /></td></tr>
                  : masters.length === 0 ? <tr><td colSpan={7} className="text-center py-8 text-white/30">No master traders registered</td></tr>
                  : masters.map((m: any) => (
                    <tr key={m.id} className="border-b border-white/5 hover:bg-white/2">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-xs font-bold">{m.displayName?.slice(0, 1)}</div>
                          <div>
                            <p className="text-white font-medium">{m.displayName}</p>
                            {m.isVerified && <span className="text-blue-400 text-xs flex items-center gap-0.5"><CheckCircle className="w-3 h-3" />Verified</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-400">{parseFloat(m.winRate ?? "0").toFixed(1)}%</td>
                      <td className="px-4 py-3 text-right text-emerald-400">+{parseFloat(m.monthlyReturn ?? "0").toFixed(1)}%</td>
                      <td className="px-4 py-3 text-right text-white/70">{m.followersCount ?? 0}</td>
                      <td className="px-4 py-3 text-right text-white/70">{m.commissionRate ?? "10"}%</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`px-2 py-0.5 rounded text-xs ${m.isActive ? "text-emerald-400 bg-emerald-500/10" : "text-white/30 bg-white/5"}`}>{m.isActive ? "Active" : "Inactive"}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => { setEditing(m); setEditForm({ isVerified: m.isVerified, isActive: m.isActive, rank: m.rank ?? 1, commissionRate: m.commissionRate ?? "10" }); }}
                          className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs hover:bg-blue-500/30">Edit</button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card p-6 w-full max-w-md space-y-4">
            <h3 className="text-white font-bold">Edit: {editing.displayName}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-white/50 mb-1 block">Rank</label>
                <input type="number" value={editForm.rank} onChange={e => setEditForm(f => ({ ...f, rank: parseInt(e.target.value) }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Commission Rate (%)</label>
                <input value={editForm.commissionRate} onChange={e => setEditForm(f => ({ ...f, commissionRate: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 bg-white/5 rounded-xl p-3 cursor-pointer">
                <input type="checkbox" checked={editForm.isVerified} onChange={e => setEditForm(f => ({ ...f, isVerified: e.target.checked }))} className="w-4 h-4" />
                <span className="text-white/70 text-sm">Verified</span>
              </label>
              <label className="flex items-center gap-2 bg-white/5 rounded-xl p-3 cursor-pointer">
                <input type="checkbox" checked={editForm.isActive} onChange={e => setEditForm(f => ({ ...f, isActive: e.target.checked }))} className="w-4 h-4" />
                <span className="text-white/70 text-sm">Active</span>
              </label>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setEditing(null)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
              <button onClick={save} disabled={submitting} className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                {submitting ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
