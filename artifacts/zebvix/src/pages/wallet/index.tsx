import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useGetWalletBalances, useListWalletTransactions, useWalletTransfer } from "@workspace/api-client-react";
import { formatPrice, formatDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from "@/components/ui/dialog";
import {
  Wallet, ArrowDownLeft, ArrowUpRight, RefreshCw, Copy,
  CheckCircle2, Clock, XCircle, Search, QrCode, BookOpen,
  Plus, ExternalLink
} from "lucide-react";

type ModalType = "deposit" | "withdraw" | "transfer" | null;

function statusIcon(status: string) {
  if (status === "completed" || status === "approved") return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />;
  if (status === "pending") return <Clock className="h-3.5 w-3.5 text-yellow-400" />;
  return <XCircle className="h-3.5 w-3.5 text-red-400" />;
}

export default function WalletPage() {
  const { toast } = useToast();
  const { data: wallet, isLoading: loadingWallet } = useGetWalletBalances();
  const { data: txData, isLoading: loadingTx } = useListWalletTransactions(undefined);
  const transfer = useWalletTransfer();

  const [modal, setModal] = useState<ModalType>(null);
  const [selectedCoin, setSelectedCoin] = useState("BTC");
  const [amount, setAmount] = useState("");
  const [address, setAddress] = useState("");
  const [searchCoin, setSearchCoin] = useState("");
  const [walletTab, setWalletTab] = useState<"spot" | "funding">("spot");
  const [txTab, setTxTab] = useState<"all" | "deposit" | "withdraw" | "transfer">("all");

  const spotBalances = (wallet as any)?.spot ?? [];
  const totalUsdtValue = parseFloat((wallet as any)?.totalUsdtValue ?? "0");
  const allTxs = (txData as any)?.data ?? (Array.isArray(txData) ? txData : []);

  const filteredBalances = spotBalances.filter((b: any) =>
    (b.coin ?? "").toLowerCase().includes(searchCoin.toLowerCase())
  );
  const filteredTxs = txTab === "all" ? allTxs : allTxs.filter((t: any) => t.type === txTab);

  const MOCK_DEPOSIT_ADDRESS = "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh";

  function handleTransfer() {
    if (!amount || parseFloat(amount) <= 0) {
      toast({ variant: "destructive", title: "Enter a valid amount" });
      return;
    }
    transfer.mutate({ data: { coin: selectedCoin, amount: parseFloat(amount), type: "spot_to_funding" } } as any, {
      onSuccess: () => { toast({ title: "Transfer successful" }); setModal(null); setAmount(""); },
      onError: (err: any) => { toast({ variant: "destructive", title: "Transfer failed", description: err?.data?.message }); },
    });
  }

  const selectedBalance = spotBalances.find((b: any) => b.coin === selectedCoin);

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Wallets</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Manage your assets, deposits and withdrawals</p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs font-bold" onClick={() => setModal("deposit")}>
              <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-400" /> Deposit
            </Button>
            <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs font-bold" onClick={() => setModal("withdraw")}>
              <ArrowUpRight className="h-3.5 w-3.5 text-red-400" /> Withdraw
            </Button>
            <Button size="sm" className="h-8 gap-1.5 text-xs font-bold" onClick={() => setModal("transfer")}>
              <RefreshCw className="h-3.5 w-3.5" /> Transfer
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="glass-card md:col-span-2">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Total Balance</p>
              {loadingWallet ? <Skeleton className="h-9 w-40" /> : (
                <>
                  <div className="text-3xl font-black tracking-tight">${formatPrice(totalUsdtValue)}</div>
                  <p className="text-xs text-muted-foreground mt-1">Across {spotBalances.length} assets</p>
                </>
              )}
            </CardContent>
          </Card>
          {[
            { label: "Available", value: totalUsdtValue, icon: Wallet },
            { label: "In Orders", value: 0, icon: Clock },
          ].map(({ label, value, icon: Icon }) => (
            <Card key={label} className="glass-card">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                {loadingWallet ? <Skeleton className="h-7 w-24" /> : (
                  <div className="text-2xl font-black tracking-tight">${formatPrice(value)}</div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Wallet Type Tabs */}
        <div className="flex gap-2 border-b border-border/50">
          {[
            { key: "spot", label: "Spot Wallet" },
            { key: "funding", label: "Funding Wallet" },
          ].map(({ key, label }) => (
            <button key={key} onClick={() => setWalletTab(key as "spot" | "funding")}
              className={`pb-3 px-1 text-sm font-bold border-b-2 transition-all ${
                walletTab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}>
              {label}
            </button>
          ))}
        </div>

        {walletTab === "funding" ? (
          <Card className="glass-card">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <RefreshCw className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="text-base font-bold mb-1">Funding Wallet</p>
              <p className="text-sm text-muted-foreground mb-4">Transfer from Spot Wallet to fund your account</p>
              <Button onClick={() => setModal("transfer")} className="gap-2"><RefreshCw className="h-4 w-4" /> Transfer Now</Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="glass-card overflow-hidden">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold">Spot Balances</CardTitle>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search coin..."
                    value={searchCoin}
                    onChange={(e) => setSearchCoin(e.target.value)}
                    className="pl-8 h-8 w-36 text-xs bg-muted/40 border-border/50"
                  />
                </div>
              </div>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] text-muted-foreground border-b border-border/50 uppercase tracking-wider bg-muted/20">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">Asset</th>
                    <th className="px-5 py-3 text-right font-semibold">Total</th>
                    <th className="px-5 py-3 text-right font-semibold">Available</th>
                    <th className="px-5 py-3 text-right font-semibold">In Orders</th>
                    <th className="px-5 py-3 text-right font-semibold">Value (USDT)</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {loadingWallet ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}><td colSpan={6} className="px-5 py-3"><Skeleton className="h-7 w-full" /></td></tr>
                    ))
                  ) : filteredBalances.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                        <Wallet className="h-8 w-8 mx-auto mb-2 opacity-30" />
                        <p>No assets found</p>
                      </td>
                    </tr>
                  ) : filteredBalances.map((b: any) => (
                    <tr key={b.coin} className="hover:bg-muted/20 transition-colors group">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary border border-primary/20">
                            {b.coin[0]}
                          </div>
                          <div>
                            <div className="font-bold">{b.coin}</div>
                            <div className="text-[10px] text-muted-foreground">{b.coin === "USDT" ? "Tether" : b.coin}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-semibold">{parseFloat(b.total ?? b.available ?? "0").toFixed(6)}</td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-emerald-400">{parseFloat(b.available ?? "0").toFixed(6)}</td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-muted-foreground">{parseFloat(b.locked ?? "0").toFixed(6)}</td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-semibold">${formatPrice(b.usdtValue)}</td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs gap-1 text-emerald-400 hover:bg-emerald-400/10"
                            onClick={() => { setSelectedCoin(b.coin); setModal("deposit"); }}>
                            <ArrowDownLeft className="h-3 w-3" /> Deposit
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs gap-1 text-red-400 hover:bg-red-400/10"
                            onClick={() => { setSelectedCoin(b.coin); setModal("withdraw"); }}>
                            <ArrowUpRight className="h-3 w-3" /> Withdraw
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Transaction History */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold">Wallet History</CardTitle>
              <div className="flex gap-1">
                {(["all", "deposit", "withdraw", "transfer"] as const).map((t) => (
                  <button key={t} onClick={() => setTxTab(t)}
                    className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all capitalize ${
                      txTab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                    }`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[10px] text-muted-foreground border-b border-border/50 uppercase tracking-wider bg-muted/20">
                <tr>
                  <th className="px-5 py-3 text-left font-semibold">Type</th>
                  <th className="px-5 py-3 text-left font-semibold">Coin</th>
                  <th className="px-5 py-3 text-right font-semibold">Amount</th>
                  <th className="px-5 py-3 text-right font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {loadingTx ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}><td colSpan={5} className="px-5 py-3"><Skeleton className="h-6 w-full" /></td></tr>
                  ))
                ) : filteredTxs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-sm text-muted-foreground">No transactions yet</td>
                  </tr>
                ) : filteredTxs.map((tx: any) => (
                  <tr key={tx.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        {tx.type === "deposit"
                          ? <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-400" />
                          : tx.type === "withdraw"
                          ? <ArrowUpRight className="h-3.5 w-3.5 text-red-400" />
                          : <RefreshCw className="h-3.5 w-3.5 text-blue-400" />}
                        <span className="capitalize text-xs font-semibold">{tx.type}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-bold text-xs font-mono">{tx.coin ?? tx.currency}</td>
                    <td className={`px-5 py-3 text-right font-mono text-xs font-bold ${tx.type === "deposit" ? "text-emerald-400" : "text-foreground"}`}>
                      {tx.type === "deposit" ? "+" : tx.type === "withdraw" ? "-" : ""}{parseFloat(tx.amount ?? "0").toFixed(6)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="flex items-center justify-end gap-1.5 text-xs font-semibold capitalize">
                        {statusIcon(tx.status)}{tx.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-muted-foreground">{formatDate(tx.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Deposit Modal */}
      <Dialog open={modal === "deposit"} onOpenChange={() => setModal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><ArrowDownLeft className="h-5 w-5 text-emerald-400" /> Deposit {selectedCoin}</DialogTitle>
            <DialogDescription>Send only {selectedCoin} to this address</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-center py-6">
              <div className="h-36 w-36 bg-muted/30 rounded-xl border border-border flex items-center justify-center">
                <QrCode className="h-20 w-20 text-muted-foreground/40" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Deposit Address ({selectedCoin})</Label>
              <div className="flex gap-2">
                <Input value={MOCK_DEPOSIT_ADDRESS} readOnly className="font-mono text-xs bg-muted/40 border-border/50" />
                <Button size="sm" variant="outline" className="shrink-0 gap-1 text-xs"
                  onClick={() => { navigator.clipboard.writeText(MOCK_DEPOSIT_ADDRESS); toast({ title: "Address copied" }); }}>
                  <Copy className="h-3.5 w-3.5" /> Copy
                </Button>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-yellow-400/10 border border-yellow-400/20 text-xs text-yellow-600 dark:text-yellow-400">
              Only send {selectedCoin} to this address. Sending any other asset will result in permanent loss.
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Withdraw Modal */}
      <Dialog open={modal === "withdraw"} onOpenChange={() => setModal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><ArrowUpRight className="h-5 w-5 text-red-400" /> Withdraw {selectedCoin}</DialogTitle>
            <DialogDescription>Withdraw to an external {selectedCoin} address</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs mb-1.5 block text-muted-foreground">Available Balance</Label>
              <div className="p-3 rounded-lg bg-muted/20 border border-border/50 font-mono text-sm font-bold">
                {parseFloat(selectedBalance?.available ?? "0").toFixed(6)} {selectedCoin}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Withdrawal Address</Label>
              <Input placeholder="Enter address" value={address} onChange={(e) => setAddress(e.target.value)} className="font-mono text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Amount</Label>
              <div className="relative">
                <Input placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} className="pr-20 font-mono text-sm" />
                <Button size="sm" variant="ghost" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 text-xs text-primary"
                  onClick={() => setAmount(selectedBalance?.available ?? "0")}>Max</Button>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-muted/20 border border-border/50 text-xs space-y-1.5">
              <div className="flex justify-between"><span className="text-muted-foreground">Network fee</span><span className="font-mono">~0.0001 {selectedCoin}</span></div>
              <div className="flex justify-between font-semibold"><span>You'll receive</span><span className="font-mono">{(parseFloat(amount || "0") - 0.0001).toFixed(6)} {selectedCoin}</span></div>
            </div>
            <Button className="w-full font-bold" disabled={!amount || !address}>
              <ArrowUpRight className="h-4 w-4 mr-2" /> Withdraw {selectedCoin}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Transfer Modal */}
      <Dialog open={modal === "transfer"} onOpenChange={() => setModal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><RefreshCw className="h-5 w-5 text-blue-400" /> Internal Transfer</DialogTitle>
            <DialogDescription>Move assets between your Spot and Funding wallets</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/20 border border-border/50">
              <div className="flex-1 text-center">
                <div className="text-xs text-muted-foreground mb-1">From</div>
                <div className="font-bold text-sm">Spot Wallet</div>
              </div>
              <RefreshCw className="h-5 w-5 text-primary" />
              <div className="flex-1 text-center">
                <div className="text-xs text-muted-foreground mb-1">To</div>
                <div className="font-bold text-sm">Funding Wallet</div>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Amount</Label>
              <div className="relative">
                <Input placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} className="pr-20 font-mono text-sm" />
                <Button size="sm" variant="ghost" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 text-xs text-primary"
                  onClick={() => setAmount(selectedBalance?.available ?? "0")}>Max</Button>
              </div>
              <p className="text-[10px] text-muted-foreground">Available: {parseFloat(selectedBalance?.available ?? "0").toFixed(6)} {selectedCoin}</p>
            </div>
            <Button className="w-full font-bold" onClick={handleTransfer} disabled={transfer.isPending || !amount}>
              {transfer.isPending ? "Transferring..." : "Transfer Now"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
