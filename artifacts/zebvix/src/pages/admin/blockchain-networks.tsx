import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Globe, Plus, RefreshCw, Play, Pause, Wrench, Zap,
  Edit, Trash2, CheckCircle2, XCircle, AlertCircle, Server
} from "lucide-react";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    online: "bg-emerald-400", offline: "bg-red-400",
    degraded: "bg-yellow-400", unknown: "bg-zinc-400", maintenance: "bg-blue-400",
  };
  return <span className={`inline-block h-2 w-2 rounded-full ${colors[status] ?? "bg-zinc-400"}`} />;
}

const emptyNetwork = {
  slug: "", name: "", displayName: "", networkType: "evm", chainId: "",
  rpcUrl: "", rpcUrlBackup: "", explorerUrl: "", nativeCurrencySymbol: "ETH",
  nativeCurrencyDecimals: 18, requiredConfirmations: 12, safeConfirmations: 6,
  gasLimit: 21000, gasMultiplier: "1.2", isActive: true, isDepositEnabled: true, isWithdrawalEnabled: true,
};

export default function AdminBlockchainNetworksPage() {
  const { toast } = useToast();
  const [networks, setNetworks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pinging, setPinging] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<any>(null);
  const [form, setForm] = useState<any>(emptyNetwork);
  const [search, setSearch] = useState("");

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get("/api/v1/admin/blockchain/networks");
      setNetworks(res.data.networks ?? []);
    } catch { toast({ variant: "destructive", title: "Failed to load networks" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setEditTarget(null); setForm(emptyNetwork); setShowModal(true); };
  const openEdit = (n: any) => { setEditTarget(n); setForm({ ...n }); setShowModal(true); };

  const save = async () => {
    try {
      if (editTarget) {
        await apiClient.put(`/api/v1/admin/blockchain/networks/${editTarget.id}`, form);
        toast({ title: "Network updated" });
      } else {
        await apiClient.post("/api/v1/admin/blockchain/networks", form);
        toast({ title: "Network created" });
      }
      setShowModal(false);
      fetch();
    } catch { toast({ variant: "destructive", title: "Failed to save network" }); }
  };

  const toggle = async (n: any) => {
    try {
      await apiClient.post(`/api/v1/admin/blockchain/networks/${n.id}/toggle`);
      fetch();
    } catch { toast({ variant: "destructive", title: "Failed to toggle" }); }
  };

  const toggleMaintenance = async (n: any) => {
    try {
      await apiClient.post(`/api/v1/admin/blockchain/networks/${n.id}/maintenance`);
      fetch();
    } catch { toast({ variant: "destructive", title: "Failed to toggle maintenance" }); }
  };

  const ping = async (n: any) => {
    setPinging(n.id);
    try {
      const res = await apiClient.post(`/api/v1/admin/blockchain/networks/${n.id}/ping`);
      toast({ title: `${n.displayName}: ${res.data.status}`, description: `Block: ${res.data.blockHeight ?? "—"} · ${res.data.latencyMs}ms` });
      fetch();
    } catch { toast({ variant: "destructive", title: "Ping failed" }); }
    finally { setPinging(null); }
  };

  const del = async (n: any) => {
    if (!confirm(`Delete ${n.displayName}?`)) return;
    try {
      await apiClient.delete(`/api/v1/admin/blockchain/networks/${n.id}`);
      toast({ title: "Network deleted" });
      fetch();
    } catch { toast({ variant: "destructive", title: "Failed to delete" }); }
  };

  const filtered = networks.filter(n =>
    n.displayName?.toLowerCase().includes(search.toLowerCase()) ||
    n.slug?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Blockchain Networks</h1>
            <p className="text-sm text-muted-foreground">Configure RPC endpoints, confirmations, and network settings</p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={fetch} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 mr-1 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Button size="sm" onClick={openCreate}><Plus className="h-3.5 w-3.5 mr-1.5" />Add Network</Button>
          </div>
        </div>

        <Input placeholder="Search networks…" value={search} onChange={e => setSearch(e.target.value)} className="max-w-xs h-8 text-sm" />

        <div className="grid gap-3">
          {loading ? Array(4).fill(0).map((_, i) => (
            <Card key={i} className="glass-card h-20 animate-pulse bg-muted/20" />
          )) : filtered.map(n => (
            <Card key={n.id} className={`glass-card overflow-hidden ${!n.isActive ? "opacity-60" : ""}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Globe className="h-4.5 w-4.5 text-primary" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">{n.displayName}</span>
                        <Badge variant="outline" className="text-[9px]">{n.networkType}</Badge>
                        {n.chainId && <Badge variant="outline" className="text-[9px] font-mono">Chain #{n.chainId}</Badge>}
                        <StatusDot status={n.nodeStatus} />
                        {n.isMaintenanceMode && <Badge className="text-[9px] bg-blue-500/15 text-blue-400 border-blue-500/30">Maintenance</Badge>}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {n.slug} · {n.rpcUrl ? n.rpcUrl.slice(0, 40) + "…" : "No RPC"} · {n.requiredConfirmations} confirms
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="outline" className="h-7 text-xs px-2"
                      onClick={() => ping(n)} disabled={pinging === n.id}>
                      {pinging === n.id ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Zap className="h-3 w-3" />}
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs px-2" onClick={() => toggleMaintenance(n)}>
                      <Wrench className="h-3 w-3" />
                    </Button>
                    <Switch checked={n.isActive} onCheckedChange={() => toggle(n)} />
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => openEdit(n)}>
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-400 hover:text-red-300" onClick={() => del(n)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-3 text-[10px] text-muted-foreground">
                  <span className={n.isDepositEnabled ? "text-emerald-400" : "text-red-400"}>
                    {n.isDepositEnabled ? "✓" : "✗"} Deposits
                  </span>
                  <span className={n.isWithdrawalEnabled ? "text-emerald-400" : "text-red-400"}>
                    {n.isWithdrawalEnabled ? "✓" : "✗"} Withdrawals
                  </span>
                  {n.lastBlockHeight && <span>Block #{n.lastBlockHeight.toLocaleString()}</span>}
                  {n.lastCheckedAt && <span>Checked {new Date(n.lastCheckedAt).toLocaleTimeString()}</span>}
                </div>
              </CardContent>
            </Card>
          ))}
          {!loading && filtered.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Globe className="h-8 w-8 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No networks found</p>
              <Button size="sm" className="mt-3" onClick={openCreate}>Add your first network</Button>
            </div>
          )}
        </div>
      </div>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editTarget ? "Edit Network" : "Add Network"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 mt-2">
            {[
              ["Slug", "slug", "ethereum"], ["Name", "name", "Ethereum"],
              ["Display Name", "displayName", "Ethereum"], ["Chain ID", "chainId", "1"],
              ["RPC URL", "rpcUrl", "https://…"], ["Backup RPC", "rpcUrlBackup", "https://…"],
              ["Explorer URL", "explorerUrl", "https://etherscan.io"],
              ["Native Currency Symbol", "nativeCurrencySymbol", "ETH"],
            ].map(([label, key, placeholder]) => (
              <div key={key}>
                <Label className="text-xs mb-1 block">{label}</Label>
                <Input className="h-8 text-sm" placeholder={placeholder as string}
                  value={form[key as keyof typeof form] ?? ""}
                  onChange={e => setForm((f: any) => ({ ...f, [key as string]: e.target.value }))} />
              </div>
            ))}
            <div className="grid grid-cols-3 gap-2">
              {[
                ["Confirmations", "requiredConfirmations"], ["Gas Limit", "gasLimit"], ["Gas Multiplier", "gasMultiplier"],
              ].map(([label, key]) => (
                <div key={key}>
                  <Label className="text-xs mb-1 block">{label}</Label>
                  <Input className="h-8 text-sm" type="number"
                    value={form[key as keyof typeof form] ?? ""}
                    onChange={e => setForm((f: any) => ({ ...f, [key as string]: e.target.value }))} />
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4 flex-wrap">
              {[
                ["Active", "isActive"], ["Deposits Enabled", "isDepositEnabled"], ["Withdrawals Enabled", "isWithdrawalEnabled"],
              ].map(([label, key]) => (
                <label key={key} className="flex items-center gap-2 text-xs cursor-pointer">
                  <Switch checked={!!form[key as keyof typeof form]}
                    onCheckedChange={v => setForm((f: any) => ({ ...f, [key as string]: v }))} />
                  {label}
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button size="sm" variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button size="sm" onClick={save}>{editTarget ? "Save Changes" : "Create Network"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
