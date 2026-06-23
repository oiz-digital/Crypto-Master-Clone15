import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Rocket, Clock, CheckCircle, Star, RefreshCw, ExternalLink, Globe } from "lucide-react";

type Project = {
  id: string; name: string; symbol: string; description: string;
  logoUrl: string; websiteUrl: string; tokenPrice: string; quoteCoin: string;
  hardCap: string; softCap: string; raisedAmount: string;
  minAllocation: string; maxAllocation: string; whitelistEnabled: boolean;
  status: string; startAt: string | null; endAt: string | null; claimAt: string | null;
  saleSupply: string; totalSupply: string;
};
type Subscription = {
  id: string; projectId: string; amount: string; tokenAllocation: string;
  status: string; isClaimed: boolean; createdAt: string;
};

const STATUS_STYLES: Record<string, string> = {
  upcoming: "bg-blue-500/10 text-blue-400 border border-blue-500/30",
  whitelist: "bg-purple-500/10 text-purple-400 border border-purple-500/30",
  sale: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30",
  ended: "bg-white/10 text-white/40",
  claimed: "bg-yellow-500/10 text-yellow-400",
};

function pct(raised: string, cap: string) {
  const r = parseFloat(raised ?? "0");
  const c = parseFloat(cap ?? "1");
  return c > 0 ? Math.min((r / c) * 100, 100) : 0;
}

