import { AdminLayout } from "@/components/layout/AdminLayout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Smartphone, Monitor, Shield, Wifi, WifiOff, Bell, PackageCheck,
  QrCode, Apple, Bot, AlertTriangle, TrendingUp, Activity,
  Lock, RefreshCw, Send, Globe
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

function StatCard({ title, value, icon: Icon, color, sub }: any) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{title}</p>
            <p className="text-3xl font-black mt-1">{value ?? "—"}</p>
            {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
          </div>
          <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function BroadcastForm() {
  const { toast } = useToast();
  const [form, setForm] = useState({ title: "", body: "", type: "announcement", targetPlatform: "" });

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/mobile/notification/admin/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      return res.json();
    },
    onSuccess: (d) => {
      toast({ title: "Broadcast sent", description: `Sent to ${d.sent} devices` });
      setForm({ title: "", body: "", type: "announcement", targetPlatform: "" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Broadcast Push Notification</CardTitle>
        <CardDescription>Send to all active devices</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <select
          value={form.type}
          onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
        >
          {["announcement", "maintenance", "security_alert", "earn_reward", "vip_upgrade"].map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          value={form.targetPlatform}
          onChange={e => setForm(f => ({ ...f, targetPlatform: e.target.value }))}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
        >
          <option value="">All Platforms</option>
          <option value="android">Android</option>
          <option value="ios">iOS</option>
        </select>
        <input
          value={form.title}
          onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          placeholder="Notification title"
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />
        <textarea
          value={form.body}
          onChange={e => setForm(f => ({ ...f, body: e.target.value }))}
          placeholder="Notification body"
          rows={3}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none"
        />
        <Button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || !form.title || !form.body}
          className="w-full"
        >
          <Send className="h-4 w-4 mr-2" />
          {mutation.isPending ? "Sending..." : "Broadcast"}
        </Button>
      </CardContent>
    </Card>
  );
}

function VersionList({ versions }: { versions: any[] }) {
  return (
    <div className="space-y-2">
      {versions.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No versions configured yet</p>}
      {versions.map((v: any) => (
        <div key={v.id} className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-card/30">
          <div className="flex items-center gap-3">
            <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${v.platform === "ios" ? "bg-blue-500/10 text-blue-500" : "bg-green-500/10 text-green-500"}`}>
              {v.platform === "ios" ? <Apple className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
            </div>
            <div>
              <div className="text-sm font-semibold">{v.platform.toUpperCase()} v{v.version}</div>
              <div className="text-xs text-muted-foreground">{v.releaseNotes?.slice(0, 60) ?? "No notes"}</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {v.isLatest && <Badge variant="outline" className="text-xs border-primary/50 text-primary">Latest</Badge>}
            {v.isForceUpdate && <Badge variant="destructive" className="text-xs">Force</Badge>}
            {v.isMaintenanceMode && <Badge variant="outline" className="text-xs border-orange-500/50 text-orange-500">Maintenance</Badge>}
            {v.isBeta && <Badge variant="secondary" className="text-xs">Beta</Badge>}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AdminMobileCenter() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin-mobile-dashboard"],
    queryFn: () => fetch("/api/v1/admin/mobile/dashboard", { credentials: "include" }).then(r => r.json()),
    refetchInterval: 30000,
  });

  const { data: versionsData } = useQuery({
    queryKey: ["admin-mobile-versions"],
    queryFn: () => fetch("/api/v1/admin/mobile/versions", { credentials: "include" }).then(r => r.json()),
  });

  const { data: logsData } = useQuery({
    queryKey: ["admin-push-logs"],
    queryFn: () => fetch("/api/v1/admin/mobile/push-logs?limit=10", { credentials: "include" }).then(r => r.json()),
  });

  const s = stats?.stats;
  const byPlatform = stats?.byPlatform ?? {};
  const versions = versionsData?.versions ?? [];
  const logs = logsData?.logs ?? [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Mobile Center</h1>
          <p className="text-sm text-muted-foreground">Device management, push notifications, and app version control</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
          <StatCard title="Total Devices" value={s?.totalDevices} icon={Smartphone} color="bg-primary/10 text-primary" />
          <StatCard title="Online Now" value={s?.onlineDevices} icon={Wifi} color="bg-green-500/10 text-green-500" sub="Last 5 min" />
          <StatCard title="Blocked" value={s?.blockedDevices} icon={Lock} color="bg-destructive/10 text-destructive" />
          <StatCard title="Trusted" value={s?.trustedDevices} icon={Shield} color="bg-blue-500/10 text-blue-500" />
          <StatCard title="Push Sent Today" value={s?.pushSentToday} icon={Bell} color="bg-orange-500/10 text-orange-500" />
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {Object.entries(byPlatform).map(([platform, count]: any) => (
            <Card key={platform}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${platform === "ios" ? "bg-blue-500/10" : platform === "android" ? "bg-green-500/10" : "bg-muted"}`}>
                  {platform === "ios" ? <Apple className="h-5 w-5 text-blue-500" /> : platform === "android" ? <Smartphone className="h-5 w-5 text-green-500" /> : <Globe className="h-5 w-5 text-muted-foreground" />}
                </div>
                <div>
                  <div className="text-xs text-muted-foreground capitalize">{platform}</div>
                  <div className="text-xl font-black">{count}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Recent Push Notifications</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {logs.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No push notifications sent yet</p>}
                  {logs.map((log: any) => (
                    <div key={log.id} className="flex items-center gap-3 p-3 rounded-lg border border-border/50 bg-card/30">
                      <div className={`h-2 w-2 rounded-full shrink-0 ${log.status === "sent" ? "bg-green-500" : log.status === "failed" ? "bg-red-500" : "bg-yellow-500"}`} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{log.title}</div>
                        <div className="text-xs text-muted-foreground truncate">{log.body}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <Badge variant="outline" className="text-[10px]">{log.type}</Badge>
                        <div className="text-[10px] text-muted-foreground mt-0.5">{new Date(log.createdAt).toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">App Versions</CardTitle>
                <CardDescription>Latest versions per platform</CardDescription>
              </CardHeader>
              <CardContent>
                <VersionList versions={versions.filter((v: any) => v.isLatest)} />
              </CardContent>
            </Card>
          </div>

          <div>
            <BroadcastForm />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
