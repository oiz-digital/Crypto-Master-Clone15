import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Rocket, Plus, RefreshCw, Edit2 } from "lucide-react";

type Project = {
  id: string; name: string; symbol: string; status: string;
  tokenPrice: string; raisedAmount: string; hardCap: string;
  startAt: string | null; endAt: string | null; createdAt: string;
};

const STATUS_COLORS: Record<string, string> = {
  upcoming: "text-blue-400 bg-blue-500/10",
  whitelist: "text-purple-400 bg-purple-500/10",
  sale: "text-emerald-400 bg-emerald-500/10",
  ended: "text-white/40 bg-white/5",
  claimed: "text-yellow-400 bg-yellow-500/10",
};

export default function AdminLaunchpadPage() {
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "", symbol: "", description: "", tokenPrice: "", quoteCoin: "USDT",
    hardCap: "", softCap: "", minAllocation: "", maxAllocation: "",
    saleSupply: "", totalSupply: "", whitelistEnabled: false,
    status: "upcoming", startAt: "", endAt: "", claimAt: "",
    websiteUrl: "", logoUrl: "",
  });

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/api/v1/admin/advanced/launchpad/projects");
      setProjects(data.projects ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function create() {
    if (!form.name || !form.symbol || !form.tokenPrice) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/admin/advanced/launchpad/projects", form);
      toast({ title: "Launchpad project created" }); setShowCreate(false); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function updateStatus(id: string, status: string) {
    try {
      await apiClient.patch(`/api/v1/admin/advanced/launchpad/projects/${id}`, { status });
      toast({ title: `Status updated to ${status}` }); load();
    } catch { }
  }

  const totalRaised = projects.reduce((s, p) => s + parseFloat(p.raisedAmount ?? "0"), 0);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Rocket className="w-6 h-6 text-orange-400" />Launchpad</h1>
            <p className="text-white/50 text-sm mt-1">Manage IEO projects, token sales, and allocations</p>
          </div>
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-400 text-white rounded-xl text-sm font-semibold transition-all">
            <Plus className="w-4 h-4" />New Project
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-white">{projects.length}</p><p className="text-white/40 text-xs">Total Projects</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-emerald-400">{projects.filter(p => p.status === "sale").length}</p><p className="text-white/40 text-xs">Live Sales</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-orange-400">${totalRaised.toLocaleString()}</p><p className="text-white/40 text-xs">Total Raised (USDT)</p></div>
        </div>

        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-white/40 text-xs border-b border-white/5">
                <th className="text-left px-4 py-3">Project</th><th className="text-right px-4 py-3">Token Price</th>
                <th className="text-right px-4 py-3">Raised</th><th className="text-right px-4 py-3">Hard Cap</th>
                <th className="text-right px-4 py-3">Status</th><th className="text-right px-4 py-3">Actions</th>
              </tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="text-center py-8"><RefreshCw className="w-5 h-5 animate-spin mx-auto text-white/30" /></td></tr>
                ) : projects.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-8 text-white/30">No projects yet</td></tr>
                ) : projects.map(p => (
                  <tr key={p.id} className="border-b border-white/5 hover:bg-white/2">
                    <td className="px-4 py-3">
                      <p className="text-white font-medium">{p.name}</p>
                      <p className="text-white/40 text-xs">${p.symbol}</p>
                    </td>
                    <td className="px-4 py-3 text-right text-white/70 font-mono">{parseFloat(p.tokenPrice).toFixed(4)} USDT</td>
                    <td className="px-4 py-3 text-right text-emerald-400 font-mono">{parseFloat(p.raisedAmount ?? "0").toLocaleString()}</td>
                    <td className="px-4 py-3 text-right text-white/60">{p.hardCap ? parseFloat(p.hardCap).toLocaleString() : "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`px-2 py-0.5 rounded text-xs capitalize ${STATUS_COLORS[p.status] ?? ""}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <select value={p.status} onChange={e => updateStatus(p.id, e.target.value)}
                        className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-white text-xs focus:outline-none">
                        {["upcoming", "whitelist", "sale", "ended", "claimed"].map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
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
          <div className="glass-card p-6 w-full max-w-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-white font-bold text-lg">Create Launchpad Project</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "name", label: "Project Name*" },
                { key: "symbol", label: "Token Symbol*" },
                { key: "tokenPrice", label: "Token Price (USDT)*" },
                { key: "totalSupply", label: "Total Supply" },
                { key: "saleSupply", label: "Sale Supply" },
                { key: "hardCap", label: "Hard Cap (USDT)" },
                { key: "softCap", label: "Soft Cap (USDT)" },
                { key: "minAllocation", label: "Min Allocation (USDT)" },
                { key: "maxAllocation", label: "Max Allocation (USDT)" },
                { key: "websiteUrl", label: "Website URL" },
                { key: "startAt", label: "Sale Start (datetime)" },
                { key: "endAt", label: "Sale End (datetime)" },
                { key: "claimAt", label: "Claim Date (datetime)" },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs text-white/50 mb-1 block">{f.label}</label>
                  <input value={(form as any)[f.key]} onChange={e => setForm(r => ({ ...r, [f.key]: e.target.value }))} type={f.key.endsWith("At") ? "datetime-local" : "text"}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
                </div>
              ))}
              <div>
                <label className="text-xs text-white/50 mb-1 block">Initial Status</label>
                <select value={form.status} onChange={e => setForm(r => ({ ...r, status: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                  {["upcoming", "whitelist", "sale"].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={form.whitelistEnabled} onChange={e => setForm(r => ({ ...r, whitelistEnabled: e.target.checked }))} className="w-4 h-4" />
                <label className="text-xs text-white/50">Whitelist Required</label>
              </div>
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Description</label>
              <textarea value={form.description} onChange={e => setForm(r => ({ ...r, description: e.target.value }))} rows={2}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none resize-none" />
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowCreate(false)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
              <button onClick={create} disabled={submitting} className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                {submitting ? "Creating..." : "Create Project"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