export default function LaunchpadPage() {
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [selected, setSelected] = useState<Project | null>(null);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { load(); }, []);
  async function load() {
    setLoading(true);
    try {
      const [{ data: p }, { data: s }] = await Promise.all([
        apiClient.get("/api/v1/launchpad/projects"),
        apiClient.get("/api/v1/launchpad/my-subscriptions"),
      ]);
      setProjects(p.projects ?? []);
      setSubs(s.subscriptions ?? []);
    } catch { } finally { setLoading(false); }
  }

  async function subscribe() {
    if (!selected || !amount) return;
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/launchpad/subscribe", { projectId: selected.id, amount });
      toast({ title: `Subscribed to ${selected.name} IEO` });
      setSelected(null); setAmount(""); load();
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally { setSubmitting(false); }
  }

  async function claim(projectId: string) {
    try {
      await apiClient.post(`/api/v1/launchpad/claim/${projectId}`);
      toast({ title: "Tokens claimed!" }); load();
    } catch (e: any) {
      toast({ title: "Claim failed", description: e.message, variant: "destructive" });
    }
  }

  const subscribedIds = new Set(subs.map(s => s.projectId));

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Rocket className="w-6 h-6 text-orange-400" />Launchpad
          </h1>
          <p className="text-sm text-white/50 mt-1">Early Token Access • IEO Participation • Exclusive Allocations</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 text-blue-400 animate-spin" /></div>
        ) : projects.length === 0 ? (
          <div className="text-center py-20 text-white/30">
            <Rocket className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg">No projects available yet</p>
            <p className="text-sm mt-1">Check back soon for upcoming token launches</p>
          </div>
        ) : (
          <div className="space-y-6">
            {projects.map(p => {
              const progress = pct(p.raisedAmount, p.hardCap);
              const mySub = subs.find(s => s.projectId === p.id);
              return (
                <div key={p.id} className="glass-card p-6">
                  <div className="flex flex-col md:flex-row md:items-start gap-6">
                    {/* Project Info */}
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-pink-600 flex items-center justify-center text-white font-bold text-xl shrink-0">
                        {p.symbol.slice(0, 2)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-white font-bold text-lg">{p.name}</h3>
                          <span className="text-white/50 text-sm">${p.symbol}</span>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${STATUS_STYLES[p.status] ?? ""}`}>{p.status}</span>
                          {p.whitelistEnabled && <span className="px-2 py-0.5 rounded text-xs bg-purple-500/10 text-purple-400">Whitelist</span>}
                        </div>
                        <p className="text-white/50 text-sm mt-1 line-clamp-2">{p.description ?? "Upcoming token launch"}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-white/40 flex-wrap">
                          {p.websiteUrl && <a href={p.websiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-white transition-colors"><Globe className="w-3 h-3" />Website</a>}
                          {p.startAt && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Start: {new Date(p.startAt).toLocaleDateString()}</span>}
                          {p.endAt && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />End: {new Date(p.endAt).toLocaleDateString()}</span>}
                        </div>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-4 md:w-80">
                      <div className="text-center">
                        <p className="text-white/40 text-xs">Token Price</p>
                        <p className="text-white font-bold">{parseFloat(p.tokenPrice).toFixed(4)} {p.quoteCoin}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-white/40 text-xs">Hard Cap</p>
                        <p className="text-white font-bold">{p.hardCap ? `${parseFloat(p.hardCap).toLocaleString()} ${p.quoteCoin}` : "—"}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-white/40 text-xs">Max Alloc</p>
                        <p className="text-white font-bold">{p.maxAllocation ? parseFloat(p.maxAllocation).toLocaleString() : "—"} {p.quoteCoin}</p>
                      </div>
                    </div>
                  </div>

                  {/* Progress */}
                  {p.hardCap && (
                    <div className="mt-4 space-y-1.5">
                      <div className="flex justify-between text-xs text-white/40">
                        <span>Raised: {parseFloat(p.raisedAmount ?? "0").toLocaleString()} {p.quoteCoin}</span>
                        <span>{progress.toFixed(1)}% / {parseFloat(p.hardCap).toLocaleString()} {p.quoteCoin}</span>
                      </div>
                      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-orange-500 to-pink-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-4 flex items-center gap-3">
                    {mySub ? (
                      <div className="flex items-center gap-3">
                        <div className="px-4 py-2 bg-emerald-500/10 text-emerald-400 rounded-xl text-sm font-medium">
                          <CheckCircle className="w-4 h-4 inline mr-1" />Subscribed: {parseFloat(mySub.amount).toFixed(2)} {p.quoteCoin} → {parseFloat(mySub.tokenAllocation ?? "0").toFixed(4)} {p.symbol}
                        </div>
                        {p.status === "claimed" && !mySub.isClaimed && (
                          <button onClick={() => claim(p.id)} className="px-4 py-2 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 rounded-xl text-sm font-medium transition-all">
                            <Star className="w-4 h-4 inline mr-1" />Claim Tokens
                          </button>
                        )}
                        {mySub.isClaimed && <span className="text-xs text-white/40">✓ Claimed</span>}
                      </div>
                    ) : ["whitelist", "sale"].includes(p.status) ? (
                      <button onClick={() => { setSelected(p); setAmount(""); }}
                        className="px-6 py-2 bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-400 hover:to-pink-400 text-white rounded-xl text-sm font-semibold transition-all">
                        <Rocket className="w-4 h-4 inline mr-1" />Participate
                      </button>
                    ) : (
                      <span className="text-white/30 text-sm capitalize">{p.status}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {selected && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="glass-card p-6 w-full max-w-md space-y-4">
              <h3 className="text-white font-bold text-lg">Participate in {selected.name}</h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white/5 rounded-xl p-2"><p className="text-white/40">Token Price</p><p className="text-white font-bold">{selected.tokenPrice} {selected.quoteCoin}</p></div>
                <div className="bg-white/5 rounded-xl p-2"><p className="text-white/40">Max Alloc</p><p className="text-white font-bold">{selected.maxAllocation ?? "—"} {selected.quoteCoin}</p></div>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Amount ({selected.quoteCoin})</label>
                <input value={amount} onChange={e => setAmount(e.target.value)} placeholder={`Min: ${selected.minAllocation ?? "10"}`}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
              </div>
              {amount && <div className="text-xs text-white/40 flex justify-between">
                <span>Estimated Tokens</span>
                <span className="text-orange-400 font-semibold">{(parseFloat(amount || "0") / parseFloat(selected.tokenPrice)).toFixed(4)} {selected.symbol}</span>
              </div>}
              <div className="flex gap-2">
                <button onClick={() => setSelected(null)} className="flex-1 py-2.5 bg-white/5 text-white/60 rounded-xl text-sm">Cancel</button>
                <button onClick={subscribe} disabled={submitting}
                  className="flex-1 py-2.5 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                  {submitting ? "Subscribing..." : "Confirm"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
