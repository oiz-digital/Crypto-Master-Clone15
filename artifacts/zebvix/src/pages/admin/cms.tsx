import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { BookOpen, FileText, Globe, Edit, Plus, Trash2, Eye, Save, Search, ToggleLeft, ToggleRight } from "lucide-react";

const CMS_SECTIONS = [
  { id: "homepage", label: "Homepage", icon: Globe },
  { id: "announcements", label: "Announcements", icon: FileText },
  { id: "faq", label: "FAQ", icon: BookOpen },
  { id: "blog", label: "Blog", icon: Edit },
  { id: "legal", label: "Legal Pages", icon: FileText },
];

const ANNOUNCEMENTS = [
  { id: 1, title: "Platform Maintenance — June 25, 2024", status: "published", type: "maintenance", date: "2024-06-20", pinned: true },
  { id: 2, title: "New Trading Pairs: SOL/BTC and AVAX/ETH", status: "published", type: "feature", date: "2024-06-18", pinned: false },
  { id: 3, title: "KYC Level 2 Now Required for Withdrawals > $10K", status: "published", type: "compliance", date: "2024-06-15", pinned: false },
  { id: 4, title: "Zero Maker Fee Promotion — July 2024", status: "draft", type: "promotion", date: "2024-06-22", pinned: false },
];

const FAQ_ITEMS = [
  { id: 1, q: "How do I complete KYC verification?", category: "KYC", published: true },
  { id: 2, q: "What are the withdrawal limits?", category: "Finance", published: true },
  { id: 3, q: "How does the referral program work?", category: "Referral", published: true },
  { id: 4, q: "How do I enable 2FA?", category: "Security", published: true },
  { id: 5, q: "What trading fees does Zebvix charge?", category: "Trading", published: true },
  { id: 6, q: "How long do withdrawals take?", category: "Finance", published: false },
];

const LEGAL_PAGES = [
  { id: "terms", title: "Terms of Service", lastUpdated: "2024-05-15", version: "v3.2" },
  { id: "privacy", title: "Privacy Policy", lastUpdated: "2024-05-15", version: "v2.8" },
  { id: "risk", title: "Risk Disclosure", lastUpdated: "2024-04-01", version: "v1.4" },
  { id: "aml", title: "AML / KYC Policy", lastUpdated: "2024-03-10", version: "v2.1" },
  { id: "cookies", title: "Cookie Policy", lastUpdated: "2024-02-20", version: "v1.2" },
];

const typeColors: Record<string, string> = {
  maintenance: "bg-amber-500/10 text-amber-400",
  feature: "bg-emerald-500/10 text-emerald-400",
  compliance: "bg-blue-500/10 text-blue-400",
  promotion: "bg-violet-500/10 text-violet-400",
};

