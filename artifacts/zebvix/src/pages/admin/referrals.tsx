import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { Gift, Users, DollarSign, TrendingUp, Edit, Plus, Search, Download } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const REFERRAL_LEVELS = [
  { level: 1, name: "Direct Referral", commission: 20, bonus: 10, users: 4821, paid: 28430 },
  { level: 2, name: "Sub-referral", commission: 10, bonus: 5, users: 2341, paid: 9812 },
  { level: 3, name: "Third tier", commission: 5, bonus: 0, users: 987, paid: 3241 },
];

const TOP_REFERRERS = [
  { email: "top_trader@email.com", referred: 234, earned: 12840, pending: 1200, level: "Diamond" },
  { email: "crypto_guru@email.com", referred: 189, earned: 9210, pending: 880, level: "Platinum" },
  { email: "whale_wallet@email.com", referred: 156, earned: 7430, pending: 620, level: "Platinum" },
  { email: "market_maker@email.com", referred: 121, earned: 5820, pending: 340, level: "Gold" },
  { email: "day_trader@email.com", referred: 98, earned: 4120, pending: 280, level: "Gold" },
];

const chartData = [
  { month: "Jan", commissions: 18400, users: 420 },
  { month: "Feb", commissions: 22100, users: 530 },
  { month: "Mar", commissions: 19800, users: 480 },
  { month: "Apr", commissions: 28300, users: 690 },
  { month: "May", commissions: 34100, users: 820 },
  { month: "Jun", commissions: 41500, users: 1040 },
];

export default function AdminReferrals() {
  const [search, setSearch] = useState("");
  const [editLevel, setEditLevel] = useState<number | null>(null);

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Referral Management</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Manage multi-level referral program</p>
          </div>
          <button className="flex items-center gap-2 px-3 py-2 text-xs font-medium bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border/50">
            <Download className="h-3.5 w-3.5" />
            Export Report
          </button>
        </div>

        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
          {[
            { label: "Total Referrers", value: "8,149", icon: Users, color: "text-primary bg-primary/10" },
            { label: "Total Referred", value: "18,432", icon: Gift, color: "text-emerald-400 bg-emerald-500/10" },
            { label: "Total Commissions", value: "$41,483", icon: DollarSign, color: "text-amber-400 bg-amber-500/10" },
            { label: "MTD Growth", value: "+22.4%", icon: TrendingUp, color: "text-violet-400 bg-violet-500/10" },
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

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">Commission Payout History</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-5">
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} width={40} />
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "8px", fontSize: 12 }} />
                    <Bar dataKey="commissions" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Commissions ($)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold">Referral Commission Levels</CardTitle>
                <button className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors">
                  <Plus className="h-3.5 w-3.5" /> Add Level
                </button>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              {REFERRAL_LEVELS.map(level => (
                <div key={level.level} className="p-4 rounded-xl border border-border/50 bg-muted/20">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <div className="text-sm font-bold">Level {level.level} — {level.name}</div>
                      <div className="text-[10px] text-muted-foreground">{level.users.toLocaleString()} active referrers</div>
                    </div>
                    <button
                      onClick={() => setEditLevel(editLevel === level.level ? null : level.level)}
                      className="p-1.5 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-foreground"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {editLevel === level.level ? (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-muted-foreground block mb-1">Trading Commission %</label>
                        <input defaultValue={level.commission} className="w-full bg-muted text-xs px-2 py-1.5 rounded border border-border/50 font-mono focus:outline-none focus:border-primary/50" />
                      </div>
                      <div>
                        <label className="text-[10px] text-muted-foreground block mb-1">Sign-up Bonus USDT</label>
                        <input defaultValue={level.bonus} className="w-full bg-muted text-xs px-2 py-1.5 rounded border border-border/50 font-mono focus:outline-none focus:border-primary/50" />
                      </div>
                      <button onClick={() => setEditLevel(null)} className="col-span-2 py-1.5 text-xs font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
                        Save Level {level.level}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <div className="text-lg font-black text-primary">{level.commission}%</div>
                        <div className="text-[10px] text-muted-foreground">Commission</div>
                      </div>
                      {level.bonus > 0 && (
                        <div className="text-center">
                          <div className="text-lg font-black text-emerald-400">${level.bonus}</div>
                          <div className="text-[10px] text-muted-foreground">Sign-up Bonus</div>
                        </div>
                      )}
                      <div className="text-center ml-auto">
                        <div className="text-lg font-black text-amber-400">${level.paid.toLocaleString()}</div>
                        <div className="text-[10px] text-muted-foreground">Total Paid</div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold">Top Referrers</CardTitle>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search..."
                className="bg-muted/50 pl-8 pr-3 py-1.5 text-xs rounded-md border border-border/50 w-44 focus:outline-none focus:border-primary/50"
              />
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                <tr>
                  <th className="px-5 py-3 text-left font-semibold">Rank</th>
                  <th className="px-5 py-3 text-left font-semibold">Referrer</th>
                  <th className="px-5 py-3 text-right font-semibold">VIP Level</th>
                  <th className="px-5 py-3 text-right font-semibold">Referred</th>
                  <th className="px-5 py-3 text-right font-semibold">Total Earned</th>
                  <th className="px-5 py-3 text-right font-semibold">Pending</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {TOP_REFERRERS.filter(r => r.email.includes(search)).map((r, i) => (
                  <tr key={r.email} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3">
                      <span className={`text-sm font-black ${i === 0 ? "text-yellow-400" : i === 1 ? "text-slate-400" : i === 2 ? "text-orange-400" : "text-muted-foreground"}`}>
                        #{i + 1}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                          {r.email[0].toUpperCase()}
                        </div>
                        <span className="text-xs">{r.email}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        r.level === "Diamond" ? "bg-violet-500/10 text-violet-400" : "bg-cyan-500/10 text-cyan-400"
                      }`}>{r.level}</span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs">{r.referred}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-emerald-400">${r.earned.toLocaleString()}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-amber-400">${r.pending.toLocaleString()}</td>
                    <td className="px-5 py-3 text-right">
                      <button className="text-xs text-primary hover:text-primary/80 font-semibold transition-colors">View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
