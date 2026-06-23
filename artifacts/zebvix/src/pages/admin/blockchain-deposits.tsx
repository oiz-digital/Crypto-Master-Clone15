import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowDownLeft, RefreshCw, CheckCircle2, Clock, XCircle, AlertCircle, ExternalLink, User
} from "lucide-react";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/format";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  confirming: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  credited: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  failed: "bg-red-500/15 text-red-400 border-red-500/30",
  cancelled: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
  manual_review: "bg-orange-500/15 text-orange-400 border-orange-500/30",
};

export default function AdminBlockchainDepositsPage() {
  const { toast } = useToast();
  const [deposits, setDeposits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [crediting, setCrediting] = useState<string | null>(null);

  const fetch = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (statusFilter) params.set("status", statusFilter);
      const res = await apiClient.get(`/api/v1/admin/blockchain/deposits?${params}`);
      setDeposits(res.data.deposits ?? []);
      setTotal(res.data.total ?? 0);
    } catch { toast({ variant: "destructive", title: "Failed to load deposits" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [statusFilter]);

  const manualCredit = async (id: string) => {
    setCrediting(id);
    try {
      await apiClient.post(`/api/v1/admin/blockchain/deposits/${id}/credit`, { notes: "Manual credit by admin" });
      toast({ title: "Deposit manually credited" });
      fetch();
    } catch { toast({ variant: "destructive", title: "Failed to credit" }); }
    finally { setCrediting(null); }
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Deposit Queue</h1>
            <p className="text-sm text-muted-foreground">{total.toLocaleString()} total deposits</p>
          </div>
          <Button size="sm" variant="outline" onClick={fetch} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {["", "pending", "confirming", "manual_review", "credited", "failed"].map(s => (
            <Button key={s} size="sm" variant={statusFilter === s ? "default" : "outline"}
              className="h-7 text-xs" onClick={() => setStatusFilter(s)}>
              {s || "All"}
            </Button>
          ))}
        </div>

        <div className="space-y-2">
          {loading ? Array(5).fill(0).map((_, i) => <Card key={i} className="glass-card h-16 animate-pulse bg-muted/20" />) :
            deposits.map(d => (
              <Card key={d.id} className="glass-card">
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                      <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm">{parseFloat(d.amount ?? "0").toFixed(6)} {d.coin}</span>
                        <Badge variant="outline" className={`text-[9px] ${STATUS_COLORS[d.status] ?? "bg-muted"}`}>{d.status}</Badge>
                        <span className="text-[10px] text-muted-foreground">{d.network}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground">
                        <User className="h-2.5 w-2.5" />
                        <span className="font-mono truncate">{d.userId}</span>
                        {d.txHash && <span className="font-mono truncate">TX: {d.txHash.slice(0, 16)}…</span>}
                        <span>{d.confirmations}/{d.requiredConfirmations} confirms</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-muted-foreground">{formatDate(d.createdAt)}</span>
                    {(d.status === "pending" || d.status === "manual_review") && (
                      <Button size="sm" className="h-7 text-xs" onClick={() => manualCredit(d.id)} disabled={crediting === d.id}>
                        {crediting === d.id ? <RefreshCw className="h-3 w-3 animate-spin" /> : "Credit"}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          {!loading && deposits.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <ArrowDownLeft className="h-8 w-8 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No deposits found</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
