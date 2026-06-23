import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Server, Plus, RefreshCw, Zap, Edit, Trash2, Activity, Clock } from "lucide-react";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    online: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    offline: "bg-red-500/15 text-red-400 border-red-500/30",
    degraded: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
    unknown: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
  };
  return <Badge variant="outline" className={`text-[10px] ${map[status] ?? "bg-muted"}`}>{status}</Badge>;
}

export default function AdminBlockchainNodesPage() {
  const { toast } = useToast();
  const [nodes, setNodes] = useState<any[]>([]);
  const [networks, setNetworks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pinging, setPinging] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<any>(null);
  const [form, setForm] = useState<any>({ name: "", rpcUrl: "", wsUrl: "", networkId: "", isPrimary: false, isActive: true, priority: 0 });

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [nr, nn] = await Promise.all([
        apiClient.get("/api/v1/admin/node"),
        apiClient.get("/api/v1/admin/blockchain/networks"),
      ]);
      setNodes(nr.data.nodes ?? []);
      setNetworks(nn.data.networks ?? []);
    } catch { toast({ variant: "destructive", title: "Failed to load nodes" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const openCreate = () => { setEditTarget(null); setForm({ name: "", rpcUrl: "", wsUrl: "", networkId: networks[0]?.id ?? "", isPrimary: false, isActive: true, priority: 0 }); setShowModal(true); };
  const openEdit = (n: any) => { setEditTarget(n); setForm({ ...n }); setShowModal(true); };

  const save = async () => {
    try {
      if (editTarget) {
        await apiClient.put(`/api/v1/admin/node/${editTarget.id}`, form);
        toast({ title: "Node updated" });
      } else {
        await apiClient.post("/api/v1/admin/node", form);
        toast({ title: "Node created" });
      }
      setShowModal(false); fetchAll();
    } catch { toast({ variant: "destructive", title: "Failed to save node" }); }
  };

  const ping = async (n: any) => {
    setPinging(n.id);
    try {
      const res = await apiClient.post(`/api/v1/admin/node/${n.id}/ping`);
      toast({ title: `${n.name}: ${res.data.status}`, description: `Block: ${res.data.blockHeight ?? "—"} · ${res.data.latencyMs}ms` });
      fetchAll();
    } catch { toast({ variant: "destructive", title: "Ping failed" }); }
    finally { setPinging(null); }
  };

  const del = async (n: any) => {
    if (!confirm(`Delete ${n.name}?`)) return;
    try { await apiClient.delete(`/api/v1/admin/node/${n.id}`); toast({ title: "Node deleted" }); fetchAll(); }
    catch { toast({ variant: "destructive", title: "Failed to delete" }); }
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Blockchain Nodes</h1>
            <p className="text-sm text-muted-foreground">RPC node health monitoring and management</p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={fetchAll} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Button size="sm" onClick={openCreate}><Plus className="h-3.5 w-3.5 mr-1.5" />Add Node</Button>
          </div>
        </div>

        <div className="grid gap-3">
          {loading ? Array(3).fill(0).map((_, i) => <Card key={i} className="glass-card h-20 animate-pulse bg-muted/20" />) :
            nodes.map(n => (
              <Card key={n.id} className={`glass-card ${!n.isActive ? "opacity-60" : ""}`}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                      n.status === "online" ? "bg-emerald-500/15" : n.status === "offline" ? "bg-red-500/15" : "bg-zinc-500/15"
                    }`}>
                      <Server className={`h-4 w-4 ${
                        n.status === "online" ? "text-emerald-400" : n.status === "offline" ? "text-red-400" : "text-zinc-400"
                      }`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">{n.name}</span>
                        <StatusBadge status={n.status} />
                        {n.isPrimary && <Badge variant="outline" className="text-[9px] bg-primary/10 border-primary/30 text-primary">Primary</Badge>}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {n.networkName} · {n.rpcUrl.slice(0, 50)}…
                      </p>
                      <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                        {n.blockHeight && <span className="flex items-center gap-1"><Activity className="h-2.5 w-2.5" />Block #{n.blockHeight?.toLocaleString()}</span>}
                        {n.latencyMs !== null && <span className="flex items-center gap-1"><Clock className="h-2.5 w-2.5" />{n.latencyMs}ms</span>}
                        <span>✓ {n.successCount} / ✗ {n.failCount}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="outline" className="h-7 text-xs px-2" onClick={() => ping(n)} disabled={pinging === n.id}>
                      {pinging === n.id ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Zap className="h-3 w-3" />} Ping
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => openEdit(n)}>
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-400 hover:text-red-300" onClick={() => del(n)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          }
          {!loading && nodes.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Server className="h-8 w-8 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No nodes configured</p>
              <Button size="sm" className="mt-3" onClick={openCreate}>Add first node</Button>
            </div>
          )}
        </div>
      </div>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editTarget ? "Edit Node" : "Add Node"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 mt-2">
            <div>
              <Label className="text-xs mb-1 block">Network</Label>
              <select className="w-full h-8 text-sm rounded-md border border-input bg-background px-2"
                value={form.networkId ?? ""} onChange={e => setForm((f: any) => ({ ...f, networkId: e.target.value }))}>
                {networks.map(n => <option key={n.id} value={n.id}>{n.displayName}</option>)}
              </select>
            </div>
            {[["Name", "name"], ["RPC URL", "rpcUrl"], ["WebSocket URL", "wsUrl"]].map(([label, key]) => (
              <div key={key}>
                <Label className="text-xs mb-1 block">{label}</Label>
                <Input className="h-8 text-sm" value={form[key] ?? ""} onChange={e => setForm((f: any) => ({ ...f, [key]: e.target.value }))} />
              </div>
            ))}
            <div>
              <Label className="text-xs mb-1 block">Priority (lower = higher priority)</Label>
              <Input className="h-8 text-sm" type="number" value={form.priority ?? 0} onChange={e => setForm((f: any) => ({ ...f, priority: parseInt(e.target.value) }))} />
            </div>
            <div className="flex items-center gap-4">
              {[["Active", "isActive"], ["Primary", "isPrimary"]].map(([label, key]) => (
                <label key={key} className="flex items-center gap-2 text-xs cursor-pointer">
                  <Switch checked={!!form[key]} onCheckedChange={v => setForm((f: any) => ({ ...f, [key]: v }))} />{label}
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button size="sm" variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button size="sm" onClick={save}>{editTarget ? "Save" : "Create"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
