import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { Percent, TrendingUp, Edit, Save, X, Plus, Crown } from "lucide-react";

const FEE_TIERS = [
  { tier: "Standard", volumeMin: 0, volumeMax: 10000, makerFee: 0.10, takerFee: 0.15, withdrawalFee: 0.001, depositFee: 0 },
  { tier: "Silver", volumeMin: 10000, volumeMax: 100000, makerFee: 0.08, takerFee: 0.12, withdrawalFee: 0.001, depositFee: 0 },
  { tier: "Gold", volumeMin: 100000, volumeMax: 1000000, makerFee: 0.05, takerFee: 0.08, withdrawalFee: 0.0008, depositFee: 0 },
  { tier: "Platinum", volumeMin: 1000000, volumeMax: 10000000, makerFee: 0.03, takerFee: 0.05, withdrawalFee: 0.0005, depositFee: 0 },
  { tier: "Diamond", volumeMin: 10000000, volumeMax: Infinity, makerFee: 0.01, takerFee: 0.03, withdrawalFee: 0.0003, depositFee: 0 },
];

const COIN_FEES = [
  { coin: "BTC", minWithdraw: 0.0001, withdrawFee: 0.0001, minDeposit: 0.00001, maxDailyWithdraw: 2, network: "Bitcoin" },
  { coin: "ETH", minWithdraw: 0.01, withdrawFee: 0.003, minDeposit: 0.001, maxDailyWithdraw: 10, network: "Ethereum" },
  { coin: "USDT", minWithdraw: 10, withdrawFee: 1.0, minDeposit: 1.0, maxDailyWithdraw: 100000, network: "Ethereum" },
  { coin: "BNB", minWithdraw: 0.01, withdrawFee: 0.002, minDeposit: 0.001, maxDailyWithdraw: 50, network: "BSC" },
  { coin: "SOL", minWithdraw: 0.1, withdrawFee: 0.01, minDeposit: 0.01, maxDailyWithdraw: 500, network: "Solana" },
];

const SPECIAL_FEES = [
  { name: "Referral Payout Fee", value: "0.05%", description: "Fee on referral commission payouts" },
  { name: "VIP Discount Override", value: "Custom per VIP", description: "Applied on top of tier discount" },
  { name: "API Trading Rebate", value: "0.02%", description: "Rebate for high-volume API traders" },
  { name: "Market Maker Rebate", value: "0.01%", description: "Rebate for market-making liquidity" },
  { name: "Spot Discount (Promo)", value: "0%", description: "Active promotion: zero maker fee" },
];

