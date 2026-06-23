import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Rocket, RefreshCw, Plus, CheckCircle2, XCircle, Clock, RotateCcw } from "lucide-react";
import { useState } from "react";

const API = "/api/v1/admin/infrastructure";
const ENVS = ["production", "staging", "qa", "uat", "development", "sandbox", "disaster_recovery"];

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    success: "bg-green-500/10 text-green-400",
    in_progress: "bg-blue-500/10 text-blue-400",
    failed: "bg-red-500/10 text-red-400",
    rolled_back: "bg-orange-500/10 text-orange-400",
    pending: "bg-yellow-500/10 text-yellow-400",
    cancelled: "bg-muted text-muted-foreground",
  };
  return <Badge className={`text-[9px] border-0 ${map[status] || "bg-muted text-muted-foreground"}`}>{status.replace("_", " ")}</Badge>;
}

function CreateDeploymentDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ version: "", gitCommit: "", gitBranch: "main", gitTag: "", environment: "staging", changelog: "" });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const create = useMutation({
    mutationFn: async () => {
      const r = await fetch(API + "/deployments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => { setOpen(false); onCreated(); },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5"><Plus className="h-3.5 w-3.5" /> Record Deployment</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Record Deployment</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2">
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Version</Label><Input value={form.version} onChange={e => set("version", e.target.value)} className="mt-1" placeholder="1.2.3" /></div>
            <div><Label className="text-xs">Environment</Label>
              <Select value={form.environment} onValueChange={v => set("environment", v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{ENVS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Git Branch</Label><Input value={form.gitBranch} onChange={e => set("gitBranch", e.target.value)} className="mt-1" /></div>
            <div><Label className="text-xs">Git Commit</Label><Input value={form.gitCommit} onChange={e => set("gitCommit", e.target.value)} className="mt-1" placeholder="abc1234" /></div>
          </div>
          <div><Label className="text-xs">Changelog</Label><Textarea value={form.changelog} onChange={e => set("changelog", e.target.value)} className="mt-1 h-20" placeholder="What changed..." /></div>
          <Button className="w-full" onClick={() => create.mutate()} disabled={!form.version || create.isPending}>{create.isPending ? "Recording..." : "Record Deployment"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function DeploymentPage() {
  const qc = useQueryClient();
  const { data, isLoading, refetch } = useQuery({
    queryKey: [API + "/deployments"],
    queryFn: async () => { const r = await fetch(API + "/deployments"); if (!r.ok) throw new Error("F"); return r.json(); },
  });

  const updateDeploy = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const r = await fetch(`${API}/deployments/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      if (!r.ok) throw new Error("F");
      return r.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [API + "/deployments"] }),
  });

  const deployments = data?.deployments ?? [];
  const total = data?.total ?? 0;

  const stats = {
    total,
    successful: deployments.filter((d: any) => d.status === "success").length,
    failed: deployments.filter((d: any) => d.status === "failed").length,
    rolledBack: deployments.filter((d: any) => d.status === "rolled_back").length,
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Deployments</h1>
            <p className="text-sm text-muted-foreground">CI/CD deployment history & rollback controls</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /></Button>
            <CreateDeploymentDialog onCreated={() => qc.invalidateQueries({ queryKey: [API + "/deployments"] })} />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Total", value: stats.total, icon: Rocket, color: "text-primary" },
            { label: "Successful", value: stats.successful, icon: CheckCircle2, color: "text-green-400" },
            { label: "Failed", value: stats.failed, icon: XCircle, color: "text-red-400" },
            { label: "Rolled Back", value: stats.rolledBack, icon: RotateCcw, color: "text-orange-400" },
          ].map(s => (
            <Card key={s.label} className="glass-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{s.label}</p>
                  <s.icon className={`h-3.5 w-3.5 ${s.color}`} />
                </div>
                <div className={`text-xl font-black ${s.color}`}>{s.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="glass-card">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border/50">
                  {["Version", "Environment", "Branch", "Commit", "Status", "Duration", "Deployed By", "Started", "Actions"].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {isLoading ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-border/30">
                      {Array.from({ length: 9 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>)}
                    </tr>
                  )) : deployments.map((d: any) => (
                    <tr key={d.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-primary">v{d.version}</td>
                      <td className="px-4 py-3"><Badge variant="outline" className="text-[9px] capitalize">{d.environment}</Badge></td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{d.gitBranch ?? "—"}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{d.gitCommit?.slice(0, 7) ?? "—"}</td>
                      <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                      <td className="px-4 py-3 text-xs">{d.durationSec ? `${d.durationSec}s` : "—"}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{d.deployedByName ?? "—"}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{new Date(d.startedAt).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        {d.status === "in_progress" && (
                          <div className="flex gap-1">
                            <Button size="sm" variant="outline" className="h-6 px-2 text-[10px] text-green-400"
                              onClick={() => updateDeploy.mutate({ id: d.id, status: "success" })}>✓ Done</Button>
                            <Button size="sm" variant="outline" className="h-6 px-2 text-[10px] text-red-400"
                              onClick={() => updateDeploy.mutate({ id: d.id, status: "failed" })}>✗ Fail</Button>
                          </div>
                        )}
                        {d.status === "success" && (
                          <Button size="sm" variant="ghost" className="h-6 px-2 text-[10px] text-orange-400"
                            onClick={() => updateDeploy.mutate({ id: d.id, status: "rolled_back" })}>
                            <RotateCcw className="h-3 w-3 mr-1" />Rollback
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {deployments.length === 0 && !isLoading && (
                <div className="text-center py-12 text-sm text-muted-foreground">No deployments recorded yet.</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
