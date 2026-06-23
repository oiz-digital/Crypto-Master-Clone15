import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowDownLeft, Copy, RefreshCw, Clock, CheckCircle2,
  AlertCircle, QrCode, ExternalLink, ChevronDown, Search, History
} from "lucide-react";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/format";
import { Input } from "@/components/ui/input";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  confirming: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  credited: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  failed: "bg-red-500/15 text-red-400 border-red-500/30",
  cancelled: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
  manual_review: "bg-orange-500/15 text-orange-400 border-orange-500/30",
};

export default function DepositPage() {
  const { toast } = useToast();
  const [coins, setCoins] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loadingCoins, setLoadingCoins] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [loadingAddress, setLoadingAddress] = useState(false);
  const [selectedCoin, setSelectedCoin] = useState<any>(null);
  const [selectedNetwork, setSelectedNetwork] = useState<any>(null);
  const [addressInfo, setAddressInfo] = useState<any>(null);
  const [tab, setTab] = useState<"deposit" | "history">("deposit");
  const [coinSearch, setCoinSearch] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get("/api/v1/coins");
        const activeCoinData = (res.data.coins ?? []).filter((c: any) => c.isActive !== false && c.isDepositEnabled !== false);
        setCoins(activeCoinData);
        if (activeCoinData.length > 0) selectCoin(activeCoinData[0]);
      } catch { toast({ variant: "destructive", title: "Failed to load coins" }); }
      finally { setLoadingCoins(false); }
    })();
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await apiClient.get("/api/v1/deposit/history?limit=20");
      setHistory(res.data.deposits ?? []);
    } catch {}
    finally { setLoadingHistory(false); }
  };

  const selectCoin = async (coin: any) => {
    setSelectedCoin(coin);
    setSelectedNetwork(null);
    setAddressInfo(null);
    if (coin?.networks?.length > 0) {
      const net = coin.networks.find((n: any) => n.isDepositEnabled && n.nodeStatus !== "maintenance") ?? coin.networks[0];
      selectNetwork(coin, net);
    } else {
      // Fetch full coin details with networks
      try {
        const res = await apiClient.get(`/api/v1/coins/${coin.symbol}`);
        const fullCoin = res.data.coin;
        setSelectedCoin(fullCoin);
        const nets = fullCoin.networks ?? [];
        const net = nets.find((n: any) => n.isDepositEnabled) ?? nets[0];
        if (net) selectNetwork(fullCoin, net);
      } catch {}
    }
  };

  const selectNetwork = async (coin: any, network: any) => {
    setSelectedNetwork(network);
    setAddressInfo(null);
    setLoadingAddress(true);
    try {
      const res = await apiClient.get(`/api/v1/deposit/address/${coin.symbol}/${network.networkSlug}`);
      setAddressInfo(res.data);
    } catch (e: any) {
      toast({ variant: "destructive", title: e.response?.data?.error ?? "Failed to get deposit address" });
    } finally { setLoadingAddress(false); }
  };

  const copyAddress = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard" });
  };

  const filteredCoins = coins.filter(c =>
    c.symbol?.toLowerCase().includes(coinSearch.toLowerCase()) ||
    c.name?.toLowerCase().includes(coinSearch.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto p-4 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-emerald-500/10 flex items-center justify-center">
            <ArrowDownLeft className="h-4.5 w-4.5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight">Deposit</h1>
            <p className="text-xs text-muted-foreground">Send crypto to your Zebvix wallet</p>
          </div>
          <div className="ml-auto flex items-center gap-1">
            {["deposit", "history"].map(t => (
              <Button key={t} size="sm" variant={tab === t ? "default" : "ghost"} className="h-7 text-xs capitalize"
                onClick={() => { setTab(t as any); if (t === "history") loadHistory(); }}>
                {t === "history" ? <><History className="h-3 w-3 mr-1" />History</> : <><ArrowDownLeft className="h-3 w-3 mr-1" />Deposit</>}
              </Button>
            ))}
          </div>
        </div>

        {tab === "deposit" ? (
          <div className="grid md:grid-cols-2 gap-4">
            {/* Coin selector */}
            <Card className="glass-card">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm">Select Coin</CardTitle>
                <div className="relative mt-2">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input className="h-7 pl-7 text-xs" placeholder="Search…" value={coinSearch} onChange={e => setCoinSearch(e.target.value)} />
                </div>
              </CardHeader>
              <CardContent className="p-2 max-h-72 overflow-y-auto">
                {loadingCoins ? Array(5).fill(0).map((_, i) => <div key={i} className="h-10 rounded-lg bg-muted/20 animate-pulse mb-1" />) :
                  filteredCoins.map(c => (
                    <button key={c.symbol} onClick={() => selectCoin(c)}
                      className={`w-full flex items-center gap-2.5 p-2 rounded-lg transition-colors text-left ${selectedCoin?.symbol === c.symbol ? "bg-primary/10 border border-primary/20" : "hover:bg-muted/40"}`}>
                      {c.logoUrl ? <img src={c.logoUrl} alt={c.symbol} className="h-7 w-7 rounded-full" />
                        : <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold">{c.symbol?.slice(0, 2)}</div>}
                      <div>
                        <p className="text-xs font-bold">{c.symbol}</p>
                        <p className="text-[10px] text-muted-foreground">{c.name}</p>
                      </div>
                    </button>
                  ))}
              </CardContent>
            </Card>

            {/* Network + address */}
            <div className="space-y-3">
              {selectedCoin && (
                <Card className="glass-card">
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-sm">Select Network</CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 space-y-1.5">
                    {(selectedCoin?.networks ?? []).length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-4">No networks available for {selectedCoin.symbol}</p>
                    ) : (selectedCoin.networks ?? []).map((net: any) => (
                      <button key={net.coinNetworkId ?? net.networkSlug} onClick={() => selectNetwork(selectedCoin, net)}
                        disabled={!net.isDepositEnabled || net.isMaintenanceMode}
                        className={`w-full flex items-center justify-between p-2.5 rounded-lg transition-colors text-left disabled:opacity-50 disabled:cursor-not-allowed ${
                          selectedNetwork?.networkSlug === net.networkSlug ? "bg-primary/10 border border-primary/20" : "hover:bg-muted/40 border border-transparent"}`}>
                        <div>
                          <p className="text-xs font-semibold">{net.networkName}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {net.requiredConfirmations ?? 12} confirmations · Fee: {parseFloat(net.depositFee ?? "0").toFixed(net.decimals > 8 ? 8 : net.decimals)} {selectedCoin.symbol}
                          </p>
                        </div>
                        {net.isMaintenanceMode && <Badge variant="outline" className="text-[9px] text-blue-400 border-blue-500/30">Maintenance</Badge>}
                        {!net.isDepositEnabled && !net.isMaintenanceMode && <Badge variant="outline" className="text-[9px] text-red-400 border-red-500/30">Disabled</Badge>}
                      </button>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Address display */}
              {selectedNetwork && (
                <Card className="glass-card">
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-sm">Deposit Address</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-3">
                    {loadingAddress ? (
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-10 w-full" />
                      </div>
                    ) : addressInfo ? (
                      <>
                        <div>
                          <p className="text-[10px] text-muted-foreground mb-1">{selectedCoin?.symbol} address on {addressInfo.network?.name}</p>
                          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/40 border border-border/50">
                            <p className="text-xs font-mono flex-1 break-all">{addressInfo.address}</p>
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0 shrink-0" onClick={() => copyAddress(addressInfo.address)}>
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>

                        {addressInfo.tag && (
                          <div>
                            <p className="text-[10px] text-muted-foreground mb-1">{addressInfo.network?.tagName ?? "Memo / Tag"} (required)</p>
                            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-orange-500/5 border border-orange-500/20">
                              <p className="text-xs font-mono flex-1">{addressInfo.tag}</p>
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => copyAddress(addressInfo.tag)}>
                                <Copy className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        )}

                        <div className="p-3 rounded-lg bg-blue-500/5 border border-blue-500/10 space-y-1">
                          <div className="flex items-center gap-1.5 text-[10px] text-blue-400">
                            <AlertCircle className="h-3 w-3" />
                            <span className="font-semibold">Important</span>
                          </div>
                          <ul className="text-[10px] text-muted-foreground space-y-0.5">
                            <li>• Only send {selectedCoin?.symbol} via {addressInfo.network?.name}</li>
                            <li>• Minimum deposit: {parseFloat(addressInfo.coinNetwork?.depositMinAmount ?? "0").toFixed(6)} {selectedCoin?.symbol}</li>
                            <li>• {addressInfo.network?.requiredConfirmations ?? 12} confirmations required</li>
                            {addressInfo.network?.tagRequired && <li className="text-orange-400">• Tag / Memo is required or funds will be lost</li>}
                          </ul>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-muted-foreground text-center py-4">Select a network to generate deposit address</p>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        ) : (
          /* History tab */
          <Card className="glass-card">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Deposit History</CardTitle>
                <Button size="sm" variant="ghost" className="h-7" onClick={loadHistory} disabled={loadingHistory}>
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingHistory ? "animate-spin" : ""}`} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {loadingHistory ? Array(4).fill(0).map((_, i) => <div key={i} className="h-14 rounded-lg bg-muted/20 animate-pulse mb-2" />) :
                history.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <History className="h-6 w-6 mx-auto mb-2 opacity-30" />
                    <p className="text-xs">No deposit history yet</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {history.map(d => (
                      <div key={d.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/20 border border-border/30">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm">{parseFloat(d.amount ?? "0").toFixed(6)} {d.coin}</span>
                            <Badge variant="outline" className={`text-[9px] ${STATUS_COLORS[d.status] ?? "bg-muted"}`}>{d.status}</Badge>
                          </div>
                          <p className="text-[10px] text-muted-foreground">{d.network} · {d.confirmations}/{d.requiredConfirmations} confirms · {formatDate(d.createdAt)}</p>
                        </div>
                        {d.txHash && (
                          <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
