import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  ArrowUpRight, RefreshCw, History, Search, BookOpen,
  AlertCircle, CheckCircle2, ExternalLink, XCircle
} from "lucide-react";
import { useState, useEffect } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/format";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  security_check: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  admin_review: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  approved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  processing: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  completed: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  rejected: "bg-red-500/15 text-red-400 border-red-500/30",
  cancelled: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
  failed: "bg-red-500/15 text-red-400 border-red-500/30",
};

export default function WithdrawPage() {
  const { toast } = useToast();
  const [coins, setCoins] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [addressBook, setAddressBook] = useState<any[]>([]);
  const [walletBalances, setWalletBalances] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<"withdraw" | "history">("withdraw");
  const [loadingCoins, setLoadingCoins] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [selectedCoin, setSelectedCoin] = useState<any>(null);
  const [selectedNetwork, setSelectedNetwork] = useState<any>(null);
  const [amount, setAmount] = useState("");
  const [address, setAddress] = useState("");
  const [tag, setTag] = useState("");
  const [saveAddress, setSaveAddress] = useState(false);
  const [addressLabel, setAddressLabel] = useState("");
  const [coinSearch, setCoinSearch] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [cr, br, ab] = await Promise.all([
          apiClient.get("/api/v1/coins"),
          apiClient.get("/api/v1/wallet/balances"),
          apiClient.get("/api/v1/address"),
        ]);
        const active = (cr.data.coins ?? []).filter((c: any) => c.isActive !== false && c.isWithdrawalEnabled !== false);
        setCoins(active);
        if (active.length > 0) loadCoinWithNetworks(active[0]);

        // Build balance map
        const balMap: Record<string, string> = {};
        for (const w of br.data.balances ?? []) balMap[w.coin] = w.available ?? "0";
        setWalletBalances(balMap);

        setAddressBook(ab.data.addresses ?? []);
      } catch {}
      finally { setLoadingCoins(false); }
    })();
  }, []);

  const loadCoinWithNetworks = async (coin: any) => {
    if (coin.networks) { setSelectedCoin(coin); setSelectedNetwork(null); setAmount(""); setAddress(""); setTag(""); return; }
    try {
      const res = await apiClient.get(`/api/v1/coins/${coin.symbol}`);
      setSelectedCoin(res.data.coin);
      setSelectedNetwork(null); setAmount(""); setAddress(""); setTag("");
    } catch { setSelectedCoin(coin); }
  };

  const loadHistory = async () => {
    try {
      const res = await apiClient.get("/api/v1/withdraw/history?limit=30");
      setHistory(res.data.withdrawals ?? []);
    } catch {}
  };

  const selectFromAddressBook = (entry: any) => {
    setAddress(entry.address);
    if (entry.tag) setTag(entry.tag);
  };

  const available = parseFloat(walletBalances[selectedCoin?.symbol] ?? "0");
  const fee = parseFloat(selectedNetwork?.withdrawalFee ?? "0");
  const netAmount = parseFloat(amount || "0") - (selectedNetwork?.withdrawalFeeType === "percent" ? parseFloat(amount || "0") * fee / 100 : fee);

  const submit = async () => {
    if (!selectedCoin || !selectedNetwork || !amount || !address) {
      toast({ variant: "destructive", title: "Please fill all required fields" });
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.post("/api/v1/withdraw/request", {
        coin: selectedCoin.symbol,
        network: selectedNetwork.networkSlug,
        amount,
        toAddress: address,
        tag: tag || undefined,
        saveToAddressBook: saveAddress,
        addressLabel: saveAddress ? addressLabel : undefined,
      });
      toast({ title: "Withdrawal submitted", description: "Your withdrawal is being processed" });
      setAmount(""); setAddress(""); setTag(""); setSaveAddress(false); setAddressLabel("");
      setTab("history"); loadHistory();
    } catch (e: any) {
      toast({ variant: "destructive", title: e.response?.data?.error ?? "Withdrawal failed" });
    } finally { setSubmitting(false); }
  };

  const cancel = async (id: string) => {
    try {
      await apiClient.post(`/api/v1/withdraw/${id}/cancel`);
      toast({ title: "Withdrawal cancelled" });
      loadHistory();
    } catch (e: any) {
      toast({ variant: "destructive", title: e.response?.data?.error ?? "Cannot cancel" });
    }
  };

  const filteredCoins = coins.filter(c =>
    c.symbol?.toLowerCase().includes(coinSearch.toLowerCase()) ||
    c.name?.toLowerCase().includes(coinSearch.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto p-4 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-orange-500/10 flex items-center justify-center">
            <ArrowUpRight className="h-4.5 w-4.5 text-orange-400" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight">Withdraw</h1>
            <p className="text-xs text-muted-foreground">Send crypto from your Zebvix wallet</p>
          </div>
          <div className="ml-auto flex items-center gap-1">
            {["withdraw", "history"].map(t => (
              <Button key={t} size="sm" variant={tab === t ? "default" : "ghost"} className="h-7 text-xs"
                onClick={() => { setTab(t as any); if (t === "history") loadHistory(); }}>
                {t === "history" ? <><History className="h-3 w-3 mr-1" />History</> : <><ArrowUpRight className="h-3 w-3 mr-1" />Withdraw</>}
              </Button>
            ))}
          </div>
        </div>

        {tab === "withdraw" ? (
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
              <CardContent className="p-2 max-h-64 overflow-y-auto">
                {filteredCoins.map(c => (
                  <button key={c.symbol} onClick={() => loadCoinWithNetworks(c)}
                    className={`w-full flex items-center justify-between p-2 rounded-lg transition-colors text-left ${selectedCoin?.symbol === c.symbol ? "bg-primary/10 border border-primary/20" : "hover:bg-muted/40"}`}>
                    <div className="flex items-center gap-2">
                      {c.logoUrl ? <img src={c.logoUrl} alt={c.symbol} className="h-6 w-6 rounded-full" />
                        : <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center text-[9px] font-bold">{c.symbol?.slice(0, 2)}</div>}
                      <div>
                        <p className="text-xs font-bold">{c.symbol}</p>
                        <p className="text-[10px] text-muted-foreground">{c.name}</p>
                      </div>
                    </div>
                    <p className="text-xs font-mono text-muted-foreground">{parseFloat(walletBalances[c.symbol] ?? "0").toFixed(4)}</p>
                  </button>
                ))}
              </CardContent>
            </Card>

            {/* Form */}
            <div className="space-y-3">
              {selectedCoin && (
                <Card className="glass-card">
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-sm">Network</CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 space-y-1.5">
                    {(selectedCoin?.networks ?? []).filter((n: any) => n.isWithdrawalEnabled).map((net: any) => (
                      <button key={net.coinNetworkId ?? net.networkSlug} onClick={() => setSelectedNetwork(net)}
                        className={`w-full flex items-center justify-between p-2 rounded-lg transition-colors text-left ${
                          selectedNetwork?.networkSlug === net.networkSlug ? "bg-primary/10 border border-primary/20" : "hover:bg-muted/40 border border-transparent"}`}>
                        <div>
                          <p className="text-xs font-semibold">{net.networkName}</p>
                          <p className="text-[10px] text-muted-foreground">Fee: {parseFloat(net.withdrawalFee ?? "0").toFixed(6)} {selectedCoin.symbol} · Min: {parseFloat(net.withdrawalMinAmount ?? "0").toFixed(6)}</p>
                        </div>
                      </button>
                    ))}
                  </CardContent>
                </Card>
              )}

              {selectedNetwork && (
                <Card className="glass-card">
                  <CardContent className="p-4 space-y-3">
                    {/* Address */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <Label className="text-xs">Withdrawal Address</Label>
                        {addressBook.length > 0 && (
                          <div className="relative group">
                            <Button size="sm" variant="ghost" className="h-6 text-[10px]">
                              <BookOpen className="h-3 w-3 mr-1" />Address Book
                            </Button>
                            <div className="absolute right-0 top-6 z-10 bg-card border border-border rounded-lg shadow-lg min-w-[200px] max-h-40 overflow-y-auto hidden group-hover:block">
                              {addressBook.map(e => (
                                <button key={e.id} onClick={() => selectFromAddressBook(e)}
                                  className="w-full flex flex-col p-2.5 hover:bg-muted/40 text-left border-b border-border/30 last:border-0">
                                  <span className="text-xs font-semibold">{e.label}</span>
                                  <span className="text-[10px] text-muted-foreground font-mono truncate">{e.address}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      <Input className="h-8 text-xs font-mono" placeholder="Enter withdrawal address…" value={address} onChange={e => setAddress(e.target.value)} />
                    </div>

                    {/* Tag (XRP, TON, etc.) */}
                    {selectedNetwork?.tagRequired && (
                      <div>
                        <Label className="text-xs mb-1 block">{selectedNetwork.tagName ?? "Memo / Tag"} <span className="text-red-400">(required)</span></Label>
                        <Input className="h-8 text-xs" placeholder="Enter tag…" value={tag} onChange={e => setTag(e.target.value)} />
                      </div>
                    )}

                    {/* Amount */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <Label className="text-xs">Amount</Label>
                        <span className="text-[10px] text-muted-foreground">Available: <span className="font-mono font-semibold">{available.toFixed(6)} {selectedCoin?.symbol}</span></span>
                      </div>
                      <div className="flex gap-1.5">
                        <Input className="h-8 text-xs font-mono flex-1" type="number" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} />
                        <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setAmount((available - fee).toFixed(8))}>MAX</Button>
                      </div>
                    </div>

                    {/* Fee summary */}
                    {amount && parseFloat(amount) > 0 && (
                      <div className="p-2.5 rounded-lg bg-muted/30 border border-border/30 text-[10px] space-y-1">
                        <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-mono">{parseFloat(amount).toFixed(6)} {selectedCoin?.symbol}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Network Fee</span><span className="font-mono">{fee.toFixed(6)} {selectedCoin?.symbol}</span></div>
                        <div className="flex justify-between font-semibold border-t border-border/30 pt-1 mt-1"><span>You'll receive</span><span className="font-mono text-emerald-400">{Math.max(0, netAmount).toFixed(6)} {selectedCoin?.symbol}</span></div>
                      </div>
                    )}

                    {/* Save address */}
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 text-xs cursor-pointer">
                        <Switch checked={saveAddress} onCheckedChange={setSaveAddress} />
                        Save address to address book
                      </label>
                      {saveAddress && (
                        <Input className="h-7 text-xs" placeholder="Address label…" value={addressLabel} onChange={e => setAddressLabel(e.target.value)} />
                      )}
                    </div>

                    <Button className="w-full h-9" onClick={submit} disabled={submitting || !amount || !address}>
                      {submitting ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <ArrowUpRight className="h-4 w-4 mr-2" />}
                      Submit Withdrawal
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        ) : (
          /* History */
          <Card className="glass-card">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Withdrawal History</CardTitle>
                <Button size="sm" variant="ghost" className="h-7" onClick={loadHistory}>
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {history.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <History className="h-6 w-6 mx-auto mb-2 opacity-30" />
                  <p className="text-xs">No withdrawal history yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {history.map(w => (
                    <div key={w.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/20 border border-border/30">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{parseFloat(w.amount ?? "0").toFixed(6)} {w.coin}</span>
                          <Badge variant="outline" className={`text-[9px] ${STATUS_COLORS[w.status] ?? "bg-muted"}`}>{w.status}</Badge>
                        </div>
                        <p className="text-[10px] text-muted-foreground">{w.network} · → {w.toAddress?.slice(0, 20)}… · {formatDate(w.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {w.txHash && <Button size="sm" variant="ghost" className="h-7 w-7 p-0"><ExternalLink className="h-3.5 w-3.5" /></Button>}
                        {["pending", "security_check"].includes(w.status) && (
                          <Button size="sm" variant="ghost" className="h-7 text-xs text-red-400" onClick={() => cancel(w.id)}>
                            <XCircle className="h-3 w-3 mr-1" />Cancel
                          </Button>
                        )}
                      </div>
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
