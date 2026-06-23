import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { Image, Upload, Search, Trash2, Copy, Download, File, Video, FileText, Grid3x3, List, Check } from "lucide-react";

const MEDIA_ITEMS = [
  { id: 1, name: "hero-banner.jpg", type: "image", size: "284 KB", dims: "1920x1080", url: "/uploads/hero-banner.jpg", uploaded: "2024-06-20", tag: "landing" },
  { id: 2, name: "logo-white.svg", type: "image", size: "12 KB", dims: "256x64", url: "/uploads/logo-white.svg", uploaded: "2024-06-15", tag: "brand" },
  { id: 3, name: "logo-dark.svg", type: "image", size: "12 KB", dims: "256x64", url: "/uploads/logo-dark.svg", uploaded: "2024-06-15", tag: "brand" },
  { id: 4, name: "btc-icon.png", type: "image", size: "8 KB", dims: "64x64", url: "/uploads/btc-icon.png", uploaded: "2024-06-10", tag: "coins" },
  { id: 5, name: "eth-icon.png", type: "image", size: "8 KB", dims: "64x64", url: "/uploads/eth-icon.png", uploaded: "2024-06-10", tag: "coins" },
  { id: 6, name: "promo-banner-june.jpg", type: "image", size: "421 KB", dims: "1440x600", url: "/uploads/promo-banner-june.jpg", uploaded: "2024-06-01", tag: "promo" },
  { id: 7, name: "kyc-guide.pdf", type: "document", size: "1.2 MB", dims: "—", url: "/uploads/kyc-guide.pdf", uploaded: "2024-05-20", tag: "docs" },
  { id: 8, name: "terms-v3.pdf", type: "document", size: "420 KB", dims: "—", url: "/uploads/terms-v3.pdf", uploaded: "2024-05-15", tag: "docs" },
  { id: 9, name: "intro-video.mp4", type: "video", size: "28 MB", dims: "1920x1080", url: "/uploads/intro-video.mp4", uploaded: "2024-04-01", tag: "marketing" },
];

const typeIcon = (type: string) => {
  if (type === "image") return Image;
  if (type === "video") return Video;
  return FileText;
};

const bgColor: Record<string, string> = {
  image: "bg-blue-500/10 text-blue-400",
  video: "bg-violet-500/10 text-violet-400",
  document: "bg-amber-500/10 text-amber-400",
};

