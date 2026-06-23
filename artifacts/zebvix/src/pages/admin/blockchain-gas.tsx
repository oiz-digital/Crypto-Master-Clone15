import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Zap, RefreshCw, AlertCircle, Activity } from "lucide-react";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function AdminBlockchainGasPage() {
  const { toast } = useToast();
  const [gasSettings, setGasSettings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get("/api/v1/admin/blockchain/gas");
      setGasSettings(res.data.gasSettings ?? []);
    } catch { toast({ variant: "destructive", title: "Failed to load gas settings" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  return (
    <AdminLayout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Gas Monitor</h1>
            <p className="text-sm text-muted-foreground">Per-network gas price settings and alerts</p>
          </div>
          <Button size="sm" variant="outline" onClick={fetch} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>

        {gasSettings.length === 0 && !loading ? (
          <div className="text-center py-12 text-muted-foreground">
            <Zap className="h-8 w-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No gas settings configured. Add networks and their gas configuration will appear here.</p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {loading ? Array(4).fill(0).map((_, i) => <Card key={i} className="glass-card h-24 animate-pulse bg-muted/20" />) :
              gasSettings.map(g => (
                <Card key={g.id} className="glass-card">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                          <Zap className="h-4 w-4 text-yellow-400" />
                        </div>
                        <div>
                          <p className="font-bold text-sm">{g.networkName}</p>
                          <Badge variant="outline" className={`text-[9px] ${g.nodeStatus === "online" ? "text-emerald-400 border-emerald-500/30" : "text-red-400 border-red-500/30"}`}>
                            {g.nodeStatus}
                          </Badge>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px]">{g.mode}</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
                      <div className="flex justify-between"><span className="text-muted-foreground">Gas Price</span><span className="font-mono">{g.gasPrice ?? "auto"}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Gas Limit</span><span className="font-mono">{g.gasLimit?.toLocaleString()}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Multiplier</span><span className="font-mono">{g.gasMultiplier}x</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Alert Threshold</span><span className="font-mono">{g.lowBalanceAlertThreshold}</span></div>
                    </div>
                    {g.alertEnabled && (
                      <div className="mt-2 flex items-center gap-1 text-[10px] text-yellow-400">
                        <AlertCircle className="h-2.5 w-2.5" />Alerts enabled
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
