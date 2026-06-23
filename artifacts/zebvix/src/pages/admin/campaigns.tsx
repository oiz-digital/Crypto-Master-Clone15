import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Megaphone, Plus, Play, Pause, Trash2, RefreshCw,
  Mail, MessageSquare, Bell, BarChart3, Eye
} from "lucide-react";
import { useState } from "react";
import { formatDate } from "@/lib/format";

const CAMPAIGN_TYPES = ["email", "sms", "push", "banner", "popup", "referral", "deposit_bonus", "trading_competition"];
const TYPE_ICONS: Record<string, any> = { email: Mail, sms: MessageSquare, push: Bell };

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    draft: "bg-muted text-muted-foreground",
    scheduled: "bg-blue-500/10 text-blue-400",
    active: "bg-green-500/10 text-green-400",
    paused: "bg-yellow-500/10 text-yellow-400",
    completed: "bg-purple-500/10 text-purple-400",
    cancelled: "bg-red-500/10 text-red-400",
  };
  return <Badge className={`text-[9px] border-0 ${map[status] || "bg-muted text-muted-foreground"}`}>{status}</Badge>;
}

function CreateCampaignDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", type: "email", description: "", subjectLine: "", scheduledAt: "" });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const create = useMutation({
    mutationFn: async () => {
      const r = await fetch("/api/v1/admin/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => { setOpen(false); onCreated(); },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5"><Plus className="h-3.5 w-3.5" /> New Campaign</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Create Campaign</DialogTitle></DialogHeader>
        <div className="space-y-4 mt-2">
          <div><Label className="text-xs">Campaign Name</Label>
            <Input placeholder="Summer Trading Bonus" value={form.name} onChange={e => set("name", e.target.value)} className="mt-1" />
          </div>
          <div><Label className="text-xs">Type</Label>
            <Select value={form.type} onValueChange={v => set("type", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CAMPAIGN_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label className="text-xs">Description</Label>
            <Textarea placeholder="Campaign description..." value={form.description} onChange={e => set("description", e.target.value)} className="mt-1 h-20" />
          </div>
          {(form.type === "email" || form.type === "sms" || form.type === "push") && (
            <div><Label className="text-xs">Subject / Title</Label>
              <Input placeholder="Subject line..." value={form.subjectLine} onChange={e => set("subjectLine", e.target.value)} className="mt-1" />
            </div>
          )}
          <div><Label className="text-xs">Scheduled At (optional)</Label>
            <Input type="datetime-local" value={form.scheduledAt} onChange={e => set("scheduledAt", e.target.value)} className="mt-1" />
          </div>
          <Button className="w-full" onClick={() => create.mutate()} disabled={!form.name || create.isPending}>
            {create.isPending ? "Creating..." : "Create Campaign"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function CampaignsPage() {
  const qc = useQueryClient();
  const { data: campaigns = [], isLoading, refetch } = useQuery({
    queryKey: ["/api/v1/admin/campaigns"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/campaigns"); if (!r.ok) throw new Error("F"); return r.json(); },
  });
  const { data: emailTpls = [] } = useQuery({
    queryKey: ["/api/v1/admin/campaigns/templates/email"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/campaigns/templates/email"); if (!r.ok) throw new Error("F"); return r.json(); },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: "activate" | "pause" }) => {
      const r = await fetch(`/api/v1/admin/campaigns/${id}/${action}`, { method: "POST" });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/v1/admin/campaigns"] }),
  });

  const deleteCampaign = useMutation({
    mutationFn: async (id: string) => {
      const r = await fetch(`/api/v1/admin/campaigns/${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error("Failed");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/v1/admin/campaigns"] }),
  });

  const stats = {
    total: campaigns.length,
    active: campaigns.filter((c: any) => c.status === "active").length,
    scheduled: campaigns.filter((c: any) => c.status === "scheduled").length,
    completed: campaigns.filter((c: any) => c.status === "completed").length,
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Campaign Management</h1>
            <p className="text-sm text-muted-foreground">Email, SMS, Push, Banner & promotional campaigns</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /></Button>
            <CreateCampaignDialog onCreated={() => qc.invalidateQueries({ queryKey: ["/api/v1/admin/campaigns"] })} />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Total", value: stats.total, color: "text-foreground" },
            { label: "Active", value: stats.active, color: "text-green-400" },
            { label: "Scheduled", value: stats.scheduled, color: "text-blue-400" },
            { label: "Completed", value: stats.completed, color: "text-purple-400" },
          ].map(s => (
            <Card key={s.label} className="glass-card">
              <CardContent className="p-4">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{s.label}</p>
                <div className={`text-xl font-black mt-1 ${s.color}`}>{s.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="campaigns">
          <TabsList className="bg-muted/30">
            <TabsTrigger value="campaigns" className="text-xs gap-1.5"><Megaphone className="h-3.5 w-3.5" />Campaigns</TabsTrigger>
            <TabsTrigger value="email-tpls" className="text-xs gap-1.5"><Mail className="h-3.5 w-3.5" />Email Templates</TabsTrigger>
          </TabsList>

          <TabsContent value="campaigns" className="mt-4">
            <Card className="glass-card">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50">
                        {["Name", "Type", "Status", "Sent", "Opened", "Converted", "Scheduled", "Actions"].map(h => (
                          <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? Array.from({ length: 8 }).map((_, i) => (
                        <tr key={i} className="border-b border-border/30">
                          {Array.from({ length: 8 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>)}
                        </tr>
                      )) : campaigns.map((c: any) => {
                        const Icon = TYPE_ICONS[c.type] || Megaphone;
                        return (
                          <tr key={c.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                            <td className="px-4 py-3 font-semibold text-sm">{c.name}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Icon className="h-3.5 w-3.5" /> {c.type}
                              </div>
                            </td>
                            <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                            <td className="px-4 py-3 font-mono text-xs">{Number(c.totalSent).toLocaleString()}</td>
                            <td className="px-4 py-3 font-mono text-xs">{Number(c.totalOpened).toLocaleString()}</td>
                            <td className="px-4 py-3 font-mono text-xs">{Number(c.totalConverted).toLocaleString()}</td>
                            <td className="px-4 py-3 text-xs text-muted-foreground">{c.scheduledAt ? formatDate(c.scheduledAt) : "—"}</td>
                            <td className="px-4 py-3">
                              <div className="flex gap-1">
                                {c.status === "draft" || c.status === "paused" ? (
                                  <Button size="sm" variant="ghost" className="h-7 px-2 gap-1 text-green-400 hover:text-green-400"
                                    onClick={() => updateStatus.mutate({ id: c.id, action: "activate" })}>
                                    <Play className="h-3 w-3" />
                                  </Button>
                                ) : c.status === "active" ? (
                                  <Button size="sm" variant="ghost" className="h-7 px-2 gap-1 text-yellow-400 hover:text-yellow-400"
                                    onClick={() => updateStatus.mutate({ id: c.id, action: "pause" })}>
                                    <Pause className="h-3 w-3" />
                                  </Button>
                                ) : null}
                                <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive hover:text-destructive"
                                  onClick={() => { if (confirm("Delete campaign?")) deleteCampaign.mutate(c.id); }}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {campaigns.length === 0 && !isLoading && (
                    <div className="text-center py-12 text-sm text-muted-foreground">No campaigns yet. Create your first campaign.</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="email-tpls" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {emailTpls.map((t: any) => (
                <Card key={t.id} className="glass-card hover:border-primary/30 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <Badge variant="secondary" className="text-[9px]">{t.category}</Badge>
                      <Badge variant={t.isActive ? "default" : "secondary"} className="text-[9px]">{t.isActive ? "Active" : "Inactive"}</Badge>
                    </div>
                    <h3 className="font-semibold text-sm mb-0.5">{t.name}</h3>
                    <p className="text-xs text-muted-foreground truncate">{t.subject}</p>
                    {t.isSystem && <Badge variant="outline" className="mt-2 text-[9px]">System</Badge>}
                  </CardContent>
                </Card>
              ))}
              {emailTpls.length === 0 && (
                <div className="col-span-3 text-center py-12 text-sm text-muted-foreground">No email templates yet.</div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
