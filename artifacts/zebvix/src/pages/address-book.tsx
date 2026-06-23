import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  BookOpen, Plus, Copy, Trash2, Edit, Star, StarOff,
  RefreshCw, Shield, CheckCircle2, AlertCircle
} from "lucide-react";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  whitelist: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  blacklist: "bg-red-500/15 text-red-400 border-red-500/30",
};

const emptyForm = { label: "", address: "", tag: "", networkSlug: "", coinSymbol: "", isFavorite: false, notes: "" };

export default function AddressBookPage() {
  const { toast } = useToast();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [networks, setNetworks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<any>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [ar, nr] = await Promise.all([
        apiClient.get("/api/v1/address"),
        apiClient.get("/api/v1/networks"),
      ]);
      setAddresses(ar.data.addresses ?? []);
      setNetworks(nr.data.networks ?? []);
    } catch { toast({ variant: "destructive", title: "Failed to load address book" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const openCreate = () => { setEditTarget(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (a: any) => {
    setEditTarget(a);
    setForm({ label: a.label, address: a.address, tag: a.tag ?? "", networkSlug: a.networkSlug ?? "", coinSymbol: a.coinSymbol ?? "", isFavorite: a.isFavorite, notes: a.notes ?? "" });
    setShowModal(true);
  };

  const save = async () => {
    try {
      if (editTarget) {
        await apiClient.put(`/api/v1/address/${editTarget.id}`, form);
        toast({ title: "Address updated" });
      } else {
        await apiClient.post("/api/v1/address", form);
        toast({ title: "Address saved" });
      }
      setShowModal(false); fetchAll();
    } catch (e: any) {
      toast({ variant: "destructive", title: e.response?.data?.error ?? "Failed to save" });
    }
  };

  const toggleFavorite = async (a: any) => {
    try {
      await apiClient.post(`/api/v1/address/${a.id}/favorite`);
      fetchAll();
    } catch { toast({ variant: "destructive", title: "Failed to toggle favorite" }); }
  };

  const del = async (a: any) => {
    if (!confirm(`Delete "${a.label}"?`)) return;
    setDeleting(a.id);
    try {
      await apiClient.delete(`/api/v1/address/${a.id}`);
      toast({ title: "Address deleted" });
      fetchAll();
    } catch { toast({ variant: "destructive", title: "Failed to delete" }); }
    finally { setDeleting(null); }
  };

  const copy = (text: string) => { navigator.clipboard.writeText(text); toast({ title: "Copied" }); };

  const favorites = addresses.filter(a => a.isFavorite);
  const rest = addresses.filter(a => !a.isFavorite);

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <BookOpen className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight">Address Book</h1>
              <p className="text-xs text-muted-foreground">{addresses.length} saved address{addresses.length !== 1 ? "es" : ""}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={fetchAll} disabled={loading}><RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /></Button>
            <Button size="sm" onClick={openCreate}><Plus className="h-3.5 w-3.5 mr-1.5" />Add Address</Button>
          </div>
        </div>

        {loading ? (
          Array(3).fill(0).map((_, i) => <Card key={i} className="glass-card h-16 animate-pulse bg-muted/20" />)
        ) : addresses.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-20" />
            <p className="text-sm font-medium">No saved addresses</p>
            <p className="text-xs mt-1">Save frequently used addresses for faster withdrawals</p>
            <Button size="sm" className="mt-4" onClick={openCreate}><Plus className="h-3.5 w-3.5 mr-1.5" />Add Your First Address</Button>
          </div>
        ) : (
          <>
            {favorites.length > 0 && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Favorites</p>
                <div className="space-y-2">
                  {favorites.map(a => <AddressCard key={a.id} address={a} onFavorite={toggleFavorite} onEdit={openEdit} onDelete={del} onCopy={copy} deleting={deleting} />)}
                </div>
              </div>
            )}
            {rest.length > 0 && (
              <div>
                {favorites.length > 0 && <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2 mt-4">All Addresses</p>}
                <div className="space-y-2">
                  {rest.map(a => <AddressCard key={a.id} address={a} onFavorite={toggleFavorite} onEdit={openEdit} onDelete={del} onCopy={copy} deleting={deleting} />)}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editTarget ? "Edit Address" : "Add Address"}</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <Label className="text-xs mb-1 block">Label</Label>
              <Input className="h-8 text-sm" placeholder="e.g. My Ledger ETH" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs mb-1 block">Network (optional)</Label>
              <select className="w-full h-8 text-sm rounded-md border border-input bg-background px-2"
                value={form.networkSlug} onChange={e => setForm(f => ({ ...f, networkSlug: e.target.value }))}>
                <option value="">Any network</option>
                {networks.map(n => <option key={n.id} value={n.slug}>{n.displayName}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-xs mb-1 block">Address</Label>
              <Input className="h-8 text-sm font-mono" placeholder="Blockchain address…" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs mb-1 block">Tag / Memo (optional)</Label>
              <Input className="h-8 text-sm" placeholder="For XRP, TON, etc." value={form.tag} onChange={e => setForm(f => ({ ...f, tag: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs mb-1 block">Coin (optional)</Label>
              <Input className="h-8 text-sm uppercase" placeholder="BTC, ETH, USDT…" value={form.coinSymbol} onChange={e => setForm(f => ({ ...f, coinSymbol: e.target.value.toUpperCase() }))} />
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <Switch checked={form.isFavorite} onCheckedChange={v => setForm(f => ({ ...f, isFavorite: v }))} />Mark as favorite
            </label>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button size="sm" variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button size="sm" onClick={save}>{editTarget ? "Save" : "Add"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

function AddressCard({ address: a, onFavorite, onEdit, onDelete, onCopy, deleting }: any) {
  return (
    <Card className="glass-card">
      <CardContent className="p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <BookOpen className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold">{a.label}</span>
              {a.coinSymbol && <Badge variant="outline" className="text-[9px]">{a.coinSymbol}</Badge>}
              <Badge variant="outline" className={`text-[9px] ${STATUS_COLORS[a.status] ?? "bg-muted"}`}>{a.status}</Badge>
              {a.networkName && <span className="text-[10px] text-muted-foreground">{a.networkName}</span>}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <p className="text-[10px] font-mono text-muted-foreground truncate">{a.address}</p>
              {a.tag && <span className="text-[10px] text-muted-foreground">· Tag: {a.tag}</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => onCopy(a.address)}>
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" className={`h-7 w-7 p-0 ${a.isFavorite ? "text-yellow-400" : ""}`} onClick={() => onFavorite(a)}>
            {a.isFavorite ? <Star className="h-3.5 w-3.5 fill-current" /> : <StarOff className="h-3.5 w-3.5" />}
          </Button>
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => onEdit(a)}>
            <Edit className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-400 hover:text-red-300" onClick={() => onDelete(a)} disabled={deleting === a.id}>
            {deleting === a.id ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
