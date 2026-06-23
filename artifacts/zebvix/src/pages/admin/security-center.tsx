import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { Lock, Shield, AlertTriangle, Ban, Globe, Key, Monitor, Activity, Plus, Trash2, Search } from "lucide-react";

const FAILED_LOGINS = [
  { ip: "185.220.101.47", country: "RU", attempts: 234, lastAttempt: "2 min ago", status: "blocked" },
  { ip: "45.142.212.100", country: "CN", attempts: 89, lastAttempt: "15 min ago", status: "blocked" },
  { ip: "198.51.100.42", country: "US", attempts: 12, lastAttempt: "1h ago", status: "monitoring" },
  { ip: "203.0.113.88", country: "BR", attempts: 8, lastAttempt: "2h ago", status: "monitoring" },
  { ip: "77.247.181.165", country: "DE", attempts: 45, lastAttempt: "30 min ago", status: "blocked" },
];

const BLOCKED_IPS = [
  { ip: "185.220.101.47", reason: "Brute force login attempts", blockedAt: "2024-06-20 14:30", expires: "Permanent", addedBy: "Auto" },
  { ip: "45.142.212.100", reason: "Known malicious IP (threat intel)", blockedAt: "2024-06-19 09:15", expires: "2024-07-19", addedBy: "alice@zebvix.com" },
  { ip: "77.247.181.165", reason: "Credential stuffing", blockedAt: "2024-06-20 12:00", expires: "Permanent", addedBy: "Auto" },
];

const ACTIVE_SESSIONS = [
  { user: "admin@zebvix.com", role: "Super Admin", ip: "192.168.1.1", device: "Chrome / Windows", location: "Singapore", since: "2h ago" },
  { user: "alice@zebvix.com", role: "Admin", ip: "10.0.0.45", device: "Safari / macOS", location: "London", since: "45 min ago" },
  { user: "bob@zebvix.com", role: "Finance Admin", ip: "172.16.0.1", device: "Firefox / Linux", location: "New York", since: "3h ago" },
];

const RATE_LIMITS = [
  { endpoint: "/api/v1/auth/login", limit: "10/min", current: "4/min", status: "normal" },
  { endpoint: "/api/v1/auth/register", limit: "5/min", current: "2/min", status: "normal" },
  { endpoint: "/api/v1/order", limit: "100/min", current: "87/min", status: "warning" },
  { endpoint: "/api/v1/wallet/withdraw", limit: "5/min", current: "1/min", status: "normal" },
  { endpoint: "/api/v1/user/kyc", limit: "20/min", current: "18/min", status: "warning" },
];

