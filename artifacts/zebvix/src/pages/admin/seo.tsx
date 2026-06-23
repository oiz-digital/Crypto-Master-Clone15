import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Globe, Save, RefreshCw, Search, ExternalLink, Plus, Edit } from "lucide-react";
import { useState } from "react";

const DEFAULT_PAGES = [
  { key: "home", path: "/" }, { key: "markets", path: "/markets" },
  { key: "trade", path: "/trade" }, { key: "earn", path: "/earn" },
  { key: "futures", path: "/futures" }, { key: "p2p", path: "/p2p" },
  { key: "vip", path: "/vip" }, { key: "launchpad", path: "/launchpad" },
  { key: "register", path: "/auth/register" }, { key: "login", path: "/auth/login" },
];

export default function SeoPage() {
  const qc = useQueryClient();
  const { data: allSeo = [], isLoading, refetch } = useQuery({
    queryKey: ["/api/v1/admin/marketing/seo"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/marketing/seo"); if (!r.ok) throw new Error("F"); return r.json(); },
  });

  const [selected, setSelected] = useState("home");
  const [form, setForm] = useState<any>({});
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const currentSeo = allSeo.find((s: any) => s.pageKey === selected);

  const selectPage = (key: string, path: string) => {
    setSelected(key);
    const existing = allSeo.find((s: any) => s.pageKey === key);
    setForm(existing ? { ...existing } : { pageKey: key, pagePath: path, twitterCard: "summary_large_image" });
  };

  const save = useMutation({
    mutationFn: async () => {
      const r = await fetch(`/api/v1/admin/marketing/seo/${selected}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/v1/admin/marketing/seo"] }),
  });

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">SEO Management</h1>
            <p className="text-sm text-muted-foreground">Meta titles, descriptions, Open Graph, Schema.org</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /></Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Page list */}
          <Card className="glass-card lg:col-span-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pages</CardTitle>
            </CardHeader>
            <CardContent className="p-2 space-y-0.5">
              {DEFAULT_PAGES.map(({ key, path }) => {
                const hasSeo = allSeo.some((s: any) => s.pageKey === key);
                return (
                  <button key={key} onClick={() => selectPage(key, path)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${selected === key ? "bg-primary/10 text-primary border border-primary/20" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                    <span className="capitalize">{key}</span>
                    <div className="flex items-center gap-1">
                      {hasSeo && <div className="h-1.5 w-1.5 rounded-full bg-green-400" />}
                      <span className="text-[10px] opacity-50">{path}</span>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* SEO form */}
          <Card className="glass-card lg:col-span-3">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" />
                SEO Settings — <span className="capitalize text-primary">{selected}</span>
              </CardTitle>
              <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending} className="gap-1.5">
                <Save className="h-3.5 w-3.5" />{save.isPending ? "Saving..." : "Save"}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <div><Label className="text-xs">Meta Title</Label>
                  <Input value={form.title || ""} onChange={e => set("title", e.target.value)} className="mt-1" placeholder="Page title (50-60 chars)" />
                  <p className="text-[10px] text-muted-foreground mt-0.5">{(form.title || "").length}/60 chars</p>
                </div>
                <div><Label className="text-xs">Meta Description</Label>
                  <Textarea value={form.description || ""} onChange={e => set("description", e.target.value)} className="mt-1 h-20" placeholder="Page description (150-160 chars)" />
                  <p className="text-[10px] text-muted-foreground mt-0.5">{(form.description || "").length}/160 chars</p>
                </div>
                <div><Label className="text-xs">Keywords</Label>
                  <Input value={form.keywords || ""} onChange={e => set("keywords", e.target.value)} className="mt-1" placeholder="keyword1, keyword2, keyword3" />
                </div>
              </div>

              <div className="border-t border-border/50 pt-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Open Graph</p>
                <div className="grid grid-cols-1 gap-3">
                  <div><Label className="text-xs">OG Title</Label><Input value={form.ogTitle || ""} onChange={e => set("ogTitle", e.target.value)} className="mt-1" /></div>
                  <div><Label className="text-xs">OG Description</Label><Input value={form.ogDescription || ""} onChange={e => set("ogDescription", e.target.value)} className="mt-1" /></div>
                  <div><Label className="text-xs">OG Image URL</Label><Input value={form.ogImage || ""} onChange={e => set("ogImage", e.target.value)} className="mt-1" placeholder="https://..." /></div>
                </div>
              </div>

              <div className="border-t border-border/50 pt-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Twitter Cards</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Twitter Title</Label><Input value={form.twitterTitle || ""} onChange={e => set("twitterTitle", e.target.value)} className="mt-1" /></div>
                  <div><Label className="text-xs">Twitter Description</Label><Input value={form.twitterDescription || ""} onChange={e => set("twitterDescription", e.target.value)} className="mt-1" /></div>
                </div>
              </div>

              <div className="border-t border-border/50 pt-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Advanced</p>
                <div className="grid grid-cols-1 gap-3">
                  <div><Label className="text-xs">Canonical URL</Label><Input value={form.canonicalUrl || ""} onChange={e => set("canonicalUrl", e.target.value)} className="mt-1" placeholder="https://..." /></div>
                </div>
                <div className="flex items-center gap-6 mt-3">
                  <div className="flex items-center gap-2">
                    <Switch checked={form.noIndex || false} onCheckedChange={v => set("noIndex", v)} />
                    <Label className="text-xs">No Index</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={form.noFollow || false} onCheckedChange={v => set("noFollow", v)} />
                    <Label className="text-xs">No Follow</Label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
