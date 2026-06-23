import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Globe, Server, Coins, ArrowDownLeft, ArrowUpRight, Clock,
  AlertCircle, CheckCircle2, Activity, Zap, Shield, Network,
  BarChart3, RefreshCw, TrendingUp, Database, Link2, Eye
} from "lucide-react";
import { Link } from "wouter";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

function StatCard({ title, value, sub, icon: Icon, color = "", accent = false, loading = false }: any) {
  return (
    <Card className={`glass-card overflow-hidden ${accent ? "border-primary/30" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{title}</p>
          <div className={`h-7 w-7 rounded-md flex items-center justify-center shrink-0 ${color || "bg-muted text-muted-foreground"}`}>
            <Icon className="h-3.5 w-3.5" />
          </div>
        </div>
        {loading ? <Skeleton className="h-7 w-20" /> : (
          <div className={`text-xl font-black tracking-tight ${accent ? "text-primary" : ""}`}>{value ?? 0}</div>
        )}
        {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    online: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    offline: "bg-red-500/15 text-red-400 border-red-500/30",
    degraded: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
    unknown: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
    maintenance: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  };
  return (
    <Badge variant="outline" className={`text-[10px] ${map[status] ?? "bg-muted"}`}>
      {status}
    </Badge>
  );
}

export default function AdminBlockchainPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<any>(null);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get("/api/v1/admin/blockchain/dashboard");
      setDashboard(res.data);
    } catch {
      toast({ variant: "destructive", title: "Failed to load blockchain dashboard" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDashboard(); }, []);

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Blockchain Control Center</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Multi-chain gateway, deposit & withdrawal engine, treasury</p>
          </div>
          <Button size="sm" variant="outline" onClick={fetchDashboard} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />Refresh
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard title="Active Networks" value={dashboard?.networks?.active} icon={Globe}
            color="bg-blue-500/15 text-blue-400" loading={loading} />
          <StatCard title="Pending Deposits" value={dashboard?.deposits?.pending} icon={ArrowDownLeft}
            color="bg-emerald-500/15 text-emerald-400" loading={loading}
            sub={`${dashboard?.deposits?.confirming ?? 0} confirming`} />
          <StatCard title="Pending Withdrawals" value={dashboard?.withdrawals?.pending} icon={ArrowUpRight}
            color="bg-orange-500/15 text-orange-400" loading={loading}
            sub={`${dashboard?.withdrawals?.adminReview ?? 0} need review`} />
          <StatCard title="Unconfirmed TXs" value={dashboard?.pendingConfirmations} icon={Clock}
            color="bg-yellow-500/15 text-yellow-400" loading={loading} />
          <StatCard title="Manual Review" value={dashboard?.deposits?.manualReview} icon={AlertCircle}
            color="bg-red-500/15 text-red-400" loading={loading} />
          <StatCard title="Processing" value={dashboard?.withdrawals?.processing} icon={Activity}
            color="bg-purple-500/15 text-purple-400" loading={loading} />
          <StatCard title="Pending Listings" value={dashboard?.pendingListings} icon={Coins}
            color="bg-cyan-500/15 text-cyan-400" loading={loading} />
          <StatCard title="Adapters" value={dashboard?.registeredAdapters?.length} icon={Network}
            color="bg-indigo-500/15 text-indigo-400" loading={loading} />
        </div>

        {/* Quick nav */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          {[
            { href: "/admin/blockchain/networks", icon: Globe, label: "Networks" },
            { href: "/admin/blockchain/nodes", icon: Server, label: "Nodes" },
            { href: "/admin/blockchain/deposits", icon: ArrowDownLeft, label: "Deposits" },
            { href: "/admin/blockchain/withdrawals", icon: ArrowUpRight, label: "Withdrawals" },
            { href: "/admin/blockchain/treasury", icon: Shield, label: "Treasury" },
            { href: "/admin/blockchain/coins", icon: Coins, label: "Coins" },
            { href: "/admin/blockchain/listings", icon: TrendingUp, label: "Listings" },
            { href: "/admin/blockchain/gas", icon: Zap, label: "Gas Monitor" },
            { href: "/admin/blockchain/logs", icon: Database, label: "Logs" },
            { href: "/admin/blockchain/confirmations", icon: CheckCircle2, label: "Confirmations" },
          ].map((item) => (
            <Link key={item.href} href={item.href}>
              <Card className="glass-card cursor-pointer hover:border-primary/40 transition-colors">
                <CardContent className="p-3 flex items-center gap-2.5">
                  <item.icon className="h-4 w-4 text-primary" />
                  <span className="text-xs font-semibold">{item.label}</span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Recent Errors */}
        {(dashboard?.recentErrors?.length ?? 0) > 0 && (
          <Card className="glass-card border-red-500/20">
            <CardHeader className="p-4 pb-0">
              <CardTitle className="text-sm font-bold text-red-400 flex items-center gap-2">
                <AlertCircle className="h-4 w-4" /> Recent Errors
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2">
              {dashboard.recentErrors.map((log: any) => (
                <div key={log.id} className="flex items-start gap-2 p-2 rounded-lg bg-red-500/5 border border-red-500/10">
                  <AlertCircle className="h-3.5 w-3.5 text-red-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-red-300 truncate">{log.message}</p>
                    <p className="text-[10px] text-muted-foreground">{log.category} · {new Date(log.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Treasury overview */}
        {(dashboard?.treasury?.length ?? 0) > 0 && (
          <Card className="glass-card">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold">Treasury Wallets</CardTitle>
                <Link href="/admin/blockchain/treasury">
                  <Button size="sm" variant="ghost" className="text-xs h-7"><Eye className="h-3 w-3 mr-1" />View All</Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="divide-y divide-border/50">
                {dashboard.treasury.slice(0, 5).map((w: any) => (
                  <div key={w.id} className="py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`h-6 w-6 rounded text-[9px] font-bold flex items-center justify-center ${
                        w.walletType === "hot" ? "bg-orange-500/15 text-orange-400" :
                        w.walletType === "cold" ? "bg-blue-500/15 text-blue-400" :
                        "bg-purple-500/15 text-purple-400"
                      }`}>{w.walletType[0].toUpperCase()}</div>
                      <div>
                        <p className="text-xs font-semibold">{w.label}</p>
                        <p className="text-[10px] text-muted-foreground font-mono truncate max-w-[140px]">{w.address}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-mono font-semibold">{parseFloat(w.currentBalance ?? "0").toFixed(6)}</p>
                      <Badge variant="outline" className="text-[9px]">{w.walletType}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Registered adapters */}
        {(dashboard?.registeredAdapters?.length ?? 0) > 0 && (
          <Card className="glass-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-bold">Registered Blockchain Adapters</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="flex flex-wrap gap-1.5">
                {dashboard.registeredAdapters.map((slug: string) => (
                  <Badge key={slug} variant="outline" className="text-[10px] bg-primary/5 border-primary/20 text-primary">
                    <CheckCircle2 className="h-2.5 w-2.5 mr-1" />{slug}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
