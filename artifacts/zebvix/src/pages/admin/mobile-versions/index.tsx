import { AdminLayout } from "@/components/layout/AdminLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Apple, Smartphone, Globe, Plus, Trash2, RefreshCw, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

const defaultForm = {
  platform: "android",
  version: "",
  minVersion: "",
  isLatest: true,
  isForceUpdate: false,
  isMaintenanceMode: false,
  isBeta: false,
  releaseNotes: "",
  storeUrl: "",
  downloadUrl: "",
  buildNumber: "",
};

function PlatformIcon({ platform }: { platform: string }) {
  if (platform === "ios") return <Apple className="h-4 w-4 text-blue-500" />;
  if (platform === "android") return <Smartphone className="h-4 w-4 text-green-500" />;
  return <Globe className="h-4 w-4 text-muted-foreground" />;
}

export default function AdminMobileVersions() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [form, setForm] = useState(defaultForm);
  const [showForm, setShowForm] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin-app-versions"],
    queryFn: () => fetch("/api/v1/mobile/version/list", { credentials: "include" }).then(r => r.json()),
  });

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/mobile/version", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...form, buildNumber: form.buildNumber ? parseInt(form.buildNumber) : undefined }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      return res.json();
    },
    onSuccess: () => { toast({ title: "Version created" }); setForm(defaultForm); setShowForm(false); qc.invalidateQueries({ queryKey: ["admin-app-versions"] }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteVersion = useMutation({
    mutationFn: (id: string) => fetch(`/api/v1/mobile/version/${id}`, { method: "DELETE", credentials: "include" }).then(r => r.json()),
    onSuccess: () => { toast({ title: "Version deleted" }); qc.invalidateQueries({ queryKey: ["admin-app-versions"] }); },
  });

  const setMaintenance = useMutation({
    mutationFn: ({ platform, enabled }: { platform: string; enabled: boolean }) =>
      fetch(`/api/v1/mobile/version/maintenance/${platform}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ enabled, message: enabled ? "Scheduled maintenance in progress" : null }),
      }).then(r => r.json()),
    onSuccess: (_, vars) => { toast({ title: vars.enabled ? "Maintenance enabled" : "Maintenance disabled" }); qc.invalidateQueries({ queryKey: ["admin-app-versions"] }); },
  });

  const versions = data?.versions ?? [];
  const platforms = ["android", "ios", "web"];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">App Version Management</h1>
            <p className="text-sm text-muted-foreground">Control app versions, force updates, and maintenance mode</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()}><RefreshCw className="h-4 w-4 mr-2" /> Refresh</Button>
            <Button size="sm" onClick={() => setShowForm(s => !s)}><Plus className="h-4 w-4 mr-2" /> Add Version</Button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {platforms.map(p => {
            const latest = versions.find((v: any) => v.platform === p && v.isLatest);
            const maintenance = versions.find((v: any) => v.platform === p && v.isMaintenanceMode);
            return (
              <Card key={p} className={maintenance ? "border-orange-500/30" : ""}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <PlatformIcon platform={p} />
                      <span className="font-semibold capitalize">{p}</span>
                    </div>
                    {maintenance && <Badge variant="outline" className="text-xs border-orange-500/50 text-orange-500"><AlertTriangle className="h-3 w-3 mr-1" />Maintenance</Badge>}
                  </div>
                  <div className="text-2xl font-black mb-1">{latest ? `v${latest.version}` : "—"}</div>
                  <div className="text-xs text-muted-foreground mb-3">{latest?.releaseNotes?.slice(0, 60) ?? "No version configured"}</div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className={`flex-1 text-xs h-7 ${maintenance ? "border-green-500/50 text-green-500" : "border-orange-500/50 text-orange-500"}`}
                      onClick={() => setMaintenance.mutate({ platform: p, enabled: !maintenance })}
                    >
                      {maintenance ? "End Maintenance" : "Set Maintenance"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Add New Version</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid md:grid-cols-3 gap-3">
                <select value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value }))} className="rounded-lg border border-border bg-background px-3 py-2 text-sm">
                  <option value="android">Android</option>
                  <option value="ios">iOS</option>
                  <option value="web">Web</option>
                </select>
                <Input placeholder="Version (e.g. 4.3.0)" value={form.version} onChange={e => setForm(f => ({ ...f, version: e.target.value }))} />
                <Input placeholder="Min Version (e.g. 4.0.0)" value={form.minVersion} onChange={e => setForm(f => ({ ...f, minVersion: e.target.value }))} />
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                <Input placeholder="Store URL (App Store / Play Store)" value={form.storeUrl} onChange={e => setForm(f => ({ ...f, storeUrl: e.target.value }))} />
                <Input placeholder="Direct Download URL" value={form.downloadUrl} onChange={e => setForm(f => ({ ...f, downloadUrl: e.target.value }))} />
              </div>
              <Input placeholder="Build Number (optional)" value={form.buildNumber} onChange={e => setForm(f => ({ ...f, buildNumber: e.target.value }))} />
              <textarea value={form.releaseNotes} onChange={e => setForm(f => ({ ...f, releaseNotes: e.target.value }))} placeholder="Release notes" rows={3} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none" />
              <div className="flex flex-wrap gap-4 text-sm">
                {[
                  { key: "isLatest", label: "Mark as Latest" },
                  { key: "isForceUpdate", label: "Force Update" },
                  { key: "isBeta", label: "Beta" },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={(form as any)[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.checked }))} className="rounded border-border" />
                    {label}
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <Button onClick={() => create.mutate()} disabled={create.isPending || !form.version}>{create.isPending ? "Creating…" : "Create Version"}</Button>
                <Button variant="outline" onClick={() => { setShowForm(false); setForm(defaultForm); }}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">All Versions</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    {["Platform", "Version", "Min Ver", "Build", "Flags", "Store URL", "Created", ""].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading && <tr><td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">Loading…</td></tr>}
                  {!isLoading && versions.length === 0 && <tr><td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">No versions yet</td></tr>}
                  {versions.map((v: any) => (
                    <tr key={v.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2"><PlatformIcon platform={v.platform} /><span className="capitalize">{v.platform}</span></div>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold">v{v.version}</td>
                      <td className="px-4 py-3 font-mono text-muted-foreground">{v.minVersion ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{v.buildNumber ?? "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {v.isLatest && <Badge variant="outline" className="text-[10px] border-primary/50 text-primary">Latest</Badge>}
                          {v.isForceUpdate && <Badge variant="destructive" className="text-[10px]">Force</Badge>}
                          {v.isMaintenanceMode && <Badge variant="outline" className="text-[10px] border-orange-500/50 text-orange-500">Maint.</Badge>}
                          {v.isBeta && <Badge variant="secondary" className="text-[10px]">Beta</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3 max-w-[150px] truncate text-xs text-muted-foreground">{v.storeUrl ?? "—"}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{new Date(v.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive" onClick={() => deleteVersion.mutate(v.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
