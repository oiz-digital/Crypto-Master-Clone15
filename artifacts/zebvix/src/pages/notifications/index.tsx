import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useListNotifications, useMarkNotificationRead } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import {
  Bell, CheckCircle2, Info, AlertCircle, TrendingUp, ArrowUpRight,
  ArrowDownLeft, Settings, Mail, Smartphone, Monitor, Volume2, VolumeX
} from "lucide-react";

const NOTIF_ICONS: Record<string, any> = {
  info: Info, success: CheckCircle2, warning: AlertCircle,
  order: TrendingUp, trade: TrendingUp, deposit: ArrowDownLeft, withdraw: ArrowUpRight,
};

function NotifIcon({ type }: { type: string }) {
  const Icon = NOTIF_ICONS[type] ?? Bell;
  const colorMap: Record<string, string> = {
    info: "text-blue-400 bg-blue-400/10",
    success: "text-emerald-400 bg-emerald-400/10",
    warning: "text-yellow-400 bg-yellow-400/10",
    order: "text-primary bg-primary/10",
    trade: "text-violet-400 bg-violet-400/10",
    deposit: "text-emerald-400 bg-emerald-400/10",
    withdraw: "text-red-400 bg-red-400/10",
  };
  const cls = colorMap[type] ?? "text-muted-foreground bg-muted/40";
  return (
    <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${cls}`}>
      <Icon className="h-4 w-4" />
    </div>
  );
}

type NotifPrefs = {
  email: Record<string, boolean>;
  sms: Record<string, boolean>;
  push: Record<string, boolean>;
  browser: Record<string, boolean>;
};

const NOTIF_CATEGORIES = [
  { key: "announcement", label: "Announcements", desc: "Platform updates and news" },
  { key: "order", label: "Order Alerts", desc: "Order placed, filled, or cancelled" },
  { key: "trade", label: "Trade Alerts", desc: "Trade executions and fills" },
  { key: "deposit", label: "Deposit Alerts", desc: "Deposit confirmations" },
  { key: "withdraw", label: "Withdrawal Alerts", desc: "Withdrawal status updates" },
  { key: "security", label: "Security Alerts", desc: "Login and security events" },
  { key: "price", label: "Price Alerts", desc: "Price target notifications" },
];

export default function NotificationsPage() {
  const { data: notificationsData, isLoading } = useListNotifications({ limit: 50 });
  const markRead = useMarkNotificationRead();
  const [tab, setTab] = useState<"inbox" | "settings">("inbox");
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const notifications = (notificationsData as any)?.data ?? (Array.isArray(notificationsData) ? notificationsData : []);
  const filtered = filter === "unread" ? notifications.filter((n: any) => !n.isRead) : notifications;

  const [prefs, setPrefs] = useState<NotifPrefs>({
    email: { announcement: true, order: true, trade: true, deposit: true, withdraw: true, security: true, price: false },
    sms: { announcement: false, order: false, trade: false, deposit: true, withdraw: true, security: true, price: false },
    push: { announcement: true, order: true, trade: false, deposit: true, withdraw: true, security: true, price: false },
    browser: { announcement: false, order: true, trade: false, deposit: false, withdraw: false, security: true, price: false },
  });

  function togglePref(channel: keyof NotifPrefs, key: string) {
    setPrefs(prev => ({ ...prev, [channel]: { ...prev[channel], [key]: !prev[channel][key] } }));
  }

  const unreadCount = notifications.filter((n: any) => !n.isRead).length;

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 max-w-3xl">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Notifications</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Alerts, updates, and notification preferences</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-border/50">
          {[
            { key: "inbox", label: "Inbox", badge: unreadCount > 0 ? unreadCount : null },
            { key: "settings", label: "Preferences" },
          ].map(({ key, label, badge }) => (
            <button key={key} onClick={() => setTab(key as any)}
              className={`pb-3 px-1 mr-4 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
                tab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}>
              {label}
              {badge && <Badge className="h-4 min-w-4 px-1 text-[9px] bg-primary text-primary-foreground">{badge}</Badge>}
            </button>
          ))}
        </div>

        {tab === "inbox" ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex gap-1">
                {["all", "unread"].map((f) => (
                  <button key={f} onClick={() => setFilter(f as any)}
                    className={`px-3 py-1.5 text-xs rounded-lg font-bold transition-all capitalize ${
                      filter === f ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
                    }`}>{f}</button>
                ))}
              </div>
              {unreadCount > 0 && (
                <Button variant="ghost" size="sm" className="h-7 text-xs text-primary"
                  onClick={() => notifications.filter((n: any) => !n.isRead).forEach((n: any) => markRead.mutate({ notifId: n.id } as any))}>
                  Mark all as read
                </Button>
              )}
            </div>

            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)
            ) : filtered.length === 0 ? (
              <Card className="glass-card">
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <Bell className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <p className="font-bold text-muted-foreground">No notifications</p>
                  <p className="text-sm text-muted-foreground/60 mt-1">You're all caught up!</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {filtered.map((n: any) => (
                  <div key={n.id}
                    className={`flex items-start gap-3 p-4 rounded-xl border transition-all cursor-pointer hover:bg-muted/20 ${
                      !n.isRead ? "bg-primary/3 border-primary/20" : "glass-card border-border/50"
                    }`}
                    onClick={() => !n.isRead && markRead.mutate({ notifId: n.id } as any)}>
                    <NotifIcon type={n.type ?? "info"} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-sm">{n.title}</div>
                        {!n.isRead && <div className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1.5" />}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                      <p className="text-[10px] text-muted-foreground/60 mt-1.5">{formatDate(n.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <Card className="glass-card overflow-hidden">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Notification Channels</CardTitle>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-[10px] text-muted-foreground border-b border-border/50 uppercase tracking-wider bg-muted/20">
                    <tr>
                      <th className="px-5 py-3 text-left font-semibold">Category</th>
                      <th className="px-5 py-3 text-center font-semibold">
                        <span className="flex items-center justify-center gap-1"><Mail className="h-3 w-3" /> Email</span>
                      </th>
                      <th className="px-5 py-3 text-center font-semibold">
                        <span className="flex items-center justify-center gap-1"><Smartphone className="h-3 w-3" /> SMS</span>
                      </th>
                      <th className="px-5 py-3 text-center font-semibold">
                        <span className="flex items-center justify-center gap-1"><Bell className="h-3 w-3" /> Push</span>
                      </th>
                      <th className="px-5 py-3 text-center font-semibold">
                        <span className="flex items-center justify-center gap-1"><Monitor className="h-3 w-3" /> Browser</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {NOTIF_CATEGORIES.map(({ key, label, desc }) => (
                      <tr key={key} className="hover:bg-muted/10 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-sm">{label}</div>
                          <div className="text-[10px] text-muted-foreground">{desc}</div>
                        </td>
                        {(["email", "sms", "push", "browser"] as const).map((channel) => (
                          <td key={channel} className="px-5 py-3.5 text-center">
                            <button
                              onClick={() => togglePref(channel, key)}
                              className={`h-5 w-9 rounded-full transition-all relative ${prefs[channel][key] ? "bg-primary" : "bg-muted"}`}>
                              <div className={`h-3.5 w-3.5 rounded-full bg-white shadow-sm absolute top-0.5 transition-all ${prefs[channel][key] ? "left-[calc(100%-1.25rem)]" : "left-0.5"}`} />
                            </button>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <div className="flex justify-end">
              <Button className="font-bold gap-2">
                <Settings className="h-4 w-4" /> Save Preferences
              </Button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
