import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { Wallet, Search, CreditCard, ArrowUpDown, Lock, Unlock, AlertTriangle, DollarSign, Download } from "lucide-react";

const WALLET_OVERVIEW = [
  { coin: "BTC", totalBalance: 1842.3421, hotWallet: 184.2342, coldWallet: 1658.1079, pendingDeposit: 0.4211, pendingWithdraw: 12.3421, users: 4821, price: 67420 },
  { coin: "ETH", totalBalance: 28430.821, hotWallet: 2843.082, coldWallet: 25587.739, pendingDeposit: 12.441, pendingWithdraw: 84.231, users: 8231, price: 3842 },
  { coin: "USDT", totalBalance: 8421040.00, hotWallet: 842104.00, coldWallet: 7578936.00, pendingDeposit: 12400.00, pendingWithdraw: 84210.00, users: 12840, price: 1 },
  { coin: "BNB", totalBalance: 12840.212, hotWallet: 1284.021, coldWallet: 11556.191, pendingDeposit: 4.211, pendingWithdraw: 28.421, users: 3210, price: 422 },
  { coin: "SOL", totalBalance: 84213.421, hotWallet: 8421.342, coldWallet: 75792.079, pendingDeposit: 84.211, pendingWithdraw: 421.031, users: 2841, price: 178 },
];

const ADMIN_ACTIONS = [
  { user: "user_12384", coin: "USDT", action: "Credit", amount: 5000, reason: "Support refund", admin: "alice@zebvix.com", time: "2024-06-20 15:32" },
  { user: "user_08421", coin: "BTC", action: "Freeze", amount: 0.5421, reason: "Suspicious activity", admin: "bob@zebvix.com", time: "2024-06-20 14:10" },
  { user: "user_03921", coin: "ETH", action: "Debit", amount: 2.0, reason: "Fee correction", admin: "alice@zebvix.com", time: "2024-06-20 11:45" },
  { user: "user_14201", coin: "USDT", action: "Unfreeze", amount: 1200, reason: "KYC passed", admin: "charlie@zebvix.com", time: "2024-06-19 22:15" },
];

