import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Building2, RefreshCw, CheckCircle, X } from "lucide-react";

export default function AdminInstitutionPage() {
  const { toast } = useToast();
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({ kycStatus: "pending", tierLevel: "standard", maxSubAccounts: 10, apiKeyLimit: 5, notes: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/api/v1/admin/advanced/institutions");
      setInstitutions(data.institutions ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function save() {
    if (!editing) return;
    setSubmitting(true);
    try {
      await apiClient.patch(`/api/v1/admin/advanced/institutions/${editing.id}`, editForm);
      toast({ title: "Institution updated" }); setEditing(null); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  const KYC_STYLES: Record<string, string> = {
    pending: "text-yellow-400 bg-yellow-500/10",
    approved: "text-emerald-400 bg-emerald-500/10",
    rejected: "text-red-400 bg-red-500/10",
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Building2 className="w-6 h-6 text-blue-400" />Institutional Accounts</h1>
          <p className="text-white/50 text-sm mt-1">Review and manage corporate account applications</p>
        </div>
        <div className="grid grid-cols-4 gap-4">
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-white">{institutions.length}</p><p className="text-white/40 text-xs">Total</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-yellow-400">{institutions.filter((i: any) => i.kycStatus === "pending").length}</p><p className="text-white/40 text-xs">Pending KYC</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-emerald-400">{institutions.filter((i: any) => i.kycStatus === "approved").length}</p><p className="text-white/40 text-xs">Approved</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-red-400">{institutions.filter((i: any) => i.kycStatus === "rejected").length}</p><p className="text-white/40 text-xs">Rejected</p></div>
        </div>
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-white/40 text-xs border-b border-white/5">
                <th className="text-left px-4 py-3">Company</th><th className="text-right px-4 py-3">Country</th>
                <th className="text-right px-4 py-3">Tier</th><th className="text-right px-4 py-3">KYC</th>
                <th className="text-right px-4 py-3">Registered</th><th className="text-right px-4 py-3">Actions</th>
              </tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={6} className="text-center py-8"><RefreshCw className="w-5 h-5 animate-spin mx-auto text-white/30" /></td></tr>
                  : institutions.length === 0 ? <tr><td colSpan={6} className="text-center py-8 text-white/30">No institutional accounts</td></tr>
                  : institutions.map((i: any) => (
                    <tr key={i.id} className="border-b border-white/5 hover:bg-white/2">
                      <td className="px-4 py-3">
                        <p className="text-white font-medium">{i.companyName}</p>
                        <p className="text-white/40 text-xs">{i.contactEmail}</p>
                      </td>
                      <td className="px-4 py-3 text-right text-white/60">{i.country ?? "—"}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="px-2 py-0.5 rounded text-xs bg-purple-500/10 text-purple-400 capitalize">{i.tierLevel}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={`px-2 py-0.5 rounded text-xs capitalize ${KYC_STYLES[i.kycStatus] ?? ""}`}>{i.kycStatus}</span>
                      </td>
                      <td className="px-4 py-3 text-right text-white/40 text-xs">{new Date(i.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => { setEditing(i); setEditForm({ kycStatus: i.kycStatus, tierLevel: i.tierLevel, maxSubAccounts: i.maxSubAccounts, apiKeyLimit: i.apiKeyLimit, notes: i.notes ?? "" }); }}
                          className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs hover:bg-blue-500/30">Review</button>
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
            <h3 className="text-white font-bold">Review: {editing.companyName}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-white/50 mb-1 block">KYC Status</label>
                <select value={editForm.kycStatus} onChange={e => setEditForm(f => ({ ...f, kycStatus: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                  <option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Tier Level</label>
                <select value={editForm.tierLevel} onChange={e => setEditForm(f => ({ ...f, tierLevel: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                  <option value="standard">Standard</option><option value="premium">Premium</option><option value="vip">VIP</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Max Sub-Accounts</label>
                <input type="number" value={editForm.maxSubAccounts} onChange={e => setEditForm(f => ({ ...f, maxSubAccounts: parseInt(e.target.value) }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">API Key Limit</label>
                <input type="number" value={editForm.apiKeyLimit} onChange={e => setEditForm(f => ({ ...f, apiKeyLimit: parseInt(e.target.value) }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Admin Notes</label>
              <textarea value={editForm.notes} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none resize-none" />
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