export default function AdminSecurityCenter() {
  const [activeTab, setActiveTab] = useState<"logins" | "ips" | "sessions" | "rate">("logins");
  const [newIp, setNewIp] = useState("");

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-xl font-black tracking-tight">Security Center</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Monitor and control platform security</p>
        </div>

        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
          {[
            { label: "Blocked IPs", value: BLOCKED_IPS.length, color: "text-red-400 bg-red-500/10", icon: Ban },
            { label: "Failed Logins (24h)", value: "2,841", color: "text-orange-400 bg-orange-500/10", icon: AlertTriangle },
            { label: "Active Sessions", value: ACTIVE_SESSIONS.length, color: "text-emerald-400 bg-emerald-500/10", icon: Monitor },
            { label: "API Keys Active", value: "1,284", color: "text-blue-400 bg-blue-500/10", icon: Key },
          ].map(s => (
            <Card key={s.label} className="glass-card">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${s.color}`}>
                  <s.icon className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="text-xl font-black">{s.value}</div>
                  <div className="text-[10px] text-muted-foreground">{s.label}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex gap-2">
          {([
            ["logins", "Failed Logins"],
            ["ips", "Blocked IPs"],
            ["sessions", "Admin Sessions"],
            ["rate", "Rate Limits"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors border ${
                activeTab === id ? "border-primary/40 bg-primary/10 text-primary" : "border-border/50 bg-muted/30 text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab === "logins" && (
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Suspicious Login Activity</CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">IP Address</th>
                    <th className="px-5 py-3 text-left font-semibold">Country</th>
                    <th className="px-5 py-3 text-right font-semibold">Attempts</th>
                    <th className="px-5 py-3 text-left font-semibold">Last Attempt</th>
                    <th className="px-5 py-3 text-center font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {FAILED_LOGINS.map(entry => (
                    <tr key={entry.ip} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs">{entry.ip}</td>
                      <td className="px-5 py-3">
                        <span className="text-xs font-semibold bg-muted px-2 py-0.5 rounded">{entry.country}</span>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-bold text-red-400">{entry.attempts}</td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{entry.lastAttempt}</td>
                      <td className="px-5 py-3 text-center">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          entry.status === "blocked" ? "bg-red-500/10 text-red-400" : "bg-amber-500/10 text-amber-400"
                        }`}>{entry.status.toUpperCase()}</span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {entry.status !== "blocked" && (
                          <button className="text-xs font-semibold text-red-400 hover:text-red-300 transition-colors">Block IP</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {activeTab === "ips" && (
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold">Blocked IPs</CardTitle>
                <div className="flex items-center gap-2">
                  <input
                    value={newIp}
                    onChange={e => setNewIp(e.target.value)}
                    placeholder="Enter IP to block..."
                    className="bg-muted/50 text-xs px-3 py-1.5 rounded-md border border-border/50 w-40 focus:outline-none focus:border-primary/50 font-mono"
                  />
                  <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg hover:bg-red-500/20 transition-colors">
                    <Plus className="h-3.5 w-3.5" /> Block
                  </button>
                </div>
              </div>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">IP Address</th>
                    <th className="px-5 py-3 text-left font-semibold">Reason</th>
                    <th className="px-5 py-3 text-left font-semibold">Blocked At</th>
                    <th className="px-5 py-3 text-left font-semibold">Expires</th>
                    <th className="px-5 py-3 text-left font-semibold">Added By</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {BLOCKED_IPS.map(ip => (
                    <tr key={ip.ip} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs font-bold">{ip.ip}</td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{ip.reason}</td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{ip.blockedAt}</td>
                      <td className="px-5 py-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${ip.expires === "Permanent" ? "bg-red-500/10 text-red-400" : "bg-amber-500/10 text-amber-400"}`}>
                          {ip.expires}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{ip.addedBy}</td>
                      <td className="px-5 py-3 text-right">
                        <button className="p-1.5 hover:bg-red-500/10 rounded text-muted-foreground hover:text-red-400 transition-colors">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {activeTab === "sessions" && (
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Active Admin Sessions</CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">Admin</th>
                    <th className="px-5 py-3 text-left font-semibold">Role</th>
                    <th className="px-5 py-3 text-left font-semibold">IP</th>
                    <th className="px-5 py-3 text-left font-semibold">Device</th>
                    <th className="px-5 py-3 text-left font-semibold">Location</th>
                    <th className="px-5 py-3 text-left font-semibold">Since</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {ACTIVE_SESSIONS.map((s, i) => (
                    <tr key={i} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3 text-xs font-semibold">{s.user}</td>
                      <td className="px-5 py-3">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-destructive/10 text-destructive border border-destructive/20">{s.role}</span>
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{s.ip}</td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{s.device}</td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{s.location}</td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{s.since}</td>
                      <td className="px-5 py-3 text-right">
                        {i !== 0 && (
                          <button className="text-xs font-semibold text-red-400 hover:text-red-300 transition-colors">Terminate</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {activeTab === "rate" && (
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">API Rate Limits</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              {RATE_LIMITS.map(r => (
                <div key={r.endpoint} className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-muted/20">
                  <div className="flex-1">
                    <div className="text-xs font-mono font-semibold mb-1">{r.endpoint}</div>
                    <div className="flex items-center gap-4 text-[10px] text-muted-foreground">
                      <span>Limit: <strong className="text-foreground">{r.limit}</strong></span>
                      <span>Current: <strong className={r.status === "warning" ? "text-amber-400" : "text-emerald-400"}>{r.current}</strong></span>
                    </div>
                    <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${r.status === "warning" ? "bg-amber-400" : "bg-emerald-400"}`}
                        style={{ width: `${(parseInt(r.current) / parseInt(r.limit)) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="ml-4 flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${r.status === "warning" ? "bg-amber-500/10 text-amber-400" : "bg-emerald-500/10 text-emerald-400"}`}>
                      {r.status.toUpperCase()}
                    </span>
                    <button className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors">
                      <Activity className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
