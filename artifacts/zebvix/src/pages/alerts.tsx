import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Bell, Plus, Trash2, RefreshCw, CheckCircle, Volume2, Mail, Globe } from "lucide-react";

type Alert = {
  id: string; symbol: string; alertType: string; condition: string;
  targetValue: string; channels: string[]; isRepeating: boolean;
  isTriggered: boolean; isActive: boolean; triggeredAt: string | null; createdAt: string;
};

const ALERT_TYPES = [
  { value: "price_above", label: "Price Above" },
  { value: "price_below", label: "Price Below" },
  { value: "volume_spike", label: "Volume Spike" },
  { value: "liquidation", label: "Liquidation Alert" },
  { value: "funding", label: "Funding Rate" },
  { value: "position", label: "Position Alert" },
];
const SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT", "AVAXUSDT", "DOTUSDT", "ADAUSDT"];
const CHANNELS = [
  { value: "browser", label: "Browser", icon: Globe },
  { value: "email", label: "Email", icon: Mail },
  { value: "sms", label: "SMS", icon: Volume2 },
];

export default function AlertsPage() {
  const { toast } = useToast();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    symbol: "BTCUSDT",
    alertType: "price_above",
    condition: "above",
    targetValue: "",
    channels: ["browser"] as string[],
    isRepeating: false,
  });

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/api/v1/alerts");
      setAlerts(data.alerts ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function createAlert() {
    if (!form.targetValue && !["volume_spike", "liquidation", "funding", "position"].includes(form.alertType)) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/alerts", form);
      toast({ title: "Alert created" });
      setShowCreate(false); setForm({ symbol: "BTCUSDT", alertType: "price_above", condition: "above", targetValue: "", channels: ["browser"], isRepeating: false }); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function deleteAlert(id: string) {
    try {
      await apiClient.delete(`/api/v1/alerts/${id}`);
      toast({ title: "Alert deleted" }); load();
    } catch { }
  }

  function toggleChannel(ch: string) {
    setForm(f => ({
      ...f,
      channels: f.channels.includes(ch) ? f.channels.filter(c => c !== ch) : [...f.channels, ch],
    }));
  }

  const activeAlerts = alerts.filter(a => a.isActive && !a.isTriggered);
  const triggeredAlerts = alerts.filter(a => a.isTriggered);

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Bell className="w-6 h-6 text-yellow-400" />Price Alerts</h1>
            <p className="text-sm text-white/50 mt-1">Price, volume, funding & liquidation alerts • Multi-channel notifications</p>
          </div>
          <button onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold transition-all">
            <Plus className="w-4 h-4" />New Alert
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="glass-card p-4 text-center">
            <p className="text-2xl font-bold text-yellow-400">{activeAlerts.length}</p>
            <p className="text-white/40 text-xs mt-1">Active Alerts</p>
          </div>
          <div className="glass-card p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{triggeredAlerts.length}</p>
            <p className="text-white/40 text-xs mt-1">Triggered</p>
          </div>
          <div className="glass-card p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{alerts.length}</p>
            <p className="text-white/40 text-xs mt-1">Total Created</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-8"><RefreshCw className="w-6 h-6 text-blue-400 animate-spin" /></div>
        ) : alerts.length === 0 ? (
          <div className="text-center py-16 text-white/30">
            <Bell className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg">No alerts set</p>
            <p className="text-sm mt-1">Create alerts to never miss important market moves</p>
          </div>
        ) : (
          <div className="glass-card p-6">
            <div className="space-y-3">
              {alerts.map(a => (
                <div key={a.id} className={`flex items-center justify-between p-4 rounded-xl border ${a.isTriggered ? "bg-emerald-500/5 border-emerald-500/20" : "bg-white/5 border-white/5"}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${a.isTriggered ? "bg-emerald-400" : a.isActive ? "bg-yellow-400 animate-pulse" : "bg-white/20"}`} />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-white font-semibold text-sm">{a.symbol}</span>
                        <span className="text-white/40 text-xs">{ALERT_TYPES.find(t => t.value === a.alertType)?.label ?? a.alertType}</span>
                        {a.targetValue && <span className="text-blue-400 text-xs font-mono">{a.condition} ${parseFloat(a.targetValue).toLocaleString()}</span>}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {(Array.isArray(a.channels) ? a.channels : []).map((ch: string) => {
                          const C = CHANNELS.find(c => c.value === ch);
                          return C ? <span key={ch} className="text-white/30 text-xs flex items-center gap-0.5"><C.icon className="w-3 h-3" />{C.label}</span> : null;
                        })}
                        {a.isRepeating && <span className="text-white/30 text-xs">• Repeating</span>}
                        {a.isTriggered && a.triggeredAt && <span className="text-emerald-400 text-xs">✓ Triggered {new Date(a.triggeredAt).toLocaleTimeString()}</span>}
                      </div>
                    </div>
                  </div>
                  <button onClick={() => deleteAlert(a.id)} className="text-white/20 hover:text-red-400 transition-colors p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card p-6 w-full max-w-md space-y-4">
            <h3 className="text-white font-bold text-lg">Create Alert</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-white/50 mb-1 block">Symbol</label>
                <select value={form.symbol} onChange={e => setForm(f => ({ ...f, symbol: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                  {SYMBOLS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Alert Type</label>
                <select value={form.alertType} onChange={e => {
                  const type = e.target.value;
                  const cond = type === "price_below" ? "below" : "above";
                  setForm(f => ({ ...f, alertType: type, condition: cond }));
                }}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                  {ALERT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
            </div>
            {["price_above", "price_below"].includes(form.alertType) && (
              <div>
                <label className="text-xs text-white/50 mb-1 block">Target Price (USDT)</label>
                <input value={form.targetValue} onChange={e => setForm(f => ({ ...f, targetValue: e.target.value }))} placeholder="e.g. 70000"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
              </div>
            )}
            <div>
              <label className="text-xs text-white/50 mb-2 block">Notification Channels</label>
              <div className="flex gap-2">
                {CHANNELS.map(ch => (
                  <button key={ch.value} onClick={() => toggleChannel(ch.value)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${form.channels.includes(ch.value) ? "bg-blue-500 text-white" : "bg-white/5 text-white/50"}`}>
                    <ch.icon className="w-3.5 h-3.5" />{ch.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isRepeating} onChange={e => setForm(f => ({ ...f, isRepeating: e.target.checked }))} className="w-4 h-4 rounded" />
              <span className="text-white/70 text-sm">Repeat alert after trigger</span>
            </label>
            <div className="flex gap-2">
              <button onClick={() => setShowCreate(false)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
              <button onClick={createAlert} disabled={submitting}
                className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                {submitting ? "Creating..." : "Create Alert"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