export default function AdminFees() {
  const [editingTier, setEditingTier] = useState<number | null>(null);
  const [editingCoin, setEditingCoin] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"tiers" | "coins" | "special">("tiers");

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Fee Management</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Configure trading, withdrawal, and special fees</p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors">
            <Save className="h-4 w-4" />
            Save All Changes
          </button>
        </div>

        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
          {[
            { label: "Avg Maker Fee", value: "0.054%", color: "text-emerald-400" },
            { label: "Avg Taker Fee", value: "0.086%", color: "text-primary" },
            { label: "24h Fee Revenue", value: "$28,430", color: "text-amber-400" },
            { label: "Total Revenue MTD", value: "$612K", color: "text-violet-400" },
          ].map(s => (
            <Card key={s.label} className="glass-card">
              <CardContent className="p-4">
                <div className={`text-xl font-black ${s.color}`}>{s.value}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{s.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex gap-2">
          {(["tiers", "coins", "special"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors border ${
                activeTab === tab ? "border-primary/40 bg-primary/10 text-primary" : "border-border/50 bg-muted/30 text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab === "tiers" ? "Fee Tiers" : tab === "coins" ? "Coin Fees" : "Special Fees"}
            </button>
          ))}
        </div>

        {activeTab === "tiers" && (
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Crown className="h-4 w-4 text-primary" />
                Trading Fee Tiers (30-day volume in USDT)
              </CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">Tier</th>
                    <th className="px-5 py-3 text-right font-semibold">Min Volume</th>
                    <th className="px-5 py-3 text-right font-semibold">Max Volume</th>
                    <th className="px-5 py-3 text-right font-semibold">Maker Fee</th>
                    <th className="px-5 py-3 text-right font-semibold">Taker Fee</th>
                    <th className="px-5 py-3 text-right font-semibold">Withdrawal Fee</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {FEE_TIERS.map((tier, i) => (
                    <tr key={tier.tier} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                          i === 0 ? "bg-muted text-muted-foreground" :
                          i === 1 ? "bg-slate-500/10 text-slate-400" :
                          i === 2 ? "bg-yellow-500/10 text-yellow-400" :
                          i === 3 ? "bg-cyan-500/10 text-cyan-400" :
                          "bg-violet-500/10 text-violet-400"
                        }`}>{tier.tier}</span>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs">${tier.volumeMin.toLocaleString()}</td>
                      <td className="px-5 py-3 text-right font-mono text-xs">
                        {tier.volumeMax === Infinity ? "∞" : `$${tier.volumeMax.toLocaleString()}`}
                      </td>
                      {editingTier === i ? (
                        <>
                          <td className="px-5 py-3 text-right">
                            <input defaultValue={tier.makerFee} className="w-20 bg-muted text-xs px-2 py-1 rounded border border-border/50 text-right font-mono focus:outline-none focus:border-primary/50" />
                          </td>
                          <td className="px-5 py-3 text-right">
                            <input defaultValue={tier.takerFee} className="w-20 bg-muted text-xs px-2 py-1 rounded border border-border/50 text-right font-mono focus:outline-none focus:border-primary/50" />
                          </td>
                          <td className="px-5 py-3 text-right">
                            <input defaultValue={tier.withdrawalFee} className="w-20 bg-muted text-xs px-2 py-1 rounded border border-border/50 text-right font-mono focus:outline-none focus:border-primary/50" />
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-5 py-3 text-right font-mono text-xs text-emerald-400">{tier.makerFee}%</td>
                          <td className="px-5 py-3 text-right font-mono text-xs text-amber-400">{tier.takerFee}%</td>
                          <td className="px-5 py-3 text-right font-mono text-xs">{tier.withdrawalFee}</td>
                        </>
                      )}
                      <td className="px-5 py-3 text-right">
                        {editingTier === i ? (
                          <div className="flex gap-1 justify-end">
                            <button onClick={() => setEditingTier(null)} className="p-1.5 hover:bg-emerald-500/10 rounded text-emerald-400 transition-colors">
                              <Save className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => setEditingTier(null)} className="p-1.5 hover:bg-red-500/10 rounded text-red-400 transition-colors">
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => setEditingTier(i)} className="p-1.5 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-foreground">
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {activeTab === "coins" && (
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Per-Coin Withdrawal & Deposit Fees</CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">Coin</th>
                    <th className="px-5 py-3 text-right font-semibold">Min Withdraw</th>
                    <th className="px-5 py-3 text-right font-semibold">Withdraw Fee</th>
                    <th className="px-5 py-3 text-right font-semibold">Min Deposit</th>
                    <th className="px-5 py-3 text-right font-semibold">Daily Limit</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {COIN_FEES.map(coin => (
                    <tr key={coin.coin} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                            {coin.coin.slice(0, 2)}
                          </div>
                          <div>
                            <div className="text-xs font-bold">{coin.coin}</div>
                            <div className="text-[10px] text-muted-foreground">{coin.network}</div>
                          </div>
                        </div>
                      </td>
                      {editingCoin === coin.coin ? (
                        <>
                          <td className="px-5 py-3 text-right"><input defaultValue={coin.minWithdraw} className="w-24 bg-muted text-xs px-2 py-1 rounded border border-border/50 text-right font-mono focus:outline-none" /></td>
                          <td className="px-5 py-3 text-right"><input defaultValue={coin.withdrawFee} className="w-24 bg-muted text-xs px-2 py-1 rounded border border-border/50 text-right font-mono focus:outline-none" /></td>
                          <td className="px-5 py-3 text-right"><input defaultValue={coin.minDeposit} className="w-24 bg-muted text-xs px-2 py-1 rounded border border-border/50 text-right font-mono focus:outline-none" /></td>
                          <td className="px-5 py-3 text-right"><input defaultValue={coin.maxDailyWithdraw} className="w-24 bg-muted text-xs px-2 py-1 rounded border border-border/50 text-right font-mono focus:outline-none" /></td>
                        </>
                      ) : (
                        <>
                          <td className="px-5 py-3 text-right font-mono text-xs">{coin.minWithdraw}</td>
                          <td className="px-5 py-3 text-right font-mono text-xs text-amber-400">{coin.withdrawFee}</td>
                          <td className="px-5 py-3 text-right font-mono text-xs">{coin.minDeposit}</td>
                          <td className="px-5 py-3 text-right font-mono text-xs">{coin.maxDailyWithdraw}</td>
                        </>
                      )}
                      <td className="px-5 py-3 text-right">
                        {editingCoin === coin.coin ? (
                          <div className="flex gap-1 justify-end">
                            <button onClick={() => setEditingCoin(null)} className="p-1.5 hover:bg-emerald-500/10 rounded text-emerald-400"><Save className="h-3.5 w-3.5" /></button>
                            <button onClick={() => setEditingCoin(null)} className="p-1.5 hover:bg-red-500/10 rounded text-red-400"><X className="h-3.5 w-3.5" /></button>
                          </div>
                        ) : (
                          <button onClick={() => setEditingCoin(coin.coin)} className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground"><Edit className="h-3.5 w-3.5" /></button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {activeTab === "special" && (
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Special Fees & Rebates</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              {SPECIAL_FEES.map(fee => (
                <div key={fee.name} className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/30 transition-colors">
                  <div>
                    <div className="text-sm font-semibold">{fee.name}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{fee.description}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-primary">{fee.value}</span>
                    <button className="p-1.5 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-foreground">
                      <Edit className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <button className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-border/50 rounded-xl text-sm text-muted-foreground hover:border-primary/30 hover:text-primary transition-colors">
                <Plus className="h-4 w-4" /> Add Special Fee Rule
              </button>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
