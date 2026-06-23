import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Building2, Users, Shield, Key, Plus, RefreshCw, CheckCircle, Settings, Trash2 } from "lucide-react";

type Institution = {
  id: string; companyName: string; companyType: string; country: string;
  contactEmail: string; kycStatus: string; tierLevel: string;
  maxSubAccounts: number; apiKeyLimit: number; approvedAt: string | null;
};
type SubAccount = {
  id: string; label: string; email: string; canTrade: boolean;
  canWithdraw: boolean; canDeposit: boolean; canAccessApi: boolean; status: string;
};

export default function InstitutionPage() {
  const { toast } = useToast();
  const [inst, setInst] = useState<Institution | null>(null);
  const [subs, setSubs] = useState<SubAccount[]>([]);
  const [tab, setTab] = useState<"overview" | "subaccounts">("overview");
  const [loading, setLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);
  const [showCreateSub, setShowCreateSub] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [regForm, setRegForm] = useState({ companyName: "", companyType: "", registrationNumber: "", country: "", contactEmail: "", contactPhone: "" });
  const [subForm, setSubForm] = useState({ label: "", email: "", canTrade: true, canWithdraw: false, canDeposit: true, canAccessApi: false });

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const [{ data: i }, { data: s }] = await Promise.all([
        apiClient.get("/api/v1/institution/profile"),
        apiClient.get("/api/v1/institution/sub-accounts"),
      ]);
      setInst(i.institution);
      setSubs(s.subAccounts ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function register() {
    if (!regForm.companyName || !regForm.contactEmail) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/institution/register", regForm);
      toast({ title: "Registration submitted" }); setShowRegister(false); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function createSub() {
    if (!subForm.label) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/institution/sub-accounts", subForm);
      toast({ title: "Sub-account created" }); setShowCreateSub(false); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function toggleSubStatus(id: string, current: string) {
    try {
      await apiClient.patch(`/api/v1/institution/sub-accounts/${id}`, { status: current === "active" ? "suspended" : "active" });
      load();
    } catch { }
  }

  async function deleteSub(id: string) {
    try {
      await apiClient.delete(`/api/v1/institution/sub-accounts/${id}`);
      toast({ title: "Sub-account removed" }); load();
    } catch { }
  }

  const KYC_STYLES: Record<string, string> = {
    pending: "text-yellow-400 bg-yellow-500/10",
    approved: "text-emerald-400 bg-emerald-500/10",
    rejected: "text-red-400 bg-red-500/10",
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Building2 className="w-6 h-6 text-blue-400" />Institutional</h1>
          <p className="text-sm text-white/50 mt-1">Corporate accounts • Sub-accounts • Team management • API access</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 text-blue-400 animate-spin" /></div>
        ) : !inst ? (
          <div className="glass-card p-12 text-center">
            <Building2 className="w-16 h-16 mx-auto mb-4 text-white/20" />
            <h2 className="text-white text-xl font-bold mb-2">Register Institutional Account</h2>
            <p className="text-white/40 mb-6">Get access to institutional features: sub-accounts, team management, API keys, enhanced limits, and dedicated support.</p>
            <button onClick={() => setShowRegister(true)} className="px-8 py-3 bg-blue-500 hover:bg-blue-400 text-white rounded-xl font-semibold transition-all">
              Apply Now
            </button>
          </div>
        ) : (
          <>
            {/* Institution Profile */}
            <div className="glass-card p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-500/20 flex items-center justify-center">
                    <Building2 className="w-7 h-7 text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-white text-xl font-bold">{inst.companyName}</h2>
                    <p className="text-white/40 text-sm">{inst.companyType} • {inst.country}</p>
                    <p className="text-white/30 text-xs">{inst.contactEmail}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-lg text-sm font-medium capitalize ${KYC_STYLES[inst.kycStatus] ?? ""}`}>{inst.kycStatus}</span>
                  <span className="px-3 py-1 rounded-lg text-sm bg-purple-500/10 text-purple-400 capitalize">{inst.tierLevel}</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 mt-4">
                <div className="bg-white/5 rounded-xl p-3 text-center"><p className="text-white/40 text-xs">Max Sub-Accounts</p><p className="text-white font-bold">{inst.maxSubAccounts}</p></div>
                <div className="bg-white/5 rounded-xl p-3 text-center"><p className="text-white/40 text-xs">Active Sub-Accounts</p><p className="text-white font-bold">{subs.filter(s => s.status === "active").length}</p></div>
                <div className="bg-white/5 rounded-xl p-3 text-center"><p className="text-white/40 text-xs">API Key Limit</p><p className="text-white font-bold">{inst.apiKeyLimit}</p></div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2">
              {(["overview", "subaccounts"] as const).map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className={`px-5 py-2 rounded-xl text-sm font-medium capitalize transition-all ${tab === t ? "bg-blue-500 text-white" : "bg-white/5 text-white/50"}`}>
                  {t === "subaccounts" ? "Sub-Accounts" : "Overview"}
                </button>
              ))}
            </div>

            {tab === "overview" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { icon: Shield, title: "KYC Verified", desc: inst.kycStatus === "approved" ? "Full institutional access" : "Verification in progress", color: "text-emerald-400" },
                  { icon: Users, title: "Team Management", desc: "Add team members with role-based access", color: "text-blue-400" },
                  { icon: Key, title: "API Management", desc: `Up to ${inst.apiKeyLimit} API keys with custom permissions`, color: "text-purple-400" },
                ].map(b => (
                  <div key={b.title} className="glass-card p-5">
                    <b.icon className={`w-8 h-8 ${b.color} mb-3`} />
                    <p className="text-white font-semibold">{b.title}</p>
                    <p className="text-white/40 text-xs mt-1">{b.desc}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === "subaccounts" && (
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-white font-semibold">Sub-Accounts ({subs.length}/{inst.maxSubAccounts})</h2>
                  <button onClick={() => setShowCreateSub(true)} disabled={subs.length >= inst.maxSubAccounts}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold transition-all disabled:opacity-40">
                    <Plus className="w-4 h-4" />Add Sub-Account
                  </button>
                </div>
                {subs.length === 0 ? (
                  <div className="text-center py-8 text-white/30"><Users className="w-8 h-8 mx-auto mb-2 opacity-30" /><p>No sub-accounts yet</p></div>
                ) : (
                  <div className="space-y-3">
                    {subs.map(s => (
                      <div key={s.id} className="bg-white/5 rounded-xl p-4 flex items-center justify-between">
                        <div>
                          <p className="text-white font-medium">{s.label}</p>
                          <p className="text-white/40 text-xs">{s.email ?? "No email"}</p>
                          <div className="flex gap-2 mt-1">
                            {s.canTrade && <span className="px-1.5 py-0.5 bg-blue-500/10 text-blue-400 text-xs rounded">Trade</span>}
                            {s.canDeposit && <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 text-xs rounded">Deposit</span>}
                            {s.canWithdraw && <span className="px-1.5 py-0.5 bg-orange-500/10 text-orange-400 text-xs rounded">Withdraw</span>}
                            {s.canAccessApi && <span className="px-1.5 py-0.5 bg-purple-500/10 text-purple-400 text-xs rounded">API</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-xs ${s.status === "active" ? "text-emerald-400 bg-emerald-500/10" : "text-red-400 bg-red-500/10"}`}>{s.status}</span>
                          <button onClick={() => toggleSubStatus(s.id, s.status)} className="p-1.5 text-white/30 hover:text-white transition-colors"><Settings className="w-4 h-4" /></button>
                          <button onClick={() => deleteSub(s.id)} className="p-1.5 text-white/30 hover:text-red-400 transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {showRegister && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card p-6 w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-white font-bold text-lg">Register Institution Account</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "companyName", label: "Company Name*", placeholder: "Acme Corp" },
                { key: "companyType", label: "Company Type", placeholder: "LLC, Corp, etc." },
                { key: "registrationNumber", label: "Reg. Number", placeholder: "Optional" },
                { key: "country", label: "Country", placeholder: "United States" },
                { key: "contactEmail", label: "Contact Email*", placeholder: "admin@company.com" },
                { key: "contactPhone", label: "Contact Phone", placeholder: "+1234567890" },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs text-white/50 mb-1 block">{f.label}</label>
                  <input value={(regForm as any)[f.key]} onChange={e => setRegForm(r => ({ ...r, [f.key]: e.target.value }))} placeholder={f.placeholder}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowRegister(false)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
              <button onClick={register} disabled={submitting} className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                {submitting ? "Submitting..." : "Submit Application"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateSub && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card p-6 w-full max-w-md space-y-4">
            <h3 className="text-white font-bold text-lg">Create Sub-Account</h3>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Label*</label>
              <input value={subForm.label} onChange={e => setSubForm(f => ({ ...f, label: e.target.value }))} placeholder="Trading Desk A"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Email (optional)</label>
              <input value={subForm.email} onChange={e => setSubForm(f => ({ ...f, email: e.target.value }))} placeholder="trader@company.com"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none" />
            </div>
            <div>
              <label className="text-xs text-white/50 mb-2 block">Permissions</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: "canTrade", label: "Trade" },
                  { key: "canDeposit", label: "Deposit" },
                  { key: "canWithdraw", label: "Withdraw" },
                  { key: "canAccessApi", label: "API Access" },
                ].map(p => (
                  <label key={p.key} className="flex items-center gap-2 cursor-pointer bg-white/5 rounded-xl p-2">
                    <input type="checkbox" checked={(subForm as any)[p.key]} onChange={e => setSubForm(f => ({ ...f, [p.key]: e.target.checked }))} className="w-4 h-4" />
                    <span className="text-white/70 text-sm">{p.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowCreateSub(false)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
              <button onClick={createSub} disabled={submitting} className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                {submitting ? "Creating..." : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