export default function AdminWallets() {
  const [search, setSearch] = useState("");
  const [actionModal, setActionModal] = useState<null | "credit" | "debit" | "freeze">(null);
  const [selectedCoin, setSelectedCoin] = useState("USDT");

  const total = WALLET_OVERVIEW.reduce((sum, w) => sum + w.totalBalance * w.price, 0);

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Wallet Management</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Platform-wide wallet balances and operations</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActionModal("credit")}
              className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-sm font-semibold rounded-lg hover:bg-emerald-500/20 transition-colors"
            >
              <CreditCard className="h-4 w-4" /> Credit
            </button>
            <button
              onClick={() => setActionModal("debit")}
              className="flex items-center gap-2 px-3 py-2 bg-red-500/10 text-red-400 border border-red-500/20 text-sm font-semibold rounded-lg hover:bg-red-500/20 transition-colors"
            >
              <ArrowUpDown className="h-4 w-4" /> Debit
            </button>
            <button
              onClick={() => setActionModal("freeze")}
              className="flex items-center gap-2 px-3 py-2 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-sm font-semibold rounded-lg hover:bg-amber-500/20 transition-colors"
            >
              <Lock className="h-4 w-4" /> Freeze
            </button>
          </div>
        </div>

        {/* Total AUM */}
        <Card className="glass-card border-primary/20">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Total Assets Under Management (AUM)</p>
                <div className="text-3xl font-black tracking-tight text-primary mt-1">
                  ${total.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Hot Wallet</p>
                <p className="text-sm font-bold">10% allocated</p>
                <p className="text-xs text-muted-foreground mt-1">Cold Wallet</p>
                <p className="text-sm font-bold">90% secured</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Wallet Overview Table */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold">Platform Wallet Balances</CardTitle>
              <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                <Download className="h-3.5 w-3.5" /> Export
              </button>
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                <tr>
                  <th className="px-5 py-3 text-left font-semibold">Coin</th>
                  <th className="px-5 py-3 text-right font-semibold">Total Balance</th>
                  <th className="px-5 py-3 text-right font-semibold">USD Value</th>
                  <th className="px-5 py-3 text-right font-semibold">Hot Wallet</th>
                  <th className="px-5 py-3 text-right font-semibold">Cold Wallet</th>
                  <th className="px-5 py-3 text-right font-semibold">Pending Dep.</th>
                  <th className="px-5 py-3 text-right font-semibold">Pending W/D</th>
                  <th className="px-5 py-3 text-right font-semibold">Users</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {WALLET_OVERVIEW.map(w => (
                  <tr key={w.coin} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-7 w-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-black text-primary shrink-0">
                          {w.coin.slice(0, 2)}
                        </div>
                        <span className="text-sm font-bold">{w.coin}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs">{w.totalBalance.toLocaleString()}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-emerald-400">
                      ${(w.totalBalance * w.price).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-amber-400">{w.hotWallet.toLocaleString()}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-blue-400">{w.coldWallet.toLocaleString()}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs">{w.pendingDeposit}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-orange-400">{w.pendingWithdraw}</td>
                    <td className="px-5 py-3 text-right text-xs">{w.users.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Recent Admin Actions */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold">Recent Wallet Admin Actions</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                <tr>
                  <th className="px-5 py-3 text-left font-semibold">User</th>
                  <th className="px-5 py-3 text-left font-semibold">Action</th>
                  <th className="px-5 py-3 text-right font-semibold">Amount</th>
                  <th className="px-5 py-3 text-left font-semibold">Reason</th>
                  <th className="px-5 py-3 text-left font-semibold">Admin</th>
                  <th className="px-5 py-3 text-right font-semibold">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {ADMIN_ACTIONS.map((a, i) => (
                  <tr key={i} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3 text-xs font-mono text-muted-foreground">{a.user}</td>
                    <td className="px-5 py-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        a.action === "Credit" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                        a.action === "Debit" ? "bg-red-500/10 text-red-400 border-red-500/20" :
                        a.action === "Freeze" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                        "bg-blue-500/10 text-blue-400 border-blue-500/20"
                      }`}>{a.action}</span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs">{a.amount} {a.coin}</td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">{a.reason}</td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">{a.admin}</td>
                    <td className="px-5 py-3 text-right text-xs text-muted-foreground">{a.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Action Modal */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setActionModal(null)} />
          <Card className="relative z-10 w-full max-w-md glass-card border-border/50">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold capitalize">
                {actionModal === "credit" ? "💳 Credit User Wallet" : actionModal === "debit" ? "⬆️ Debit User Wallet" : "🔒 Freeze User Wallet"}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">User ID or Email</label>
                <input placeholder="user@email.com or user_12345" className="w-full bg-muted/50 text-sm px-3 py-2 rounded-lg border border-border/50 focus:outline-none focus:border-primary/50" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Coin</label>
                  <select
                    value={selectedCoin}
                    onChange={e => setSelectedCoin(e.target.value)}
                    className="w-full bg-muted/50 text-sm px-3 py-2 rounded-lg border border-border/50 focus:outline-none focus:border-primary/50"
                  >
                    {["BTC", "ETH", "USDT", "BNB", "SOL"].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                {actionModal !== "freeze" && (
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Amount</label>
                    <input type="number" placeholder="0.00" className="w-full bg-muted/50 text-sm px-3 py-2 rounded-lg border border-border/50 focus:outline-none focus:border-primary/50" />
                  </div>
                )}
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">Reason / Note (required)</label>
                <textarea rows={3} placeholder="Provide a reason for this action..." className="w-full bg-muted/50 text-sm px-3 py-2 rounded-lg border border-border/50 focus:outline-none focus:border-primary/50 resize-none" />
              </div>
              <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 text-xs text-amber-400 flex items-start gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                This action will be logged in the audit trail and cannot be undone without manual reversal.
              </div>
              <div className="flex gap-3">
                <button onClick={() => setActionModal(null)} className="flex-1 py-2 text-sm font-semibold bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border/50">
                  Cancel
                </button>
                <button className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors ${
                  actionModal === "credit" ? "bg-emerald-500 hover:bg-emerald-600 text-white" :
                  actionModal === "debit" ? "bg-red-500 hover:bg-red-600 text-white" :
                  "bg-amber-500 hover:bg-amber-600 text-black"
                }`}>
                  Confirm {actionModal.charAt(0).toUpperCase() + actionModal.slice(1)}
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </AdminLayout>
  );
}
