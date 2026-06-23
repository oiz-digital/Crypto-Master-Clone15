import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { TrendingUp, RefreshCw, CheckCircle2, XCircle, Eye, ExternalLink } from "lucide-react";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/format";

const STATUS_COLORS: Record<string, string> = {
  submitted: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  under_review: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  approved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  rejected: "bg-red-500/15 text-red-400 border-red-500/30",
  listed: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  delisted: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
};

export default function AdminBlockchainListingsPage() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("submitted");
  const [reviewModal, setReviewModal] = useState<any>(null);
  const [reviewAction, setReviewAction] = useState<"approve" | "reject">("approve");
  const [reviewNotes, setReviewNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [detailModal, setDetailModal] = useState<any>(null);
  const [acting, setActing] = useState<string | null>(null);

  const fetch = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      const res = await apiClient.get(`/api/v1/admin/coin/listings?${params}`);
      setRequests(res.data.requests ?? []);
    } catch { toast({ variant: "destructive", title: "Failed to load listings" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [statusFilter]);

  const openReview = (r: any, action: "approve" | "reject") => {
    setReviewModal(r); setReviewAction(action); setReviewNotes(""); setRejectionReason("");
  };

  const submitReview = async () => {
    if (!reviewModal) return;
    setActing(reviewModal.id);
    try {
      await apiClient.post(`/api/v1/admin/coin/listings/${reviewModal.id}/review`, {
        action: reviewAction, reviewNotes, rejectionReason,
      });
      toast({ title: `Listing ${reviewAction === "approve" ? "approved" : "rejected"}` });
      setReviewModal(null); fetch();
    } catch { toast({ variant: "destructive", title: "Failed to review" }); }
    finally { setActing(null); }
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Coin Listing Requests</h1>
            <p className="text-sm text-muted-foreground">Review and approve new coin listing applications</p>
          </div>
          <Button size="sm" variant="outline" onClick={fetch} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {["", "submitted", "under_review", "approved", "rejected", "listed"].map(s => (
            <Button key={s} size="sm" variant={statusFilter === s ? "default" : "outline"}
              className="h-7 text-xs" onClick={() => setStatusFilter(s)}>
              {s || "All"}
            </Button>
          ))}
        </div>

        <div className="space-y-2">
          {loading ? Array(4).fill(0).map((_, i) => <Card key={i} className="glass-card h-20 animate-pulse bg-muted/20" />) :
            requests.map(r => (
              <Card key={r.id} className="glass-card">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 text-sm font-bold text-primary">
                        {r.coinSymbol?.slice(0, 3)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{r.coinName}</span>
                          <Badge variant="outline" className="text-[9px] font-mono">{r.coinSymbol}</Badge>
                          <Badge variant="outline" className={`text-[9px] ${STATUS_COLORS[r.status] ?? "bg-muted"}`}>{r.status}</Badge>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground">
                          <span>{r.primaryNetwork}</span>
                          {r.contractAddress && <span className="font-mono">{r.contractAddress.slice(0, 16)}…</span>}
                          {r.website && <a href={r.website} target="_blank" rel="noopener noreferrer" className="hover:text-primary flex items-center gap-0.5">
                            <ExternalLink className="h-2.5 w-2.5" />Website
                          </a>}
                          <span>{formatDate(r.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setDetailModal(r)}>
                        <Eye className="h-3 w-3 mr-1" />View
                      </Button>
                      {["submitted", "under_review"].includes(r.status) && (
                        <>
                          <Button size="sm" className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700" onClick={() => openReview(r, "approve")}>
                            <CheckCircle2 className="h-3 w-3 mr-1" />Approve
                          </Button>
                          <Button size="sm" variant="outline" className="h-7 text-xs text-red-400 border-red-500/30" onClick={() => openReview(r, "reject")}>
                            <XCircle className="h-3 w-3 mr-1" />Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          {!loading && requests.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <TrendingUp className="h-8 w-8 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No listing requests found</p>
            </div>
          )}
        </div>
      </div>

      {/* Review modal */}
      <Dialog open={!!reviewModal} onOpenChange={v => !v && setReviewModal(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{reviewAction === "approve" ? "Approve Listing" : "Reject Listing"}</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">{reviewModal?.coinName} ({reviewModal?.coinSymbol})</p>
          <div className="space-y-3">
            <div>
              <Label className="text-xs mb-1 block">Review Notes</Label>
              <Textarea placeholder="Internal notes…" value={reviewNotes} onChange={e => setReviewNotes(e.target.value)} rows={2} className="text-sm" />
            </div>
            {reviewAction === "reject" && (
              <div>
                <Label className="text-xs mb-1 block">Rejection Reason (shown to applicant)</Label>
                <Textarea placeholder="Reason…" value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} rows={2} className="text-sm" />
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setReviewModal(null)}>Cancel</Button>
            <Button size="sm" variant={reviewAction === "approve" ? "default" : "destructive"}
              onClick={submitReview} disabled={!!acting}>
              {reviewAction === "approve" ? "Approve" : "Reject"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Detail modal */}
      <Dialog open={!!detailModal} onOpenChange={v => !v && setDetailModal(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Listing Request: {detailModal?.coinSymbol}</DialogTitle></DialogHeader>
          {detailModal && (
            <div className="space-y-3 text-sm">
              {Object.entries({
                "Coin Name": detailModal.coinName, "Symbol": detailModal.coinSymbol,
                "Network": detailModal.primaryNetwork, "Contract": detailModal.contractAddress,
                "Standard": detailModal.tokenStandard, "Decimals": detailModal.decimals,
                "Website": detailModal.website, "Whitepaper": detailModal.whitepaper,
                "Twitter": detailModal.twitter, "Telegram": detailModal.telegram,
                "CoinGecko": detailModal.coingeckoId,
              }).filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="flex gap-2">
                  <span className="text-muted-foreground w-28 shrink-0 text-xs">{k}</span>
                  <span className="text-xs font-medium break-all">{String(v)}</span>
                </div>
              ))}
              {detailModal.description && (
                <div>
                  <p className="text-muted-foreground text-xs mb-1">Description</p>
                  <p className="text-xs">{detailModal.description}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
