import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useGetLoginHistory, useChangePassword } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/format";
import { Link } from "wouter";
import {
  Shield, Key, Smartphone, Mail, Globe, Monitor, Lock,
  CheckCircle2, AlertCircle, XCircle, Eye, EyeOff, ArrowRight
} from "lucide-react";

function SecurityScoreBar({ score }: { score: number }) {
  const color = score >= 80 ? "text-emerald-400" : score >= 50 ? "text-yellow-400" : "text-red-400";
  const label = score >= 80 ? "Excellent" : score >= 50 ? "Fair" : "Needs Improvement";
  return (
    <div className="flex items-center gap-4">
      <div className={`text-4xl font-black font-mono ${color}`}>{score}</div>
      <div className="flex-1">
        <Progress value={score} className="h-3 mb-1" />
        <div className="flex justify-between text-xs">
          <span className={`font-bold ${color}`}>{label}</span>
          <span className="text-muted-foreground">/ 100</span>
        </div>
      </div>
    </div>
  );
}

export default function SecurityPage() {
  const { toast } = useToast();
  const { data: history, isLoading: loadingHistory } = useGetLoginHistory();
  const changePassword = useChangePassword();

  const [oldPwd, setOldPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const loginHistory = (history as any)?.data ?? (Array.isArray(history) ? history : []);

  function handleChangePassword() {
    if (!oldPwd || !newPwd) { toast({ variant: "destructive", title: "Fill in all fields" }); return; }
    if (newPwd !== confirmPwd) { toast({ variant: "destructive", title: "Passwords don't match" }); return; }
    if (newPwd.length < 8) { toast({ variant: "destructive", title: "Password must be at least 8 characters" }); return; }
    changePassword.mutate({ data: { currentPassword: oldPwd, newPassword: newPwd } } as any, {
      onSuccess: () => {
        toast({ title: "Password updated", description: "Your password has been changed successfully." });
        setOldPwd(""); setNewPwd(""); setConfirmPwd("");
      },
      onError: (err: any) => toast({ variant: "destructive", title: "Failed", description: err?.data?.message }),
    });
  }

  const pwdStrength = newPwd.length === 0 ? 0 :
    newPwd.length < 6 ? 25 :
    newPwd.length < 8 ? 50 :
    /[A-Z]/.test(newPwd) && /[0-9]/.test(newPwd) && /[^A-Za-z0-9]/.test(newPwd) ? 100 : 75;
  const pwdStrengthLabel = ["", "Weak", "Fair", "Good", "Strong"][Math.ceil(pwdStrength / 25)] ?? "";
  const pwdStrengthColor = pwdStrength >= 75 ? "text-emerald-400" : pwdStrength >= 50 ? "text-yellow-400" : "text-red-400";

  const securityItems = [
    { label: "Email verified", done: true, action: null, desc: "Your email address is verified" },
    { label: "2FA enabled", done: false, action: "Enable 2FA", desc: "Add an extra layer of security with TOTP authenticator" },
    { label: "Phone verified", done: false, action: "Verify phone", desc: "Add your phone number for SMS alerts" },
    { label: "KYC completed", done: true, action: null, desc: "Identity verification is complete" },
    { label: "API keys secured", done: false, action: "Manage keys", desc: "Review and restrict your API key permissions", href: "/api-keys" },
  ];

  const score = Math.round((securityItems.filter(i => i.done).length / securityItems.length) * 100);

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 max-w-3xl">
        <div>
          <h1 className="text-xl font-black tracking-tight">Security Center</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Protect your account and manage security settings</p>
        </div>

        {/* Security Score */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" /> Security Score
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-5">
            <SecurityScoreBar score={score} />
            <div className="grid gap-3">
              {securityItems.map(({ label, done, action, desc, href }) => (
                <div key={label} className={`flex items-start justify-between p-4 rounded-xl border transition-colors ${done ? "bg-emerald-500/5 border-emerald-500/20" : "bg-muted/20 border-border/50"}`}>
                  <div className="flex items-start gap-3">
                    {done
                      ? <CheckCircle2 className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" />
                      : <AlertCircle className="h-5 w-5 text-yellow-400 mt-0.5 shrink-0" />}
                    <div>
                      <div className="font-bold text-sm">{label}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{desc}</div>
                    </div>
                  </div>
                  {!done && action && (
                    href
                      ? <Link href={href}><Button size="sm" variant="outline" className="h-7 text-xs gap-1 shrink-0">{action} <ArrowRight className="h-3 w-3" /></Button></Link>
                      : <Button size="sm" variant="outline" className="h-7 text-xs gap-1 shrink-0">{action} <ArrowRight className="h-3 w-3" /></Button>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Change Password */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Key className="h-4 w-4 text-primary" /> Change Password
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Current Password</Label>
              <div className="relative">
                <Input type={showOld ? "text" : "password"} value={oldPwd} onChange={(e) => setOldPwd(e.target.value)}
                  placeholder="Enter current password" className="h-10 bg-muted/40 border-border/50 pr-10" />
                <button onClick={() => setShowOld(!showOld)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showOld ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">New Password</Label>
              <div className="relative">
                <Input type={showNew ? "text" : "password"} value={newPwd} onChange={(e) => setNewPwd(e.target.value)}
                  placeholder="Enter new password" className="h-10 bg-muted/40 border-border/50 pr-10" />
                <button onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {newPwd && (
                <div className="space-y-1">
                  <Progress value={pwdStrength} className="h-1.5" />
                  <p className={`text-[10px] font-bold ${pwdStrengthColor}`}>{pwdStrengthLabel}</p>
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Confirm New Password</Label>
              <Input type="password" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)}
                placeholder="Confirm new password" className="h-10 bg-muted/40 border-border/50" />
              {confirmPwd && newPwd !== confirmPwd && (
                <p className="text-[10px] text-red-400 flex items-center gap-1"><XCircle className="h-3 w-3" /> Passwords don't match</p>
              )}
            </div>
            <Button className="font-bold" onClick={handleChangePassword} disabled={changePassword.isPending}>
              <Lock className="h-4 w-4 mr-2" />
              {changePassword.isPending ? "Updating..." : "Update Password"}
            </Button>
          </CardContent>
        </Card>

        {/* 2FA */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-primary" /> Two-Factor Authentication (2FA)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="font-bold text-sm">Authenticator App (TOTP)</div>
                <div className="text-xs text-muted-foreground mt-0.5">Google Authenticator, Authy, or any TOTP app</div>
              </div>
              <Badge variant="outline" className="text-red-400 border-red-400/30">Not enabled</Badge>
            </div>
            <Button variant="outline" className="gap-2 text-primary border-primary/30 hover:bg-primary/5">
              <Smartphone className="h-4 w-4" /> Set Up 2FA
            </Button>
          </CardContent>
        </Card>

        {/* Active Sessions */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Monitor className="h-4 w-4 text-primary" /> Active Sessions
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-3">
            {[
              { device: "Chrome · Windows 11", location: "New York, US", ip: "192.168.1.x", time: "Active now", current: true },
              { device: "Safari · iPhone 15", location: "New York, US", ip: "192.168.1.y", time: "2 hours ago", current: false },
            ].map((s) => (
              <div key={s.time} className={`flex items-start justify-between p-4 rounded-xl border ${s.current ? "bg-primary/5 border-primary/20" : "bg-muted/20 border-border/50"}`}>
                <div className="flex items-start gap-3">
                  <Monitor className={`h-5 w-5 mt-0.5 ${s.current ? "text-primary" : "text-muted-foreground"}`} />
                  <div>
                    <div className="font-bold text-sm flex items-center gap-2">
                      {s.device}
                      {s.current && <Badge className="text-[9px] bg-emerald-500/10 text-emerald-400 border-emerald-500/20">Current</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">{s.location} · {s.ip}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">{s.time}</div>
                  </div>
                </div>
                {!s.current && (
                  <Button size="sm" variant="ghost" className="h-7 text-xs text-red-400 hover:bg-red-400/10">Revoke</Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Login History */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Globe className="h-4 w-4 text-primary" /> Login History
            </CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[10px] text-muted-foreground border-b border-border/50 uppercase tracking-wider bg-muted/20">
                <tr>
                  <th className="px-5 py-3 text-left font-semibold">Status</th>
                  <th className="px-5 py-3 text-left font-semibold">IP Address</th>
                  <th className="px-5 py-3 text-left font-semibold">Device</th>
                  <th className="px-5 py-3 text-right font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {loadingHistory ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}><td colSpan={4} className="px-5 py-3"><div className="h-5 bg-muted/30 rounded animate-pulse w-full" /></td></tr>
                  ))
                ) : loginHistory.length === 0 ? (
                  <tr><td colSpan={4} className="py-8 text-center text-muted-foreground text-sm">No login history</td></tr>
                ) : loginHistory.slice(0, 10).map((entry: any) => (
                  <tr key={entry.id} className="hover:bg-muted/10 transition-colors">
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-1.5 text-xs">
                        {entry.success !== false
                          ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          : <XCircle className="h-3.5 w-3.5 text-red-400" />}
                        <span className={entry.success !== false ? "text-emerald-400 font-semibold" : "text-red-400 font-semibold"}>
                          {entry.success !== false ? "Success" : "Failed"}
                        </span>
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{entry.ipAddress ?? "—"}</td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">{entry.userAgent ? entry.userAgent.slice(0, 40) + "..." : "Web Browser"}</td>
                    <td className="px-5 py-3 text-right text-xs text-muted-foreground">{formatDate(entry.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
