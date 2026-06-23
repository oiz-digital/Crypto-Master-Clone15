import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Database, RefreshCw, AlertCircle, Info, AlertTriangle, Bug } from "lucide-react";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const LEVEL_COLORS: Record<string, string> = {
  info: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  warn: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  error: "bg-red-500/15 text-red-400 border-red-500/30",
  debug: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
};

const LEVEL_ICONS: Record<string, any> = {
  info: Info, warn: AlertTriangle, error: AlertCircle, debug: Bug,
};

export default function AdminBlockchainLogsPage() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [levelFilter, setLevelFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const fetch = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "200" });
      if (levelFilter) params.set("level", levelFilter);
      if (categoryFilter) params.set("category", categoryFilter);
      const res = await apiClient.get(`/api/v1/admin/blockchain/logs?${params}`);
      setLogs(res.data.logs ?? []);
    } catch { toast({ variant: "destructive", title: "Failed to load logs" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [levelFilter, categoryFilter]);

  return (
    <AdminLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Blockchain Logs</h1>
            <p className="text-sm text-muted-foreground">Deposit, withdrawal, node, and gas event logs</p>
          </div>
          <Button size="sm" variant="outline" onClick={fetch} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="flex gap-1">
            {["", "info", "warn", "error", "debug"].map(l => (
              <Button key={l} size="sm" variant={levelFilter === l ? "default" : "outline"}
                className="h-7 text-xs" onClick={() => setLevelFilter(l)}>
                {l || "All Levels"}
              </Button>
            ))}
          </div>
          <div className="flex gap-1">
            {["", "deposit", "withdrawal", "node", "gas", "sweep", "listing"].map(c => (
              <Button key={c} size="sm" variant={categoryFilter === c ? "secondary" : "outline"}
                className="h-7 text-xs" onClick={() => setCategoryFilter(c)}>
                {c || "All Categories"}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          {loading ? Array(8).fill(0).map((_, i) => <Card key={i} className="glass-card h-12 animate-pulse bg-muted/20" />) :
            logs.map(log => {
              const Icon = LEVEL_ICONS[log.level] ?? Info;
              return (
                <Card key={log.id} className="glass-card">
                  <CardContent className="p-3 flex items-start gap-3">
                    <Icon className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${
                      log.level === "error" ? "text-red-400" : log.level === "warn" ? "text-yellow-400" : "text-blue-400"
                    }`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <Badge variant="outline" className={`text-[9px] ${LEVEL_COLORS[log.level] ?? "bg-muted"}`}>{log.level}</Badge>
                        <Badge variant="outline" className="text-[9px]">{log.category}</Badge>
                        <span className="text-[10px] text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-xs">{log.message}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          {!loading && logs.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Database className="h-8 w-8 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No logs found</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
