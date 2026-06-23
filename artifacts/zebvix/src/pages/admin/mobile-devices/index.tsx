import { AdminLayout } from "@/components/layout/AdminLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Smartphone, Apple, Shield, Lock, Unlock, Wifi, WifiOff, Search, RefreshCw, Globe
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function AdminMobileDevices() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin-mobile-devices", filter],
    queryFn: () => fetch(`/api/v1/admin/mobile/devices?filter=${filter === "all" ? "" : filter}&limit=100`, { credentials: "include" }).then(r => r.json()),
    refetchInterval: 15000,
  });

  const blockDevice = useMutation({
    mutationFn: (deviceToken: string) => fetch(`/api/v1/mobile/device/admin/block/${deviceToken}`, { method: "PUT", credentials: "include" }).then(r => r.json()),
    onSuccess: () => { toast({ title: "Device blocked" }); qc.invalidateQueries({ queryKey: ["admin-mobile-devices"] }); },
  });

  const unblockDevice = useMutation({
    mutationFn: (deviceToken: string) => fetch(`/api/v1/mobile/device/admin/unblock/${deviceToken}`, { method: "PUT", credentials: "include" }).then(r => r.json()),
    onSuccess: () => { toast({ title: "Device unblocked" }); qc.invalidateQueries({ queryKey: ["admin-mobile-devices"] }); },
  });

  const trustDevice = useMutation({
    mutationFn: (deviceToken: string) => fetch(`/api/v1/mobile/device/admin/trust/${deviceToken}`, { method: "PUT", credentials: "include" }).then(r => r.json()),
    onSuccess: () => { toast({ title: "Device trusted" }); qc.invalidateQueries({ queryKey: ["admin-mobile-devices"] }); },
  });

  const devices: any[] = (data?.devices ?? []).filter((d: any) =>
    !search || d.deviceName?.toLowerCase().includes(search.toLowerCase()) || d.deviceToken.includes(search) || d.osType?.includes(search)
  );

  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Mobile Devices</h1>
            <p className="text-sm text-muted-foreground">Manage registered devices, trust, and block</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" /> Refresh
          </Button>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search devices..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {["all", "online", "blocked", "trusted"].map(f => (
            <Button key={f} variant={filter === f ? "default" : "outline"} size="sm" onClick={() => setFilter(f)} className="capitalize">
              {f}
            </Button>
          ))}
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Device</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Platform</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Last Seen</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">IP</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">App Ver</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading && (
                    <tr><td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">Loading devices…</td></tr>
                  )}
                  {!isLoading && devices.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">No devices found</td></tr>
                  )}
                  {devices.map((d: any) => {
                    const isOnline = d.lastSeenAt && new Date(d.lastSeenAt) > fiveMinAgo;
                    return (
                      <tr key={d.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${d.osType === "ios" ? "bg-blue-500/10" : "bg-green-500/10"}`}>
                              {d.osType === "ios" ? <Apple className="h-4 w-4 text-blue-500" /> : <Smartphone className="h-4 w-4 text-green-500" />}
                            </div>
                            <div>
                              <div className="font-medium">{d.deviceName ?? "Unknown Device"}</div>
                              <div className="text-xs text-muted-foreground font-mono">{d.deviceToken.slice(0, 16)}…</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-xs">{d.osType ?? "—"}</div>
                          <div className="text-xs text-muted-foreground">{d.osVersion ?? ""}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {d.isBlocked && <Badge variant="destructive" className="text-[10px]">Blocked</Badge>}
                            {d.isTrusted && <Badge variant="outline" className="text-[10px] border-blue-500/50 text-blue-500">Trusted</Badge>}
                            {isOnline ? (
                              <Badge variant="outline" className="text-[10px] border-green-500/50 text-green-500">Online</Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px]">Offline</Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {d.lastSeenAt ? new Date(d.lastSeenAt).toLocaleString() : "Never"}
                        </td>
                        <td className="px-4 py-3 text-xs font-mono text-muted-foreground">{d.lastIp ?? "—"}</td>
                        <td className="px-4 py-3 text-xs">{d.appVersion ?? "—"}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            {!d.isTrusted && (
                              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-blue-500" onClick={() => trustDevice.mutate(d.deviceToken)}>
                                <Shield className="h-3 w-3 mr-1" /> Trust
                              </Button>
                            )}
                            {d.isBlocked ? (
                              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-green-500" onClick={() => unblockDevice.mutate(d.deviceToken)}>
                                <Unlock className="h-3 w-3 mr-1" /> Unblock
                              </Button>
                            ) : (
                              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-destructive" onClick={() => blockDevice.mutate(d.deviceToken)}>
                                <Lock className="h-3 w-3 mr-1" /> Block
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
