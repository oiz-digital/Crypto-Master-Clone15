import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Cpu, Plus, RefreshCw, ToggleLeft, ToggleRight } from "lucide-react";

export default function AdminAiTradingPage() {
  const { toast } = useToast();
  const [strategies, setStrategies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "", description: "", riskLevel: "medium",
    winRate: "0", monthlyReturn: "0", maxDrawdown: "0",
    minInvestment: "100", subscriptionFee: "0", performanceFee: "20",
    isSimulation: false,
  });

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/api/v1/admin/advanced/ai/strategies");
      setStrategies(data.strategies ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function create() {
    if (!form.name) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/admin/advanced/ai/strategies", form);
      toast({ title: "AI strategy created" }); setShowCreate(false); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function toggleActive(id: string, current: boolean) {
    try {
      await apiClient.patch(`/api/v1/admin/advanced/ai/strategies/${id}`, { isActive: !current });
      load();
    } catch { }
  }

  const RISK_COLORS: Record<string, string> = {
    low: "text-emerald-400 bg-emerald-500/10",
    medium: "text-yellow-400 bg-yellow-500/10",
    high: "text-red-400 bg-red-500/10",
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Cpu className="w-6 h-6 text-blue-400" />AI Trading Strategies</h1>
            <p className="text-white/50 text-sm mt-1">Manage AI strategy marketplace</p>
          </div>
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold transition-all">
            <Plus className="w-4 h-4" />Add Strategy
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-white">{strategies.length}</p><p className="text-white/40 text-xs">Total Strategies</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-emerald-400">{strategies.filter((s: any) => s.isActive).length}</p><p className="text-white/40 text-xs">Active</p></div>
          <div className="glass-card p-4 text-center"><p className="text-2xl font-bold text-blue-400">{strategies.reduce((s, str: any) => s + (str.subscribersCount ?? 0), 0)}</p><p className="text-white/40 text-xs">Total Subscribers</p></div>
        </div>

        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-white/40 text-xs border-b border-white/5">
                <th className="text-left px-4 py-3">Strategy</th><th className="text-right px-4 py-3">Win Rate</th>
                <th className="text-right px-4 py-3">30D ROI</th><th className="text-right px-4 py-3">Subscribers</th>
                <th className="text-right px-4 py-3">Risk</th><th className="text-right px-4 py-3">Active</th>
              </tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={6} className="text-center py-8"><RefreshCw className="w-5 h-5 animate-spin mx-auto text-white/30" /></td></tr>
                  : strategies.length === 0 ? <tr><td colSpan={6} className="text-center py-8 text-white/30">No strategies yet</td></tr>
                  : strategies.map((s: any) => (
                    <tr key={s.id} className="border-b border-white/5 hover:bg-white/2">
                      <td className="px-4 py-3">
                        <p className="text-white font-medium">{s.name}</p>
                        <p className="text-white/40 text-xs">{s.isSimulation ? "Simulation" : "Live"}</p>
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-400">{parseFloat(s.winRate ?? "0").toFixed(1)}%</td>
                      <td className="px-4 py-3 text-right text-emerald-400">+{parseFloat(s.monthlyReturn ?? "0").toFixed(1)}%</td>
                      <td className="px-4 py-3 text-right text-white/70">{s.subscribersCount ?? 0}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`px-2 py-0.5 rounded text-xs capitalize ${RISK_COLORS[s.riskLevel] ?? ""}`}>{s.riskLevel}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => toggleActive(s.id, s.isActive)}>
                          {s.isActive ? <ToggleRight className="w-7 h-7 text-emerald-400 ml-auto" /> : <ToggleLeft className="w-7 h-7 text-white/20 ml-auto" />}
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
            <h3 className="text-white font-bold">Add AI Strategy</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "name", label: "Strategy Name*" },
                { key: "winRate", label: "Win Rate (%)" },
                { key: "monthlyReturn", label: "30D Return (%)" },
                { key: "maxDrawdown", label: "Max Drawdown (%)" },
                { key: "minInvestment", label: "Min Investment (USDT)" },
                { key: "subscriptionFee", label: "Subscription Fee (USDT)" },
                { key: "performanceFee", label: "Performance Fee (%)" },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs text-white/50 mb-1 block">{f.label}</label>
                  <input value={(form as any)[f.key]} onChange={e => setForm(r => ({ ...r, [f.key]: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
                </div>
              ))}
              <div>
                <label className="text-xs text-white/50 mb-1 block">Risk Level</label>
                <select value={form.riskLevel} onChange={e => setForm(r => ({ ...r, riskLevel: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                  <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={form.isSimulation} onChange={e => setForm(r => ({ ...r, isSimulation: e.target.checked }))} className="w-4 h-4" />
                <label className="text-xs text-white/50">Simulation Mode</label>
              </div>
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Description</label>
              <textarea value={form.description} onChange={e => setForm(r => ({ ...r, description: e.target.value }))} rows={2}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none resize-none" />
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowCreate(false)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
              <button onClick={create} disabled={submitting} className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                {submitting ? "Creating..." : "Create Strategy"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
