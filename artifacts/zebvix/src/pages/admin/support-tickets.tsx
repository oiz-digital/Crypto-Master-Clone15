import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Headphones, RefreshCw, Clock, AlertCircle, CheckCircle2,
  MessageSquare, BookOpen, Plus, Filter, Search
} from "lucide-react";
import { useState } from "react";
import { formatDate } from "@/lib/format";

function useTickets(status?: string) {
  return useQuery({
    queryKey: ["/api/v1/admin/support-tickets", status],
    queryFn: async () => {
      const url = `/api/v1/admin/support-tickets${status ? `?status=${status}` : ""}`;
      const r = await fetch(url);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });
}

function useKbArticles() {
  return useQuery({
    queryKey: ["/api/v1/admin/support-tickets/kb/articles"],
    queryFn: async () => {
      const r = await fetch("/api/v1/admin/support-tickets/kb/articles");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });
}

function PriorityBadge({ priority }: { priority: string }) {
  const map: Record<string, string> = {
    low: "bg-muted text-muted-foreground",
    medium: "bg-blue-500/10 text-blue-400",
    high: "bg-yellow-500/10 text-yellow-400",
    critical: "bg-red-500/10 text-red-400",
  };
  return <Badge className={`text-[9px] border-0 ${map[priority]}`}>{priority}</Badge>;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    open: "bg-green-500/10 text-green-400",
    pending: "bg-yellow-500/10 text-yellow-400",
    in_progress: "bg-blue-500/10 text-blue-400",
    resolved: "bg-muted text-muted-foreground",
    closed: "bg-muted/50 text-muted-foreground/50",
  };
  return <Badge className={`text-[9px] border-0 ${map[status]}`}>{status.replace("_", " ")}</Badge>;
}

export default function SupportTicketsPage() {
  const { data, isLoading, refetch } = useTickets();
  const { data: articles } = useKbArticles();
  const qc = useQueryClient();

  const tickets = data?.tickets ?? [];
  const statusCounts = data?.statusCounts ?? [];
  const total = data?.total ?? 0;

  const updateTicket = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const r = await fetch(`/api/v1/admin/support-tickets/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/v1/admin/support-tickets"] }),
  });

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Support Tickets</h1>
            <p className="text-sm text-muted-foreground">Manage customer support — {total} total tickets</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        </div>

        {/* Status summary */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {statusCounts.map((sc: any) => (
            <Card key={sc.status} className="glass-card">
              <CardContent className="p-3 text-center">
                <div className="text-lg font-black">{Number(sc.count).toLocaleString()}</div>
                <div className="text-[10px] text-muted-foreground capitalize">{sc.status.replace("_", " ")}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="tickets">
          <TabsList className="bg-muted/30">
            <TabsTrigger value="tickets" className="text-xs gap-1.5"><Headphones className="h-3.5 w-3.5" />Tickets</TabsTrigger>
            <TabsTrigger value="kb" className="text-xs gap-1.5"><BookOpen className="h-3.5 w-3.5" />Knowledge Base</TabsTrigger>
          </TabsList>

          <TabsContent value="tickets" className="mt-4">
            <Card className="glass-card">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50">
                        {["Ticket #", "User", "Subject", "Priority", "Status", "SLA", "Created", "Actions"].map(h => (
                          <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? Array.from({ length: 10 }).map((_, i) => (
                        <tr key={i} className="border-b border-border/30">
                          {Array.from({ length: 8 }).map((_, j) => (
                            <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>
                          ))}
                        </tr>
                      )) : tickets.map((t: any) => (
                        <tr key={t.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3 font-mono text-xs font-bold text-primary">{t.ticketNumber}</td>
                          <td className="px-4 py-3">
                            <div className="text-xs font-medium">{t.userFirstName} {t.userLastName}</div>
                            <div className="text-[10px] text-muted-foreground">{t.userEmail}</div>
                          </td>
                          <td className="px-4 py-3 font-medium text-xs max-w-40 truncate">{t.subject}</td>
                          <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                          <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                          <td className="px-4 py-3 text-xs">
                            {t.slaDeadline ? (
                              <span className={new Date(t.slaDeadline) < new Date() ? "text-destructive" : "text-muted-foreground"}>
                                {formatDate(t.slaDeadline)}
                              </span>
                            ) : "—"}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(t.createdAt)}</td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1">
                              {t.status === "open" && (
                                <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]"
                                  onClick={() => updateTicket.mutate({ id: t.id, status: "in_progress" })}>
                                  Assign
                                </Button>
                              )}
                              {["open", "in_progress", "pending"].includes(t.status) && (
                                <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]"
                                  onClick={() => updateTicket.mutate({ id: t.id, status: "resolved" })}>
                                  Resolve
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="kb" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(articles ?? []).map((a: any) => (
                <Card key={a.id} className="glass-card hover:border-primary/30 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <Badge variant="secondary" className="text-[9px]">{a.category}</Badge>
                      <Badge variant={a.isPublished ? "default" : "secondary"} className="text-[9px]">
                        {a.isPublished ? "Published" : "Draft"}
                      </Badge>
                    </div>
                    <h3 className="font-semibold text-sm mb-1 line-clamp-2">{a.title}</h3>
                    <div className="flex items-center gap-3 text-[10px] text-muted-foreground mt-2">
                      <span>{Number(a.viewCount).toLocaleString()} views</span>
                      <span>{Number(a.helpfulCount).toLocaleString()} helpful</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(!articles || articles.length === 0) && (
                <div className="col-span-3 text-center py-12 text-sm text-muted-foreground">No articles yet</div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
