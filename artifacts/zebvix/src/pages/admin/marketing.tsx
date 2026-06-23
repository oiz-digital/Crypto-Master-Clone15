import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Image, Megaphone, Plus, Trash2, RefreshCw, Eye, ToggleLeft, ExternalLink } from "lucide-react";
import { useState } from "react";
import { formatDate } from "@/lib/format";

const PLACEMENTS = ["homepage", "trade", "markets", "dashboard", "wallet", "deposit", "withdraw", "popup"];

function CreateBannerDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", type: "banner", placement: "homepage", title: "", subtitle: "", ctaText: "", ctaUrl: "", imageUrl: "" });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const create = useMutation({
    mutationFn: async () => {
      const r = await fetch("/api/v1/admin/marketing/banners", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => { setOpen(false); onCreated(); },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5"><Plus className="h-3.5 w-3.5" /> New Banner</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Create Banner / Popup</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2">
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Name</Label><Input value={form.name} onChange={e => set("name", e.target.value)} className="mt-1" /></div>
            <div><Label className="text-xs">Type</Label>
              <Select value={form.type} onValueChange={v => set("type", v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["banner", "popup", "hero", "sidebar"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div><Label className="text-xs">Placement</Label>
            <Select value={form.placement} onValueChange={v => set("placement", v)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>{PLACEMENTS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label className="text-xs">Title</Label><Input value={form.title} onChange={e => set("title", e.target.value)} className="mt-1" /></div>
          <div><Label className="text-xs">Subtitle</Label><Input value={form.subtitle} onChange={e => set("subtitle", e.target.value)} className="mt-1" /></div>
          <div><Label className="text-xs">Image URL</Label><Input value={form.imageUrl} onChange={e => set("imageUrl", e.target.value)} className="mt-1" placeholder="https://..." /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">CTA Text</Label><Input value={form.ctaText} onChange={e => set("ctaText", e.target.value)} className="mt-1" /></div>
            <div><Label className="text-xs">CTA URL</Label><Input value={form.ctaUrl} onChange={e => set("ctaUrl", e.target.value)} className="mt-1" /></div>
          </div>
          <Button className="w-full" onClick={() => create.mutate()} disabled={!form.name || create.isPending}>
            {create.isPending ? "Creating..." : "Create Banner"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function MarketingPage() {
  const qc = useQueryClient();
  const { data: banners = [], isLoading: loadBanners, refetch: refetchBanners } = useQuery({
    queryKey: ["/api/v1/admin/marketing/banners"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/marketing/banners"); if (!r.ok) throw new Error("F"); return r.json(); },
  });
  const { data: announcements = [], isLoading: loadAnnouncements, refetch: refetchAnnouncements } = useQuery({
    queryKey: ["/api/v1/admin/marketing/announcements"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/marketing/announcements"); if (!r.ok) throw new Error("F"); return r.json(); },
  });

  const toggleBanner = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const r = await fetch(`/api/v1/admin/marketing/banners/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive }),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/v1/admin/marketing/banners"] }),
  });

  const deleteBanner = useMutation({
    mutationFn: async (id: string) => {
      const r = await fetch(`/api/v1/admin/marketing/banners/${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error("Failed");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/v1/admin/marketing/banners"] }),
  });

  const deleteAnnouncement = useMutation({
    mutationFn: async (id: string) => {
      const r = await fetch(`/api/v1/admin/marketing/announcements/${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error("Failed");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/v1/admin/marketing/announcements"] }),
  });

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Marketing Center</h1>
            <p className="text-sm text-muted-foreground">Banners, popups, and announcements</p>
          </div>
        </div>

        <Tabs defaultValue="banners">
          <TabsList className="bg-muted/30">
            <TabsTrigger value="banners" className="text-xs gap-1.5"><Image className="h-3.5 w-3.5" />Banners & Popups</TabsTrigger>
            <TabsTrigger value="announcements" className="text-xs gap-1.5"><Megaphone className="h-3.5 w-3.5" />Announcements</TabsTrigger>
          </TabsList>

          <TabsContent value="banners" className="mt-4">
            <div className="flex justify-between items-center mb-3">
              <p className="text-sm text-muted-foreground">{banners.length} banners configured</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => refetchBanners()} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /></Button>
                <CreateBannerDialog onCreated={() => qc.invalidateQueries({ queryKey: ["/api/v1/admin/marketing/banners"] })} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {loadBanners ? Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="glass-card"><CardContent className="p-4"><Skeleton className="h-32 w-full" /></CardContent></Card>
              )) : banners.map((b: any) => (
                <Card key={b.id} className={`glass-card overflow-hidden transition-all ${b.isActive ? "border-primary/20" : ""}`}>
                  {b.imageUrl && (
                    <div className="h-24 bg-muted/20 overflow-hidden">
                      <img src={b.imageUrl} alt={b.name} className="w-full h-full object-cover opacity-60" onError={(e: any) => e.target.style.display = "none"} />
                    </div>
                  )}
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between mb-1">
                      <div>
                        <p className="font-semibold text-sm">{b.name}</p>
                        <div className="flex gap-1 mt-0.5">
                          <Badge variant="secondary" className="text-[9px]">{b.type}</Badge>
                          <Badge variant="outline" className="text-[9px]">{b.placement}</Badge>
                        </div>
                      </div>
                      <Switch checked={b.isActive} onCheckedChange={checked => toggleBanner.mutate({ id: b.id, isActive: checked })} />
                    </div>
                    {b.title && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{b.title}</p>}
                    <div className="flex items-center justify-between mt-2 text-[10px] text-muted-foreground">
                      <span>{Number(b.viewCount).toLocaleString()} views · {Number(b.clickCount).toLocaleString()} clicks</span>
                      <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                        onClick={() => { if (confirm("Delete banner?")) deleteBanner.mutate(b.id); }}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {banners.length === 0 && !loadBanners && (
                <div className="col-span-3 text-center py-12 text-sm text-muted-foreground">No banners yet.</div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="announcements" className="mt-4">
            <div className="flex justify-between items-center mb-3">
              <p className="text-sm text-muted-foreground">{announcements.length} announcements</p>
              <Button variant="outline" size="sm" onClick={() => refetchAnnouncements()} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /></Button>
            </div>
            <div className="space-y-2">
              {loadAnnouncements ? Array.from({ length: 5 }).map((_, i) => (
                <Card key={i} className="glass-card"><CardContent className="p-4"><Skeleton className="h-12 w-full" /></CardContent></Card>
              )) : announcements.map((a: any) => (
                <Card key={a.id} className="glass-card hover:border-primary/20 transition-colors">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <Badge variant={a.isActive ? "default" : "secondary"} className="text-[9px]">{a.isActive ? "Active" : "Draft"}</Badge>
                        <Badge variant="outline" className="text-[9px]">{a.type}</Badge>
                        <Badge variant="outline" className="text-[9px]">{a.category}</Badge>
                        {a.priority > 0 && <Badge className="text-[9px] bg-yellow-500/10 text-yellow-400 border-0">P{a.priority}</Badge>}
                      </div>
                      <p className="font-semibold text-sm truncate">{a.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{a.content}</p>
                    </div>
                    <div className="flex items-center gap-2 ml-4 shrink-0">
                      <span className="text-[10px] text-muted-foreground">{Number(a.viewCount).toLocaleString()} views</span>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                        onClick={() => { if (confirm("Delete?")) deleteAnnouncement.mutate(a.id); }}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {announcements.length === 0 && !loadAnnouncements && (
                <div className="text-center py-12 text-sm text-muted-foreground">No announcements yet.</div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
