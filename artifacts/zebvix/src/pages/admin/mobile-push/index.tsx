import { AdminLayout } from "@/components/layout/AdminLayout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Bell, Send, RefreshCw, Smartphone } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

const NOTIFICATION_TYPES = [
  "order_filled", "order_cancelled", "deposit_success", "deposit_failed",
  "withdrawal_success", "withdrawal_failed", "price_alert", "security_alert",
  "login_alert", "kyc_update", "announcement", "referral_reward", "earn_reward",
  "launchpad", "vip_upgrade", "maintenance",
];

const STATUS_COLORS: Record<string, string> = {
  sent: "bg-green-500",
  pending: "bg-yellow-500",
  failed: "bg-red-500",
  delivered: "bg-blue-500",
};

export default function AdminMobilePush() {
  const { toast } = useToast();
  const [form, setForm] = useState({ userId: "", title: "", body: "", type: "announcement", targetPlatform: "" });

  const { data: logsData, refetch } = useQuery({
    queryKey: ["admin-push-logs-full"],
    queryFn: () => fetch("/api/v1/admin/mobile/push-logs?limit=50", { credentials: "include" }).then(r => r.json()),
    refetchInterval: 15000,
  });

  const { data: analyticsData } = useQuery({
    queryKey: ["push-analytics"],
    queryFn: () => fetch("/api/v1/mobile/notification/admin/analytics", { credentials: "include" }).then(r => r.json()),
  });

  const sendMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/mobile/notification/admin/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      return res.json();
    },
    onSuccess: () => { toast({ title: "Notification sent" }); setForm(f => ({ ...f, title: "", body: "", userId: "" })); refetch(); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const broadcastMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/mobile/notification/admin/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ title: form.title, body: form.body, type: form.type, targetPlatform: form.targetPlatform }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      return res.json();
    },
    onSuccess: (d) => { toast({ title: "Broadcast sent", description: `Delivered to ${d.sent} devices` }); refetch(); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const logs = logsData?.logs ?? [];
  const analytics = analyticsData ?? {};

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Push Notifications</h1>
            <p className="text-sm text-muted-foreground">Send targeted and broadcast push notifications</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" /> Refresh
          </Button>
        </div>

        {analytics.byStatus && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {(analytics.byStatus as any[]).map((s: any) => (
              <Card key={s.status}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`h-2 w-2 rounded-full ${STATUS_COLORS[s.status] ?? "bg-muted"}`} />
                    <span className="text-xs text-muted-foreground capitalize">{s.status}</span>
                  </div>
                  <div className="text-2xl font-black">{s.count}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="grid xl:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Send Notification</CardTitle>
              <CardDescription>Target a user or broadcast to all</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
                {NOTIFICATION_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
              </select>
              <select value={form.targetPlatform} onChange={e => setForm(f => ({ ...f, targetPlatform: e.target.value }))} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
                <option value="">All Platforms</option>
                <option value="android">Android</option>
                <option value="ios">iOS</option>
                <option value="web">Web</option>
              </select>
              <Input placeholder="User ID (optional — leave empty to broadcast)" value={form.userId} onChange={e => setForm(f => ({ ...f, userId: e.target.value }))} />
              <Input placeholder="Title *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              <textarea value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} placeholder="Body *" rows={3} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none" />
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => sendMutation.mutate()} disabled={sendMutation.isPending || !form.title || !form.body} variant="outline" size="sm">
                  <Send className="h-4 w-4 mr-1.5" /> Send
                </Button>
                <Button onClick={() => broadcastMutation.mutate()} disabled={broadcastMutation.isPending || !form.title || !form.body} size="sm">
                  <Smartphone className="h-4 w-4 mr-1.5" /> Broadcast
                </Button>
              </div>

              <div className="pt-2 border-t border-border/50">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Notification Types</p>
                <div className="flex flex-wrap gap-1">
                  {NOTIFICATION_TYPES.map(t => (
                    <button key={t} onClick={() => setForm(f => ({ ...f, type: t }))} className={`text-[10px] px-2 py-0.5 rounded-full border transition-colors ${form.type === t ? "border-primary/50 text-primary bg-primary/10" : "border-border/50 text-muted-foreground hover:border-border"}`}>
                      {t.replace(/_/g, " ")}
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="xl:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Notification History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-[600px] overflow-y-auto">
                  {logs.length === 0 && <p className="text-sm text-muted-foreground text-center py-12">No notifications sent yet</p>}
                  {logs.map((log: any) => (
                    <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg border border-border/50 bg-card/30">
                      <div className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${STATUS_COLORS[log.status] ?? "bg-muted"}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-sm font-semibold truncate">{log.title}</span>
                          <Badge variant="outline" className="text-[10px] shrink-0">{log.type?.replace(/_/g, " ")}</Badge>
                        </div>
                        <div className="text-xs text-muted-foreground">{log.body}</div>
                        {log.deviceToken && <div className="text-[10px] text-muted-foreground/60 font-mono mt-0.5">{log.deviceToken.slice(0, 20)}…</div>}
                      </div>
                      <div className="text-[10px] text-muted-foreground shrink-0 text-right">
                        <div>{log.status}</div>
                        <div>{new Date(log.createdAt).toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
