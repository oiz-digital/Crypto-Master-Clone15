import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Database, RefreshCw, Plus, HardDrive, CheckCircle2, Clock, AlertTriangle, RotateCcw } from "lucide-react";
import { useState } from "react";

const API = "/api/v1/admin/infrastructure";

function sizeStr(bytes: number | null) {
  if (!bytes) return "—";
  const gb = bytes / 1e9;
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  return `${(bytes / 1e6).toFixed(0)} MB`;
}

export default function BackupPage() {
  const qc = useQueryClient();
  const { data: backupData, isLoading: loadBackups, refetch } = useQuery({
    queryKey: [API + "/backups"],
    queryFn: async () => { const r = await fetch(API + "/backups"); if (!r.ok) throw new Error("F"); return r.json(); },
  });
  const { data: restoreData, isLoading: loadRestores } = useQuery({
    queryKey: [API + "/restores"],
    queryFn: async () => { const r = await fetch(API + "/restores"); if (!r.ok) throw new Error("F"); return r.json(); },
  });

  const [backupForm, setBackupForm] = useState({ type: "full", label: "", notes: "" });
  const [restoreForm, setRestoreForm] = useState({ backupId: "", environment: "staging", notes: "" });

  const triggerBackup = useMutation({
    mutationFn: async () => {
      const r = await fetch(API + "/backups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(backupForm) });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: [API + "/backups"] }); setTimeout(() => refetch(), 4000); },
  });

  const triggerRestore = useMutation({
    mutationFn: async () => {
      if (!restoreForm.backupId) throw new Error("backupId required");
      const r = await fetch(API + "/restores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(restoreForm) });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [API + "/restores"] }),
  });

  const backups = backupData?.backups ?? [];
  const restores = restoreData ?? [];

  const completed = backups.filter((b: any) => b.status === "completed").length;
  const totalSize = backups.reduce((sum: number, b: any) => sum + (b.sizeBytes ?? 0), 0);

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Backup & Restore</h1>
            <p className="text-sm text-muted-foreground">Database snapshots, disaster recovery, point-in-time restore</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /></Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Total Backups", value: backupData?.total ?? 0, icon: Database, color: "text-primary" },
            { label: "Completed", value: completed, icon: CheckCircle2, color: "text-green-400" },
            { label: "Total Size", value: sizeStr(totalSize), icon: HardDrive, color: "text-cyan-400" },
            { label: "Restores", value: restores.length, icon: RotateCcw, color: "text-orange-400" },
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

        <Tabs defaultValue="backups">
          <TabsList className="bg-muted/30">
            <TabsTrigger value="backups" className="text-xs gap-1.5"><Database className="h-3.5 w-3.5" />Backups</TabsTrigger>
            <TabsTrigger value="restore" className="text-xs gap-1.5"><RotateCcw className="h-3.5 w-3.5" />Restore</TabsTrigger>
          </TabsList>

          <TabsContent value="backups" className="mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Trigger backup */}
              <Card className="glass-card">
                <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold flex items-center gap-2"><Plus className="h-4 w-4 text-primary" />Trigger Backup</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div><Label className="text-xs">Type</Label>
                    <Select value={backupForm.type} onValueChange={v => setBackupForm(f => ({ ...f, type: v }))}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="full">Full</SelectItem>
                        <SelectItem value="incremental">Incremental</SelectItem>
                        <SelectItem value="schema">Schema Only</SelectItem>
                        <SelectItem value="data">Data Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label className="text-xs">Label (optional)</Label><Input value={backupForm.label} onChange={e => setBackupForm(f => ({ ...f, label: e.target.value }))} className="mt-1" placeholder="pre-deploy-v2.1" /></div>
                  <div><Label className="text-xs">Notes</Label><Input value={backupForm.notes} onChange={e => setBackupForm(f => ({ ...f, notes: e.target.value }))} className="mt-1" /></div>
                  <Button className="w-full" size="sm" onClick={() => triggerBackup.mutate()} disabled={triggerBackup.isPending}>
                    {triggerBackup.isPending ? "Triggering..." : "Trigger Backup"}
                  </Button>
                </CardContent>
              </Card>

              {/* Backup list */}
              <div className="lg:col-span-2">
                <div className="space-y-2">
                  {loadBackups ? Array.from({ length: 5 }).map((_, i) => (
                    <Card key={i} className="glass-card"><CardContent className="p-4"><Skeleton className="h-12 w-full" /></CardContent></Card>
                  )) : backups.map((b: any) => (
                    <Card key={b.id} className="glass-card hover:border-primary/20 transition-colors">
                      <CardContent className="p-4 flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <Badge variant="outline" className="text-[9px] capitalize">{b.type}</Badge>
                            <Badge className={`text-[9px] border-0 ${b.status === "completed" ? "bg-green-500/10 text-green-400" : b.status === "running" ? "bg-blue-500/10 text-blue-400" : "bg-red-500/10 text-red-400"}`}>
                              {b.status}
                            </Badge>
                            <Badge variant="outline" className="text-[9px] capitalize">{b.schedule}</Badge>
                          </div>
                          <p className="font-semibold text-sm truncate">{b.label || `Backup ${b.id?.slice(0, 8)}`}</p>
                          <div className="flex items-center gap-3 text-[10px] text-muted-foreground mt-0.5">
                            <span>{sizeStr(b.sizeBytes)}</span>
                            {b.durationSec && <span>{b.durationSec}s</span>}
                            <span>{new Date(b.createdAt).toLocaleString()}</span>
                          </div>
                          {b.location && <p className="text-[9px] text-muted-foreground font-mono truncate mt-0.5">{b.location}</p>}
                        </div>
                        <Button size="sm" variant="outline" className="ml-3 h-7 px-2 text-[10px]"
                          onClick={() => setRestoreForm(f => ({ ...f, backupId: b.id }))}>
                          Restore
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                  {backups.length === 0 && !loadBackups && (
                    <div className="text-center py-8 text-sm text-muted-foreground">No backups yet. Trigger your first backup.</div>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="restore" className="mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="glass-card">
                <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold text-destructive flex items-center gap-2"><AlertTriangle className="h-4 w-4" />Trigger Restore</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="p-3 bg-destructive/10 rounded-lg border border-destructive/20">
                    <p className="text-xs text-destructive font-semibold">⚠ Warning</p>
                    <p className="text-[10px] text-destructive/80 mt-1">Restoring overwrites target data. Always restore to staging first.</p>
                  </div>
                  <div><Label className="text-xs">Backup ID</Label><Input value={restoreForm.backupId} onChange={e => setRestoreForm(f => ({ ...f, backupId: e.target.value }))} className="mt-1 font-mono text-xs" placeholder="backup UUID" /></div>
                  <div><Label className="text-xs">Target Environment</Label>
                    <Select value={restoreForm.environment} onValueChange={v => setRestoreForm(f => ({ ...f, environment: v }))}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="staging">Staging (recommended)</SelectItem>
                        <SelectItem value="qa">QA</SelectItem>
                        <SelectItem value="disaster_recovery">Disaster Recovery</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label className="text-xs">Notes</Label><Input value={restoreForm.notes} onChange={e => setRestoreForm(f => ({ ...f, notes: e.target.value }))} className="mt-1" /></div>
                  <Button className="w-full bg-destructive hover:bg-destructive/90" size="sm"
                    onClick={() => { if (confirm(`Restore to ${restoreForm.environment}? This cannot be undone.`)) triggerRestore.mutate(); }}
                    disabled={!restoreForm.backupId || triggerRestore.isPending}>
                    {triggerRestore.isPending ? "Triggering..." : "Trigger Restore"}
                  </Button>
                </CardContent>
              </Card>

              <div className="lg:col-span-2">
                <div className="space-y-2">
                  {loadRestores ? Array.from({ length: 3 }).map((_, i) => <Card key={i} className="glass-card"><CardContent className="p-4"><Skeleton className="h-10 w-full" /></CardContent></Card>)
                    : restores.map((r: any) => (
                      <Card key={r.id} className="glass-card">
                        <CardContent className="p-4 flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-0.5">
                              <Badge variant="outline" className="text-[9px] capitalize">{r.environment}</Badge>
                              <Badge className={`text-[9px] border-0 ${r.status === "completed" ? "bg-green-500/10 text-green-400" : "bg-yellow-500/10 text-yellow-400"}`}>{r.status}</Badge>
                            </div>
                            <p className="text-xs font-mono text-muted-foreground">from backup: {r.backupId?.slice(0, 8)}...</p>
                            {r.notes && <p className="text-xs text-muted-foreground">{r.notes}</p>}
                          </div>
                          <span className="text-[10px] text-muted-foreground">{new Date(r.startedAt).toLocaleString()}</span>
                        </CardContent>
                      </Card>
                    ))}
                  {restores.length === 0 && !loadRestores && (
                    <div className="text-center py-8 text-sm text-muted-foreground">No restore operations recorded.</div>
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