export default function AdminCms() {
  const [section, setSection] = useState("announcements");
  const [editing, setEditing] = useState<any>(null);
  const [search, setSearch] = useState("");

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Content Management</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Manage announcements, FAQs, blog, and legal pages</p>
          </div>
          <button
            onClick={() => setEditing({ new: true })}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Content
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex gap-2 flex-wrap">
          {CMS_SECTIONS.map(s => (
            <button
              key={s.id}
              onClick={() => setSection(s.id)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors border ${
                section === s.id ? "border-primary/40 bg-primary/10 text-primary" : "border-border/50 bg-muted/30 text-muted-foreground hover:text-foreground"
              }`}
            >
              <s.icon className="h-4 w-4" />
              {s.label}
            </button>
          ))}
        </div>

        {section === "homepage" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Hero Banner</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <div>
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Headline</label>
                  <input defaultValue="The Edge You Need To Dominate Markets" className="w-full bg-muted/50 text-sm px-3 py-2 rounded-lg border border-border/50 focus:outline-none focus:border-primary/50" />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Subheadline</label>
                  <textarea rows={2} defaultValue="Trade crypto with institutional-grade tools" className="w-full bg-muted/50 text-sm px-3 py-2 rounded-lg border border-border/50 focus:outline-none focus:border-primary/50 resize-none" />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">CTA Button Text</label>
                  <input defaultValue="Start Trading" className="w-full bg-muted/50 text-sm px-3 py-2 rounded-lg border border-border/50 focus:outline-none focus:border-primary/50" />
                </div>
                <button className="w-full py-2 text-sm font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center justify-center gap-2">
                  <Save className="h-4 w-4" /> Save Hero Banner
                </button>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Exchange Stats Display</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Stat 1 Label", value: "24H Volume" },
                    { label: "Stat 1 Value", value: "Auto (API)" },
                    { label: "Stat 2 Label", value: "Trading Pairs" },
                    { label: "Stat 2 Value", value: "Auto (API)" },
                    { label: "Stat 3 Label", value: "Users" },
                    { label: "Stat 3 Value", value: "Auto (API)" },
                  ].map(f => (
                    <div key={f.label}>
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">{f.label}</label>
                      <input defaultValue={f.value} className="w-full bg-muted/50 text-xs px-2.5 py-1.5 rounded-md border border-border/50 focus:outline-none focus:border-primary/50" />
                    </div>
                  ))}
                </div>
                <button className="w-full py-2 text-sm font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center justify-center gap-2">
                  <Save className="h-4 w-4" /> Save Stats
                </button>
              </CardContent>
            </Card>
          </div>
        )}

        {section === "announcements" && (
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Announcements</CardTitle>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search..."
                  className="bg-muted/50 pl-8 pr-3 py-1.5 text-xs rounded-md border border-border/50 w-40 focus:outline-none focus:border-primary/50"
                />
              </div>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">Title</th>
                    <th className="px-5 py-3 text-left font-semibold">Type</th>
                    <th className="px-5 py-3 text-left font-semibold">Date</th>
                    <th className="px-5 py-3 text-center font-semibold">Pinned</th>
                    <th className="px-5 py-3 text-center font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {ANNOUNCEMENTS.filter(a => a.title.toLowerCase().includes(search.toLowerCase())).map(ann => (
                    <tr key={ann.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3 text-xs font-semibold max-w-xs">
                        {ann.pinned && <span className="text-[9px] font-bold text-amber-400 mr-1.5">📌</span>}
                        {ann.title}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${typeColors[ann.type]}`}>{ann.type}</span>
                      </td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{ann.date}</td>
                      <td className="px-5 py-3 text-center">
                        <button className={`h-4 w-4 rounded border flex items-center justify-center mx-auto ${ann.pinned ? "border-amber-400 bg-amber-500/10 text-amber-400" : "border-border/50"}`}>
                          {ann.pinned && <span className="text-[8px]">✓</span>}
                        </button>
                      </td>
                      <td className="px-5 py-3 text-center">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${ann.status === "published" ? "bg-emerald-500/10 text-emerald-400" : "bg-muted text-muted-foreground"}`}>
                          {ann.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => setEditing(ann)} className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors"><Edit className="h-3.5 w-3.5" /></button>
                          <button className="p-1.5 hover:bg-blue-500/10 rounded text-muted-foreground hover:text-blue-400 transition-colors"><Eye className="h-3.5 w-3.5" /></button>
                          <button className="p-1.5 hover:bg-red-500/10 rounded text-muted-foreground hover:text-red-400 transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {section === "faq" && (
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">FAQ Items</CardTitle>
              <button className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors">
                <Plus className="h-3.5 w-3.5" /> Add FAQ
              </button>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              {FAQ_ITEMS.map(faq => (
                <div key={faq.id} className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/30 transition-colors group">
                  <div className="flex-1">
                    <div className="text-sm font-semibold">{faq.q}</div>
                    <span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded mt-1 inline-block">{faq.category}</span>
                  </div>
                  <div className="flex items-center gap-3 ml-4">
                    <div className={`text-[10px] font-bold px-2 py-0.5 rounded ${faq.published ? "bg-emerald-500/10 text-emerald-400" : "bg-muted text-muted-foreground"}`}>
                      {faq.published ? "Published" : "Draft"}
                    </div>
                    <button className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors opacity-0 group-hover:opacity-100"><Edit className="h-3.5 w-3.5" /></button>
                    <button className="p-1.5 hover:bg-red-500/10 rounded text-muted-foreground hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {section === "legal" && (
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Legal Pages</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              {LEGAL_PAGES.map(page => (
                <div key={page.id} className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/30 transition-colors">
                  <div>
                    <div className="text-sm font-semibold">{page.title}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      Version {page.version} · Last updated {page.lastUpdated}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setEditing(page)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-muted hover:bg-muted/80 rounded-lg border border-border/50 transition-colors"
                    >
                      <Edit className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-lg hover:bg-blue-500/20 transition-colors">
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {section === "blog" && (
          <div className="flex items-center justify-center py-16 text-center">
            <div>
              <Edit className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm font-semibold text-muted-foreground">Blog Management</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Create and manage blog posts and articles</p>
              <button className="mt-4 flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors mx-auto">
                <Plus className="h-4 w-4" /> Create First Post
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setEditing(null)} />
          <Card className="relative z-10 w-full max-w-2xl glass-card border-border/50">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">
                {editing.new ? "New Content" : `Edit: ${editing.title}`}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Title</label>
                <input defaultValue={editing.title || ""} placeholder="Content title..." className="w-full bg-muted/50 text-sm px-3 py-2 rounded-lg border border-border/50 focus:outline-none focus:border-primary/50" />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Content</label>
                <textarea rows={8} defaultValue="" placeholder="Write content here..." className="w-full bg-muted/50 text-sm px-3 py-2 rounded-lg border border-border/50 focus:outline-none focus:border-primary/50 resize-none font-mono text-xs" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setEditing(null)} className="flex-1 py-2 text-sm font-semibold bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border/50">Cancel</button>
                <button className="flex-1 py-2 text-sm font-semibold bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border/50">Save Draft</button>
                <button onClick={() => setEditing(null)} className="flex-1 py-2 text-sm font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">Publish</button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </AdminLayout>
  );
}
