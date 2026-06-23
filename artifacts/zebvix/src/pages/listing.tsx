import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TrendingUp, Plus, RefreshCw, CheckCircle2, Clock, XCircle, ChevronLeft } from "lucide-react";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/format";

const STATUS_COLORS: Record<string, string> = {
  submitted: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  under_review: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  approved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  rejected: "bg-red-500/15 text-red-400 border-red-500/30",
  listed: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  delisted: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
};

const emptyForm = {
  coinSymbol: "", coinName: "", primaryNetwork: "", contractAddress: "",
  tokenStandard: "", decimals: 18, website: "", whitepaper: "",
  description: "", twitter: "", telegram: "", coingeckoId: "",
};

export default function ListingPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<"form" | "history">("form");
  const [requests, setRequests] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<any>(emptyForm);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await apiClient.get("/api/v1/listing/my");
      setRequests(res.data.requests ?? []);
    } catch {}
    finally { setLoadingHistory(false); }
  };

  useEffect(() => { loadHistory(); }, []);

  const submit = async () => {
    if (!form.coinSymbol || !form.coinName || !form.primaryNetwork) {
      toast({ variant: "destructive", title: "Please fill required fields (Symbol, Name, Network)" });
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/listing/request", { ...form, decimals: parseInt(form.decimals) });
      toast({ title: "Listing request submitted!", description: "We'll review your request within 3-5 business days." });
      setForm(emptyForm); setTab("history"); loadHistory();
    } catch (e: any) {
      toast({ variant: "destructive", title: e.response?.data?.error ?? "Submission failed" });
    } finally { setSubmitting(false); }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight">Coin Listing</h1>
              <p className="text-xs text-muted-foreground">Apply to list your coin on Zebvix Exchange</p>
            </div>
          </div>
          <div className="flex gap-1">
            <Button size="sm" variant={tab === "form" ? "default" : "ghost"} className="h-7 text-xs" onClick={() => setTab("form")}>Apply</Button>
            <Button size="sm" variant={tab === "history" ? "default" : "ghost"} className="h-7 text-xs" onClick={() => setTab("history")}>
              My Requests {requests.length > 0 && <Badge className="ml-1 h-4 w-4 p-0 text-[9px]">{requests.length}</Badge>}
            </Button>
          </div>
        </div>

        {tab === "form" ? (
          <Card className="glass-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm">Listing Application</CardTitle>
              <p className="text-[10px] text-muted-foreground">Fields marked with * are required</p>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[["Token Symbol *", "coinSymbol", "MYTOKEN"], ["Token Name *", "coinName", "My Token"]].map(([l, k, p]) => (
                  <div key={k}>
                    <Label className="text-xs mb-1 block">{l}</Label>
                    <Input className="h-8 text-sm uppercase" placeholder={p as string}
                      value={form[k] ?? ""} onChange={e => setForm((f: any) => ({ ...f, [k]: k === "coinSymbol" ? e.target.value.toUpperCase() : e.target.value }))} />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs mb-1 block">Primary Network *</Label>
                  <Input className="h-8 text-sm" placeholder="ethereum, bsc, polygon…" value={form.primaryNetwork}
                    onChange={e => setForm((f: any) => ({ ...f, primaryNetwork: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs mb-1 block">Token Standard</Label>
                  <Input className="h-8 text-sm" placeholder="ERC20, BEP20, TRC20…" value={form.tokenStandard}
                    onChange={e => setForm((f: any) => ({ ...f, tokenStandard: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs mb-1 block">Contract Address</Label>
                  <Input className="h-8 text-sm font-mono text-xs" placeholder="0x…" value={form.contractAddress}
                    onChange={e => setForm((f: any) => ({ ...f, contractAddress: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs mb-1 block">Decimals</Label>
                  <Input className="h-8 text-sm" type="number" value={form.decimals}
                    onChange={e => setForm((f: any) => ({ ...f, decimals: e.target.value }))} />
                </div>
              </div>
              {[["Website", "website", "https://…"], ["Whitepaper", "whitepaper", "https://…"], ["CoinGecko ID", "coingeckoId", "my-token"]].map(([l, k, p]) => (
                <div key={k}>
                  <Label className="text-xs mb-1 block">{l}</Label>
                  <Input className="h-8 text-sm" placeholder={p as string} value={form[k] ?? ""}
                    onChange={e => setForm((f: any) => ({ ...f, [k]: e.target.value }))} />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3">
                {[["Twitter", "twitter"], ["Telegram", "telegram"]].map(([l, k]) => (
                  <div key={k}>
                    <Label className="text-xs mb-1 block">{l}</Label>
                    <Input className="h-8 text-sm" placeholder={`${l} URL…`} value={form[k] ?? ""}
                      onChange={e => setForm((f: any) => ({ ...f, [k]: e.target.value }))} />
                  </div>
                ))}
              </div>
              <div>
                <Label className="text-xs mb-1 block">Description</Label>
                <Textarea placeholder="Brief description of your project…" rows={3} className="text-sm"
                  value={form.description} onChange={e => setForm((f: any) => ({ ...f, description: e.target.value }))} />
              </div>
              <Button className="w-full" onClick={submit} disabled={submitting}>
                {submitting ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                Submit Listing Request
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="glass-card">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">My Listing Requests</CardTitle>
                <Button size="sm" variant="ghost" className="h-7" onClick={loadHistory} disabled={loadingHistory}>
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingHistory ? "animate-spin" : ""}`} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {requests.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <TrendingUp className="h-6 w-6 mx-auto mb-2 opacity-30" />
                  <p className="text-xs">No listing requests yet</p>
                  <Button size="sm" className="mt-3" onClick={() => setTab("form")}>Submit a request</Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {requests.map(r => (
                    <div key={r.id} className="p-3 rounded-lg bg-muted/20 border border-border/30">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{r.coinName}</span>
                          <Badge variant="outline" className="text-[9px] font-mono">{r.coinSymbol}</Badge>
                          <Badge variant="outline" className={`text-[9px] ${STATUS_COLORS[r.status] ?? "bg-muted"}`}>{r.status}</Badge>
                        </div>
                        <span className="text-[10px] text-muted-foreground">{formatDate(r.createdAt)}</span>
                      </div>
                      {r.reviewNotes && <p className="text-xs text-muted-foreground mt-1.5">📝 {r.reviewNotes}</p>}
                      {r.rejectionReason && <p className="text-xs text-red-400 mt-1.5">✗ {r.rejectionReason}</p>}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
