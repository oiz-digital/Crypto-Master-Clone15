import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Tag, Percent, Plus, Trash2, RefreshCw, Copy, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { formatDate } from "@/lib/format";

export default function PromotionsPage() {
  const qc = useQueryClient();
  const { data: rules = [], isLoading: loadRules, refetch: refetchRules } = useQuery({
    queryKey: ["/api/v1/admin/promotions/rules"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/promotions/rules"); if (!r.ok) throw new Error("F"); return r.json(); },
  });
  const { data: codes = [], isLoading: loadCodes, refetch: refetchCodes } = useQuery({
    queryKey: ["/api/v1/admin/promotions/codes"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/promotions/codes"); if (!r.ok) throw new Error("F"); return r.json(); },
  });

  const [codeForm, setCodeForm] = useState({ code: "", discountType: "percentage", discountValue: "", maxUsage: "", expiresAt: "" });
  const setCode = (k: string, v: string) => setCodeForm(f => ({ ...f, [k]: v }));

  const createCode = useMutation({
    mutationFn: async () => {
      const r = await fetch("/api/v1/admin/promotions/codes", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...codeForm, maxUsage: codeForm.maxUsage ? parseInt(codeForm.maxUsage) : undefined }),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => {
      setCodeForm({ code: "", discountType: "percentage", discountValue: "", maxUsage: "", expiresAt: "" });
      qc.invalidateQueries({ queryKey: ["/api/v1/admin/promotions/codes"] });
    },
  });

  const deleteCode = useMutation({
    mutationFn: async (id: string) => {
      const r = await fetch(`/api/v1/admin/promotions/codes/${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error("Failed");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/v1/admin/promotions/codes"] }),
  });

  const [ruleForm, setRuleForm] = useState({ name: "", type: "deposit_bonus", description: "" });
  const setR = (k: string, v: string) => setRuleForm(f => ({ ...f, [k]: v }));

  const createRule = useMutation({
    mutationFn: async () => {
      const r = await fetch("/api/v1/admin/promotions/rules", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ruleForm),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => {
      setRuleForm({ name: "", type: "deposit_bonus", description: "" });
      qc.invalidateQueries({ queryKey: ["/api/v1/admin/promotions/rules"] });
    },
  });

  const [copied, setCopied] = useState<string | null>(null);
  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Promotions Engine</h1>
            <p className="text-sm text-muted-foreground">Promotion rules, promo codes & coupons</p>
          </div>
        </div>

        <Tabs defaultValue="codes">
          <TabsList className="bg-muted/30">
            <TabsTrigger value="codes" className="text-xs gap-1.5"><Tag className="h-3.5 w-3.5" />Promo Codes</TabsTrigger>
            <TabsTrigger value="rules" className="text-xs gap-1.5"><Percent className="h-3.5 w-3.5" />Promotion Rules</TabsTrigger>
          </TabsList>

          <TabsContent value="codes" className="mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Create code */}
              <Card className="glass-card">
                <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold flex items-center gap-2"><Plus className="h-4 w-4 text-primary" />Create Promo Code</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div><Label className="text-xs">Code</Label><Input value={codeForm.code} onChange={e => setCode("code", e.target.value.toUpperCase())} className="mt-1 font-mono" placeholder="SUMMER20" /></div>
                  <div><Label className="text-xs">Discount Type</Label>
                    <Select value={codeForm.discountType} onValueChange={v => setCode("discountType", v)}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage">Percentage</SelectItem>
                        <SelectItem value="fixed">Fixed Amount</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label className="text-xs">Discount Value ({codeForm.discountType === "percentage" ? "%" : "$"})</Label>
                    <Input type="number" step="0.01" value={codeForm.discountValue} onChange={e => setCode("discountValue", e.target.value)} className="mt-1" />
                  </div>
                  <div><Label className="text-xs">Max Usage (leave blank = unlimited)</Label>
                    <Input type="number" value={codeForm.maxUsage} onChange={e => setCode("maxUsage", e.target.value)} className="mt-1" />
                  </div>
                  <div><Label className="text-xs">Expires At</Label>
                    <Input type="datetime-local" value={codeForm.expiresAt} onChange={e => setCode("expiresAt", e.target.value)} className="mt-1" />
                  </div>
                  <Button className="w-full" size="sm" onClick={() => createCode.mutate()} disabled={!codeForm.code || !codeForm.discountValue || createCode.isPending}>
                    {createCode.isPending ? "Creating..." : "Create Code"}
                  </Button>
                </CardContent>
              </Card>

              {/* Code list */}
              <div className="lg:col-span-2">
                <Card className="glass-card">
                  <CardHeader className="pb-2 flex flex-row items-center justify-between">
                    <CardTitle className="text-sm font-semibold">{codes.length} Active Codes</CardTitle>
                    <Button variant="outline" size="sm" onClick={() => refetchCodes()} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /></Button>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead><tr className="border-b border-border/50">
                          {["Code", "Discount", "Usage", "Expires", "Actions"].map(h => (
                            <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                          ))}
                        </tr></thead>
                        <tbody>
                          {loadCodes ? Array.from({ length: 6 }).map((_, i) => (
                            <tr key={i} className="border-b border-border/30">
                              {Array.from({ length: 5 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>)}
                            </tr>
                          )) : codes.map((c: any) => (
                            <tr key={c.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <code className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">{c.code}</code>
                                  <Button size="sm" variant="ghost" className="h-5 w-5 p-0" onClick={() => copyCode(c.code)}>
                                    {copied === c.code ? <CheckCircle2 className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
                                  </Button>
                                </div>
                              </td>
                              <td className="px-4 py-3 font-mono text-xs">
                                {c.discountType === "percentage" ? `${parseFloat(c.discountValue).toFixed(1)}%` : `$${parseFloat(c.discountValue).toFixed(2)}`}
                              </td>
                              <td className="px-4 py-3 text-xs">
                                {Number(c.usageCount)}/{c.maxUsage ? Number(c.maxUsage) : "∞"}
                              </td>
                              <td className="px-4 py-3 text-xs text-muted-foreground">
                                {c.expiresAt ? formatDate(c.expiresAt) : "Never"}
                              </td>
                              <td className="px-4 py-3">
                                <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                                  onClick={() => { if (confirm("Deactivate?")) deleteCode.mutate(c.id); }}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {codes.length === 0 && !loadCodes && (
                        <div className="text-center py-8 text-sm text-muted-foreground">No promo codes yet.</div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="rules" className="mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="glass-card">
                <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold flex items-center gap-2"><Plus className="h-4 w-4 text-primary" />Add Rule</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div><Label className="text-xs">Name</Label><Input value={ruleForm.name} onChange={e => setR("name", e.target.value)} className="mt-1" /></div>
                  <div><Label className="text-xs">Type</Label>
                    <Select value={ruleForm.type} onValueChange={v => setR("type", v)}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["deposit_bonus", "trading_competition", "referral_bonus", "first_trade", "kyc_bonus"].map(t => (
                          <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label className="text-xs">Description</Label><Input value={ruleForm.description} onChange={e => setR("description", e.target.value)} className="mt-1" /></div>
                  <Button className="w-full" size="sm" onClick={() => createRule.mutate()} disabled={!ruleForm.name || createRule.isPending}>
                    {createRule.isPending ? "Creating..." : "Add Rule"}
                  </Button>
                </CardContent>
              </Card>

              <div className="lg:col-span-2">
                <div className="grid grid-cols-1 gap-3">
                  {loadRules ? Array.from({ length: 4 }).map((_, i) => <Card key={i} className="glass-card"><CardContent className="p-4"><Skeleton className="h-16 w-full" /></CardContent></Card>) :
                    rules.map((r: any) => (
                      <Card key={r.id} className="glass-card hover:border-primary/20 transition-colors">
                        <CardContent className="p-4 flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-0.5">
                              <h3 className="font-semibold text-sm">{r.name}</h3>
                              <Badge variant="outline" className="text-[9px] capitalize">{r.type.replace(/_/g, " ")}</Badge>
                              <Badge variant={r.isActive ? "default" : "secondary"} className="text-[9px]">{r.isActive ? "Active" : "Draft"}</Badge>
                            </div>
                            {r.description && <p className="text-xs text-muted-foreground">{r.description}</p>}
                            <div className="flex gap-3 mt-1 text-[10px] text-muted-foreground">
                              <span>Usage: {Number(r.usageCount)}{r.maxUsageTotal ? `/${r.maxUsageTotal}` : ""}</span>
                              {r.endDate && <span>Ends: {formatDate(r.endDate)}</span>}
                            </div>
                          </div>
                          <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive hover:text-destructive">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  {rules.length === 0 && !loadRules && (
                    <div className="text-center py-12 text-sm text-muted-foreground">No promotion rules yet.</div>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