export default function AdminMedia() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selected, setSelected] = useState<number[]>([]);
  const [copied, setCopied] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const filtered = MEDIA_ITEMS.filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) || m.tag.includes(search.toLowerCase());
    const matchFilter = filter === "all" || m.type === filter;
    return matchSearch && matchFilter;
  });

  const toggleSelect = (id: number) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const copyUrl = (id: number, url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const totalSize = MEDIA_ITEMS.reduce((sum, m) => {
    const num = parseFloat(m.size);
    const unit = m.size.includes("MB") ? 1024 : 1;
    return sum + num * unit;
  }, 0);

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Media Library</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Manage images, videos, and documents</p>
          </div>
          <label className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors cursor-pointer">
            <Upload className="h-4 w-4" />
            Upload
            <input type="file" multiple accept="image/*,video/*,.pdf,.doc,.docx" className="hidden" />
          </label>
        </div>

        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
          {[
            { label: "Total Files", value: MEDIA_ITEMS.length },
            { label: "Images", value: MEDIA_ITEMS.filter(m => m.type === "image").length },
            { label: "Documents", value: MEDIA_ITEMS.filter(m => m.type === "document").length },
            { label: "Storage Used", value: `${(totalSize / 1024).toFixed(1)} MB` },
          ].map(s => (
            <Card key={s.label} className="glass-card">
              <CardContent className="p-4">
                <div className="text-xl font-black">{s.value}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{s.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Upload Drop Zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); }}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${
            dragging ? "border-primary bg-primary/5" : "border-border/50 hover:border-primary/40 hover:bg-muted/20"
          }`}
        >
          <Upload className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
          <p className="text-sm font-semibold text-muted-foreground">Drag and drop files here</p>
          <p className="text-xs text-muted-foreground/60 mt-1">PNG, JPG, SVG, PDF, MP4 — max 50MB per file</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search files..."
              className="w-full bg-muted/50 pl-9 pr-4 py-2 text-sm rounded-lg border border-border/50 focus:outline-none focus:border-primary/50"
            />
          </div>
          <div className="flex gap-2 items-center">
            {["all", "image", "video", "document"].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors border ${
                  filter === f ? "border-primary/40 bg-primary/10 text-primary" : "border-border/50 bg-muted/30 text-muted-foreground"
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
            <div className="ml-2 flex gap-1 bg-muted/50 p-1 rounded-lg">
              <button onClick={() => setView("grid")} className={`p-1.5 rounded ${view === "grid" ? "bg-background text-foreground" : "text-muted-foreground"}`}>
                <Grid3x3 className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => setView("list")} className={`p-1.5 rounded ${view === "list" ? "bg-background text-foreground" : "text-muted-foreground"}`}>
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {selected.length > 0 && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-primary/5 border border-primary/20">
            <span className="text-sm font-semibold text-primary">{selected.length} selected</span>
            <button className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 transition-colors">
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
            <button className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
              <Download className="h-3.5 w-3.5" /> Download
            </button>
            <button onClick={() => setSelected([])} className="ml-auto text-xs text-muted-foreground hover:text-foreground transition-colors">Clear</button>
          </div>
        )}

        {view === "grid" ? (
          <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filtered.map(m => {
              const TypeIcon = typeIcon(m.type);
              const isSelected = selected.includes(m.id);
              return (
                <div
                  key={m.id}
                  onClick={() => toggleSelect(m.id)}
                  className={`relative group p-4 rounded-xl border cursor-pointer transition-all ${
                    isSelected ? "border-primary/60 bg-primary/5" : "border-border/50 bg-card/30 hover:border-border hover:bg-muted/20"
                  }`}
                >
                  <div className={`h-12 w-12 rounded-lg flex items-center justify-center mb-3 mx-auto ${bgColor[m.type]}`}>
                    <TypeIcon className="h-6 w-6" />
                  </div>
                  {isSelected && (
                    <div className="absolute top-2 right-2 h-5 w-5 bg-primary rounded-full flex items-center justify-center">
                      <Check className="h-3 w-3 text-primary-foreground" />
                    </div>
                  )}
                  <p className="text-xs font-semibold text-center truncate">{m.name}</p>
                  <p className="text-[10px] text-muted-foreground text-center mt-0.5">{m.size}</p>
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 flex items-end justify-center gap-1 p-2 transition-opacity">
                    <button
                      onClick={e => { e.stopPropagation(); copyUrl(m.id, m.url); }}
                      className="p-1.5 bg-card/90 backdrop-blur rounded border border-border/50 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {copied === m.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    </button>
                    <button
                      onClick={e => e.stopPropagation()}
                      className="p-1.5 bg-card/90 backdrop-blur rounded border border-border/50 text-muted-foreground hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Card className="glass-card">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">File</th>
                    <th className="px-5 py-3 text-left font-semibold">Type</th>
                    <th className="px-5 py-3 text-right font-semibold">Size</th>
                    <th className="px-5 py-3 text-left font-semibold">Dimensions</th>
                    <th className="px-5 py-3 text-left font-semibold">Tag</th>
                    <th className="px-5 py-3 text-right font-semibold">Uploaded</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filtered.map(m => {
                    const TypeIcon = typeIcon(m.type);
                    return (
                      <tr key={m.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className={`h-7 w-7 rounded-md flex items-center justify-center shrink-0 ${bgColor[m.type]}`}>
                              <TypeIcon className="h-3.5 w-3.5" />
                            </div>
                            <span className="text-xs font-medium">{m.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${bgColor[m.type]}`}>{m.type}</span>
                        </td>
                        <td className="px-5 py-3 text-right text-xs font-mono">{m.size}</td>
                        <td className="px-5 py-3 text-xs text-muted-foreground font-mono">{m.dims}</td>
                        <td className="px-5 py-3">
                          <span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded">{m.tag}</span>
                        </td>
                        <td className="px-5 py-3 text-right text-xs text-muted-foreground">{m.uploaded}</td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => copyUrl(m.id, m.url)} className="p-1.5 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-foreground">
                              {copied === m.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                            </button>
                            <button className="p-1.5 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-foreground">
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button className="p-1.5 hover:bg-red-500/10 rounded transition-colors text-muted-foreground hover:text-red-400">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
