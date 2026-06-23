import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ArrowUpRight, RefreshCw, User, CheckCircle2, XCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/format";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  security_check: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  admin_review: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  approved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  processing: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  completed: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  rejected: "bg-red-500/15 text-red-400 border-red-500/30",
  cancelled: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
  failed: "bg-red-500/15 text-red-400 border-red-500/30",
};

export default function AdminBlockchainWithdrawalsPage() {
  const { toast } = useToast();
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [rejectModal, setRejectModal] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [acting, setActing] = useState<string | null>(null);

  const fetch = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (statusFilter) params.set("status", statusFilter);
      const res = await apiClient.get(`/api/v1/admin/blockchain/withdrawals?${params}`);
      setWithdrawals(res.data.withdrawals ?? []);
      setTotal(res.data.total ?? 0);
    } catch { toast({ variant: "destructive", title: "Failed to load withdrawals" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [statusFilter]);

  const approve = async (id: string) => {
    setActing(id);
    try {
      await apiClient.post(`/api/v1/admin/blockchain/withdrawals/${id}/approve`);
      toast({ title: "Withdrawal approved" }); fetch();
    } catch { toast({ variant: "destructive", title: "Failed to approve" }); }
    finally { setActing(null); }
  };

  const reject = async () => {
    if (!rejectModal) return;
    setActing(rejectModal.id);
    try {
      await apiClient.post(`/api/v1/admin/blockchain/withdrawals/${rejectModal.id}/reject`, { reason: rejectReason });
      toast({ title: "Withdrawal rejected" }); setRejectModal(null); fetch();
    } catch { toast({ variant: "destructive", title: "Failed to reject" }); }
    finally { setActing(null); }
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Withdrawal Queue</h1>
            <p className="text-sm text-muted-foreground">{total.toLocaleString()} total withdrawals</p>
          </div>
          <Button size="sm" variant="outline" onClick={fetch} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {["", "pending", "security_check", "admin_review", "approved", "processing", "completed", "rejected"].map(s => (
            <Button key={s} size="sm" variant={statusFilter === s ? "default" : "outline"}
              className="h-7 text-xs" onClick={() => setStatusFilter(s)}>
              {s || "All"}
            </Button>
          ))}
        </div>

        <div className="space-y-2">
          {loading ? Array(5).fill(0).map((_, i) => <Card key={i} className="glass-card h-16 animate-pulse bg-muted/20" />) :
            withdrawals.map(w => (
              <Card key={w.id} className="glass-card">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-8 w-8 rounded-lg bg-orange-500/10 flex items-center justify-center shrink-0">
                        <ArrowUpRight className="h-3.5 w-3.5 text-orange-400" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm">{parseFloat(w.amount ?? "0").toFixed(6)} {w.coin}</span>
                          <Badge variant="outline" className={`text-[9px] ${STATUS_COLORS[w.status] ?? "bg-muted"}`}>{w.status}</Badge>
                          <span className="text-[10px] text-muted-foreground">{w.network}</span>
                          {w.riskScore > 0 && (
                            <Badge variant="outline" className={`text-[9px] ${w.riskScore >= 75 ? "text-red-400 border-red-500/30" : "text-yellow-400 border-yellow-500/30"}`}>
                              Risk {w.riskScore}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground">
                          <User className="h-2.5 w-2.5" />
                          <span className="font-mono truncate">{w.userId}</span>
                          <span>→</span>
                          <span className="font-mono truncate">{w.toAddress?.slice(0, 20)}…</span>
                          <span>Fee: {parseFloat(w.fee ?? "0").toFixed(6)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-muted-foreground">{formatDate(w.createdAt)}</span>
                      {["admin_review", "security_check"].includes(w.status) && (
                        <>
                          <Button size="sm" className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700" onClick={() => approve(w.id)} disabled={acting === w.id}>
                            <CheckCircle2 className="h-3 w-3 mr-1" />Approve
                          </Button>
                          <Button size="sm" variant="outline" className="h-7 text-xs text-red-400 hover:text-red-300 border-red-500/30"
                            onClick={() => { setRejectModal(w); setRejectReason(""); }}>
                            <XCircle className="h-3 w-3 mr-1" />Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          {!loading && withdrawals.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <ArrowUpRight className="h-8 w-8 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No withdrawals found</p>
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!rejectModal} onOpenChange={v => !v && setRejectModal(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Reject Withdrawal</DialogTitle></DialogHeader>
          <p className="text-xs text-muted-foreground">Rejection reason will be shown to the user.</p>
          <div>
            <Label className="text-xs mb-1 block">Reason</Label>
            <Textarea placeholder="Enter rejection reason…" value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={3} className="text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setRejectModal(null)}>Cancel</Button>
            <Button size="sm" variant="destructive" onClick={reject}>Reject</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
