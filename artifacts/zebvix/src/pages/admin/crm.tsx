import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Users, Search, UserCheck, Shield, AlertTriangle,
  Star, TrendingUp, RefreshCw, Eye, Filter
} from "lucide-react";
import { useState } from "react";

function useCrmCustomers(page: number, search: string) {
  return useQuery({
    queryKey: ["/api/v1/admin/crm", page, search],
    queryFn: async () => {
      const r = await fetch(`/api/v1/admin/crm?page=${page}&limit=50${search ? `&search=${encodeURIComponent(search)}` : ""}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });
}

function LifecycleBadge({ stage }: { stage: string }) {
  const map: Record<string, string> = {
    lead: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    active: "bg-green-500/10 text-green-400 border-green-500/20",
    churned: "bg-red-500/10 text-red-400 border-red-500/20",
    vip: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  };
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${map[stage] || "bg-muted text-muted-foreground"}`}>
      {stage}
    </span>
  );
}

export default function CrmPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const { data, isLoading, refetch } = useCrmCustomers(page, search);

  const customers = data?.customers ?? [];
  const total = data?.total ?? 0;

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">CRM</h1>
            <p className="text-sm text-muted-foreground">Customer relationship management — {total} total customers</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Total Customers", value: total, icon: Users, color: "text-primary" },
            { label: "Blacklisted", value: customers.filter((c: any) => c.isBlacklisted).length, icon: Shield, color: "text-destructive" },
            { label: "Whitelisted", value: customers.filter((c: any) => c.isWhitelisted).length, icon: UserCheck, color: "text-green-400" },
            { label: "High Risk", value: customers.filter((c: any) => c.riskScore > 70).length, icon: AlertTriangle, color: "text-yellow-400" },
          ].map((stat) => (
            <Card key={stat.label} className="glass-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                  <stat.icon className={`h-3.5 w-3.5 ${stat.color}`} />
                </div>
                {isLoading ? <Skeleton className="h-7 w-14" /> : (
                  <div className={`text-xl font-black ${stat.color}`}>{stat.value}</div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Search */}
        <div className="flex gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by email, name..."
              className="pl-9 h-9 text-sm"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") { setSearch(searchInput); setPage(1); } }}
            />
          </div>
          <Button size="sm" variant="outline" onClick={() => { setSearch(searchInput); setPage(1); }}>
            <Filter className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Table */}
        <Card className="glass-card">
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-semibold">Customers</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    {["Customer", "Email", "Country", "KYC", "Lifecycle", "Risk", "Value", "Actions"].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-border/30">
                      {Array.from({ length: 8 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-20" /></td>
                      ))}
                    </tr>
                  )) : customers.map((c: any) => (
                    <tr key={c.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-medium">{c.firstName} {c.lastName}</td>
                      <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{c.email}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{c.country || "—"}</td>
                      <td className="px-4 py-3">
                        <Badge variant={c.kycStatus === "approved" ? "default" : "secondary"} className="text-[10px]">
                          {c.kycStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3"><LifecycleBadge stage={c.lifecycleStage} /></td>
                      <td className="px-4 py-3">
                        <span className={`font-mono text-xs font-bold ${c.riskScore > 70 ? "text-destructive" : c.riskScore > 40 ? "text-yellow-400" : "text-green-400"}`}>
                          {c.riskScore}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{c.valueScore}</td>
                      <td className="px-4 py-3">
                        <Link href={`/admin/crm/${c.userId}`}>
                          <Button size="sm" variant="ghost" className="h-7 px-2 gap-1">
                            <Eye className="h-3 w-3" /> View
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-border/50">
              <p className="text-xs text-muted-foreground">
                Showing {((page - 1) * 50) + 1}–{Math.min(page * 50, total)} of {total}
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Button>
                <Button size="sm" variant="outline" onClick={() => setPage(p => p + 1)} disabled={page * 50 >= total}>Next</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
