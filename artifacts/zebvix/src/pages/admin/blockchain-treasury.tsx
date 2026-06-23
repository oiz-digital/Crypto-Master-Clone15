import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Shield, Plus, RefreshCw, Edit, Copy, AlertCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const WALLET_TYPE_COLORS: Record<string, string> = {
  hot: "bg-orange-500/15 text-orange-400",
  cold: "bg-blue-500/15 text-blue-400",
  warm: "bg-yellow-500/15 text-yellow-400",
  reserve: "bg-purple-500/15 text-purple-400",
  emergency: "bg-red-500/15 text-red-400",
};

export default function AdminBlockchainTreasuryPage() {
  const { toast } = useToast();
  const [wallets, setWallets] = useState<any[]>([]);
  const [networks, setNetworks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<any>(null);
  const [form, setForm] = useState<any>({ label: "", address: "", walletType: "hot", networkId: "", isPrimary: false, isActive: true, minBalance: "0", maxBalance: "", targetBalance: "" });

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [wr, nn] = await Promise.all([
        apiClient.get("/api/v1/admin/blockchain/treasury"),
        apiClient.get("/api/v1/admin/blockchain/networks"),
      ]);
      setWallets(wr.data.wallets ?? []);
      setNetworks(nn.data.networks ?? []);
    } catch { toast({ variant: "destructive", title: "Failed to load treasury" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const openCreate = () => { setEditTarget(null); setForm({ label: "", address: "", walletType: "hot", networkId: networks[0]?.id ?? "", isPrimary: false, isActive: true, minBalance: "0", maxBalance: "", targetBalance: "", autoSweepEnabled: false }); setShowModal(true); };
  const openEdit = (w: any) => { setEditTarget(w); setForm({ ...w }); setShowModal(true); };

  const save = async () => {
    try {
      if (editTarget) {
        await apiClient.put(`/api/v1/admin/blockchain/treasury/${editTarget.id}`, form);
        toast({ title: "Wallet updated" });
      } else {
        await apiClient.post("/api/v1/admin/blockchain/treasury", form);
        toast({ title: "Wallet created" });
      }
      setShowModal(false); fetchAll();
    } catch { toast({ variant: "destructive", title: "Failed to save" }); }
  };

  const copyAddress = (addr: string) => { navigator.clipboard.writeText(addr); toast({ title: "Address copied" }); };

  // Group by type
  const grouped = ["hot", "cold", "warm", "reserve", "emergency"].reduce((acc, type) => {
    acc[type] = wallets.filter(w => w.walletType === type);
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <AdminLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Treasury Management</h1>
            <p className="text-sm text-muted-foreground">Hot, cold, warm, reserve and emergency wallets</p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={fetchAll} disabled={loading}><RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /></Button>
            <Button size="sm" onClick={openCreate}><Plus className="h-3.5 w-3.5 mr-1.5" />Add Wallet</Button>
          </div>
        </div>

        {Object.entries(grouped).map(([type, ws]) => ws.length > 0 && (
          <div key={type}>
            <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">{type} Wallets</h2>
            <div className="grid gap-2">
              {ws.map(w => (
                <Card key={w.id} className={`glass-card ${!w.isActive ? "opacity-60" : ""}`}>
                  <CardContent className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${WALLET_TYPE_COLORS[w.walletType] ?? "bg-muted"}`}>
                        <Shield className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{w.label}</span>
                          {w.isPrimary && <Badge variant="outline" className="text-[9px] border-primary/30 text-primary">Primary</Badge>}
                          {w.coinSymbol && <Badge variant="outline" className="text-[9px]">{w.coinSymbol}</Badge>}
                          <span className="text-[10px] text-muted-foreground">{w.networkName}</span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <p className="text-[10px] font-mono text-muted-foreground truncate">{w.address}</p>
                          <button onClick={() => copyAddress(w.address)} className="text-muted-foreground hover:text-foreground">
                            <Copy className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-sm font-bold font-mono">{parseFloat(w.currentBalance ?? "0").toFixed(6)}</p>
                        {w.minBalance && parseFloat(w.currentBalance) < parseFloat(w.minBalance) && (
                          <p className="text-[10px] text-red-400 flex items-center gap-0.5"><AlertCircle className="h-2.5 w-2.5" />Low balance</p>
                        )}
                      </div>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => openEdit(w)}>
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}

        {!loading && wallets.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Shield className="h-8 w-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No treasury wallets configured</p>
            <Button size="sm" className="mt-3" onClick={openCreate}>Add first wallet</Button>
          </div>
        )}
      </div>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editTarget ? "Edit Wallet" : "Add Wallet"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 mt-2">
            <div>
              <Label className="text-xs mb-1 block">Network</Label>
              <select className="w-full h-8 text-sm rounded-md border border-input bg-background px-2"
                value={form.networkId ?? ""} onChange={e => setForm((f: any) => ({ ...f, networkId: e.target.value }))}>
                {networks.map(n => <option key={n.id} value={n.id}>{n.displayName}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-xs mb-1 block">Wallet Type</Label>
              <select className="w-full h-8 text-sm rounded-md border border-input bg-background px-2"
                value={form.walletType ?? "hot"} onChange={e => setForm((f: any) => ({ ...f, walletType: e.target.value }))}>
                {["hot", "cold", "warm", "reserve", "emergency"].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
            {[["Label", "label"], ["Address", "address"], ["Coin Symbol (optional)", "coinSymbol"]].map(([l, k]) => (
              <div key={k}>
                <Label className="text-xs mb-1 block">{l}</Label>
                <Input className="h-8 text-sm" value={form[k] ?? ""} onChange={e => setForm((f: any) => ({ ...f, [k]: e.target.value }))} />
              </div>
            ))}
            <div className="grid grid-cols-3 gap-2">
              {[["Min Balance", "minBalance"], ["Max Balance", "maxBalance"], ["Target Balance", "targetBalance"]].map(([l, k]) => (
                <div key={k}>
                  <Label className="text-xs mb-1 block">{l}</Label>
                  <Input className="h-8 text-sm" value={form[k] ?? ""} onChange={e => setForm((f: any) => ({ ...f, [k]: e.target.value }))} />
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4">
              {[["Active", "isActive"], ["Primary", "isPrimary"], ["Auto Sweep", "autoSweepEnabled"]].map(([l, k]) => (
                <label key={k} className="flex items-center gap-2 text-xs cursor-pointer">
                  <Switch checked={!!form[k]} onCheckedChange={v => setForm((f: any) => ({ ...f, [k]: v }))} />{l}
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
