import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  GitBranch, DollarSign, Users, TrendingUp, Plus, RefreshCw,
  CheckCircle2, Clock, ChevronRight
} from "lucide-react";
import { useState } from "react";
import { formatDate } from "@/lib/format";

export default function ReferralEnginePage() {
  const qc = useQueryClient();
  const { data: overview, isLoading: loadOverview, refetch } = useQuery({
    queryKey: ["/api/v1/admin/referral"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/referral"); if (!r.ok) throw new Error("F"); return r.json(); },
  });
  const { data: commissionsData, isLoading: loadCommissions } = useQuery({
    queryKey: ["/api/v1/admin/referral/commissions"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/referral/commissions"); if (!r.ok) throw new Error("F"); return r.json(); },
  });
  const { data: rules = [], isLoading: loadRules } = useQuery({
    queryKey: ["/api/v1/admin/referral/rules"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/referral/rules"); if (!r.ok) throw new Error("F"); return r.json(); },
  });

  const [ruleForm, setRuleForm] = useState({ name: "", level: "1", commissionType: "percentage", commissionValue: "", tradingType: "spot" });
  const set = (k: string, v: string) => setRuleForm(f => ({ ...f, [k]: v }));

  const createRule = useMutation({
    mutationFn: async () => {
      const r = await fetch("/api/v1/admin/referral/rules", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...ruleForm, level: parseInt(ruleForm.level), commissionValue: ruleForm.commissionValue }),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/v1/admin/referral/rules"] }),
  });

  const payCommission = useMutation({
    mutationFn: async (id: string) => {
      const r = await fetch(`/api/v1/admin/referral/commissions/${id}/pay`, { method: "POST" });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/v1/admin/referral/commissions"] }),
  });

  const topReferrers = overview?.topReferrers ?? [];
  const commissions = commissionsData?.commissions ?? [];

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Referral Engine</h1>
            <p className="text-sm text-muted-foreground">Multi-level referral management</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2"><RefreshCw className="h-3.5 w-3.5" /> Refresh</Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Total Referrals", value: overview?.totalReferrals, icon: Users, color: "text-primary" },
            { label: "Direct Referrals", value: overview?.directReferrals, icon: ChevronRight, color: "text-cyan-400" },
            { label: "Total Commissions", value: overview?.totalCommissions ? `$${parseFloat(overview.totalCommissions).toFixed(2)}` : "—", icon: DollarSign, color: "text-green-400" },
            { label: "Pending Commissions", value: overview?.pendingCommissions ? `$${parseFloat(overview.pendingCommissions).toFixed(2)}` : "—", icon: Clock, color: "text-yellow-400" },
          ].map(s => (
            <Card key={s.label} className="glass-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{s.label}</p>
                  <s.icon className={`h-3.5 w-3.5 ${s.color}`} />
                </div>
                {loadOverview ? <Skeleton className="h-7 w-20" /> : <div className={`text-lg font-black ${s.color}`}>{s.value ?? "—"}</div>}
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="top-referrers">
          <TabsList className="bg-muted/30">
            <TabsTrigger value="top-referrers" className="text-xs gap-1.5"><TrendingUp className="h-3.5 w-3.5" />Top Referrers</TabsTrigger>
            <TabsTrigger value="commissions" className="text-xs gap-1.5"><DollarSign className="h-3.5 w-3.5" />Commissions</TabsTrigger>
            <TabsTrigger value="rules" className="text-xs gap-1.5"><GitBranch className="h-3.5 w-3.5" />Commission Rules</TabsTrigger>
          </TabsList>

          <TabsContent value="top-referrers" className="mt-4">
            <Card className="glass-card">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-border/50">
                      {["#", "User", "Direct", "Total Team", "Team Volume", "Rank"].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {loadOverview ? Array.from({ length: 10 }).map((_, i) => (
                        <tr key={i} className="border-b border-border/30">
                          {Array.from({ length: 6 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>)}
                        </tr>
                      )) : topReferrers.map((r: any, i: number) => (
                        <tr key={r.userId} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3 text-xs font-bold text-muted-foreground">#{i + 1}</td>
                          <td className="px-4 py-3">
                            <div className="text-xs font-medium">{r.firstName}</div>
                            <div className="text-[10px] text-muted-foreground">{r.email}</div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs font-bold">{r.directCount}</td>
                          <td className="px-4 py-3 font-mono text-xs">{r.totalCount}</td>
                          <td className="px-4 py-3 font-mono text-xs text-primary">${parseFloat(r.teamVolume || "0").toLocaleString()}</td>
                          <td className="px-4 py-3"><Badge variant="secondary" className="text-[9px] capitalize">{r.rank}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {topReferrers.length === 0 && !loadOverview && (
                    <div className="text-center py-12 text-sm text-muted-foreground">No referral data yet.</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="commissions" className="mt-4">
            <Card className="glass-card">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-border/50">
                      {["Beneficiary", "From", "Level", "Amount", "Coin", "Rate", "Status", "Actions"].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {loadCommissions ? Array.from({ length: 10 }).map((_, i) => (
                        <tr key={i} className="border-b border-border/30">
                          {Array.from({ length: 8 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>)}
                        </tr>
                      )) : commissions.map((c: any) => (
                        <tr key={c.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{c.beneficiaryId?.slice(0, 8)}...</td>
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{c.sourceUserId?.slice(0, 8)}...</td>
                          <td className="px-4 py-3"><Badge variant="secondary" className="text-[9px]">L{c.level}</Badge></td>
                          <td className="px-4 py-3 font-mono text-xs font-bold text-green-400">{parseFloat(c.commissionAmount).toFixed(6)}</td>
                          <td className="px-4 py-3 font-mono text-xs">{c.commissionCoin}</td>
                          <td className="px-4 py-3 font-mono text-xs">{(parseFloat(c.commissionRate) * 100).toFixed(2)}%</td>
                          <td className="px-4 py-3">
                            <Badge className={`text-[9px] border-0 ${c.status === "paid" ? "bg-green-500/10 text-green-400" : "bg-yellow-500/10 text-yellow-400"}`}>
                              {c.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            {c.status === "pending" && (
                              <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]"
                                onClick={() => payCommission.mutate(c.id)}>Pay</Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rules" className="mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="glass-card">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2"><Plus className="h-4 w-4 text-primary" />Add Rule</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div><Label className="text-xs">Rule Name</Label><Input value={ruleForm.name} onChange={e => set("name", e.target.value)} className="mt-1" /></div>
                  <div className="grid grid-cols-2 gap-2">
                    <div><Label className="text-xs">Level</Label>
                      <Select value={ruleForm.level} onValueChange={v => set("level", v)}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>{[1, 2, 3, 4, 5].map(l => <SelectItem key={l} value={String(l)}>Level {l}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label className="text-xs">Type</Label>
                      <Select value={ruleForm.commissionType} onValueChange={v => set("commissionType", v)}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percentage">Percentage</SelectItem>
                          <SelectItem value="fixed">Fixed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div><Label className="text-xs">Commission Value (%)</Label><Input type="number" step="0.01" value={ruleForm.commissionValue} onChange={e => set("commissionValue", e.target.value)} className="mt-1" /></div>
                  <div><Label className="text-xs">Trading Type</Label>
                    <Select value={ruleForm.tradingType} onValueChange={v => set("tradingType", v)}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["spot", "futures", "margin", "all"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button className="w-full" size="sm" onClick={() => createRule.mutate()} disabled={!ruleForm.name || !ruleForm.commissionValue || createRule.isPending}>
                    {createRule.isPending ? "Creating..." : "Add Rule"}
                  </Button>
                </CardContent>
              </Card>

              <div className="lg:col-span-2">
                <Card className="glass-card">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead><tr className="border-b border-border/50">
                          {["Rule", "Level", "Trading", "Commission", "Min Volume", "Status"].map(h => (
                            <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                          ))}
                        </tr></thead>
                        <tbody>
                          {loadRules ? Array.from({ length: 5 }).map((_, i) => (
                            <tr key={i} className="border-b border-border/30">
                              {Array.from({ length: 6 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>)}
                            </tr>
                          )) : rules.map((r: any) => (
                            <tr key={r.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                              <td className="px-4 py-3 font-medium text-sm">{r.name}</td>
                              <td className="px-4 py-3"><Badge variant="secondary" className="text-[9px]">L{r.level}</Badge></td>
                              <td className="px-4 py-3 text-xs capitalize">{r.tradingType}</td>
                              <td className="px-4 py-3 font-mono text-xs text-green-400">
                                {r.commissionType === "percentage" ? `${parseFloat(r.commissionValue).toFixed(2)}%` : `$${parseFloat(r.commissionValue).toFixed(4)}`}
                              </td>
                              <td className="px-4 py-3 font-mono text-xs">{parseFloat(r.minVolume).toLocaleString()}</td>
                              <td className="px-4 py-3"><Badge variant={r.isActive ? "default" : "secondary"} className="text-[9px]">{r.isActive ? "Active" : "Off"}</Badge></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {rules.length === 0 && !loadRules && (
                        <div className="text-center py-8 text-sm text-muted-foreground">No commission rules yet.</div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
