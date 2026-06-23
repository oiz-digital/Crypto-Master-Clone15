import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Crown, Star, Trophy, Gift, TrendingUp, Plus, RefreshCw, Award } from "lucide-react";
import { useState } from "react";

const TIER_COLORS: Record<string, string> = {
  bronze: "text-orange-400",
  silver: "text-gray-300",
  gold: "text-yellow-400",
  platinum: "text-cyan-300",
  diamond: "text-blue-400",
};

export default function LoyaltyPage() {
  const qc = useQueryClient();
  const { data: levels = [], isLoading: loadLevels } = useQuery({
    queryKey: ["/api/v1/admin/loyalty/levels"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/loyalty/levels"); if (!r.ok) throw new Error("F"); return r.json(); },
  });
  const { data: pointsData, isLoading: loadPoints } = useQuery({
    queryKey: ["/api/v1/admin/loyalty/points"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/loyalty/points"); if (!r.ok) throw new Error("F"); return r.json(); },
  });
  const { data: achievements = [], isLoading: loadAchievements } = useQuery({
    queryKey: ["/api/v1/admin/loyalty/achievements"],
    queryFn: async () => { const r = await fetch("/api/v1/admin/loyalty/achievements"); if (!r.ok) throw new Error("F"); return r.json(); },
  });

  const [awardForm, setAwardForm] = useState({ userId: "", points: "", description: "" });

  const awardPoints = useMutation({
    mutationFn: async () => {
      const r = await fetch("/api/v1/admin/loyalty/points/award", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: awardForm.userId, points: parseInt(awardForm.points), description: awardForm.description }),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => {
      setAwardForm({ userId: "", points: "", description: "" });
      qc.invalidateQueries({ queryKey: ["/api/v1/admin/loyalty/points"] });
    },
  });

  const topUsers = pointsData?.rows ?? [];
  const total = pointsData?.total ?? 0;

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Loyalty Program</h1>
            <p className="text-sm text-muted-foreground">Reward points, loyalty levels & achievements</p>
          </div>
        </div>

        <Tabs defaultValue="levels">
          <TabsList className="bg-muted/30">
            <TabsTrigger value="levels" className="text-xs gap-1.5"><Crown className="h-3.5 w-3.5" />Levels</TabsTrigger>
            <TabsTrigger value="points" className="text-xs gap-1.5"><Star className="h-3.5 w-3.5" />Points</TabsTrigger>
            <TabsTrigger value="achievements" className="text-xs gap-1.5"><Trophy className="h-3.5 w-3.5" />Achievements</TabsTrigger>
          </TabsList>

          <TabsContent value="levels" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {loadLevels ? Array.from({ length: 5 }).map((_, i) => (
                <Card key={i} className="glass-card"><CardContent className="p-4"><Skeleton className="h-24 w-full" /></CardContent></Card>
              )) : levels.map((l: any) => (
                <Card key={l.id} className="glass-card hover:border-primary/20 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <Crown className={`h-6 w-6 ${TIER_COLORS[l.tier] || "text-primary"}`} />
                      <div>
                        <h3 className={`font-black text-base ${TIER_COLORS[l.tier] || "text-foreground"}`}>{l.name}</h3>
                        <Badge variant="outline" className="text-[9px] capitalize">{l.tier}</Badge>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between"><span className="text-muted-foreground">Min Points</span><span className="font-mono font-semibold">{Number(l.minPoints).toLocaleString()}</span></div>
                      {l.maxPoints && <div className="flex justify-between"><span className="text-muted-foreground">Max Points</span><span className="font-mono font-semibold">{Number(l.maxPoints).toLocaleString()}</span></div>}
                      <div className="flex justify-between"><span className="text-muted-foreground">Points Multiplier</span><span className="font-mono font-semibold text-green-400">{l.pointsMultiplier}x</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Fee Discount</span><span className="font-mono font-semibold text-primary">{(Number(l.tradingFeeDiscount) * 100).toFixed(1)}%</span></div>
                    </div>
                    <Badge variant={l.isActive ? "default" : "secondary"} className="mt-3 text-[9px]">{l.isActive ? "Active" : "Inactive"}</Badge>
                  </CardContent>
                </Card>
              ))}
              {levels.length === 0 && !loadLevels && (
                <div className="col-span-3 text-center py-12 text-sm text-muted-foreground">No loyalty levels configured.</div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="points" className="mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Award Points */}
              <Card className="glass-card">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2"><Gift className="h-4 w-4 text-primary" />Award Points</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div><Label className="text-xs">User ID</Label>
                    <Input placeholder="UUID..." value={awardForm.userId} onChange={e => setAwardForm(f => ({ ...f, userId: e.target.value }))} className="mt-1" />
                  </div>
                  <div><Label className="text-xs">Points (negative to deduct)</Label>
                    <Input type="number" placeholder="100" value={awardForm.points} onChange={e => setAwardForm(f => ({ ...f, points: e.target.value }))} className="mt-1" />
                  </div>
                  <div><Label className="text-xs">Description</Label>
                    <Input placeholder="Reason..." value={awardForm.description} onChange={e => setAwardForm(f => ({ ...f, description: e.target.value }))} className="mt-1" />
                  </div>
                  <Button className="w-full" size="sm" onClick={() => awardPoints.mutate()}
                    disabled={!awardForm.userId || !awardForm.points || awardPoints.isPending}>
                    {awardPoints.isPending ? "Awarding..." : "Award Points"}
                  </Button>
                </CardContent>
              </Card>

              {/* Leaderboard */}
              <div className="lg:col-span-2">
                <Card className="glass-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-primary" />Top Users by Points
                      <span className="ml-auto text-xs text-muted-foreground font-normal">{total} total</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead><tr className="border-b border-border/50">
                          {["#", "User", "Balance", "Earned", "Streak", "Level"].map(h => (
                            <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                          ))}
                        </tr></thead>
                        <tbody>
                          {loadPoints ? Array.from({ length: 8 }).map((_, i) => (
                            <tr key={i} className="border-b border-border/30">
                              {Array.from({ length: 6 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-12" /></td>)}
                            </tr>
                          )) : topUsers.map((u: any, i: number) => (
                            <tr key={u.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                              <td className="px-4 py-3 text-xs font-bold text-muted-foreground">#{i + 1}</td>
                              <td className="px-4 py-3">
                                <div className="text-xs font-medium">{u.firstName} {u.lastName}</div>
                                <div className="text-[10px] text-muted-foreground">{u.email}</div>
                              </td>
                              <td className="px-4 py-3 font-mono text-xs font-bold text-primary">{Number(u.balance).toLocaleString()}</td>
                              <td className="px-4 py-3 font-mono text-xs">{Number(u.totalEarned).toLocaleString()}</td>
                              <td className="px-4 py-3 font-mono text-xs">{u.streakDays}d</td>
                              <td className="px-4 py-3 text-xs text-muted-foreground">—</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="achievements" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {loadAchievements ? Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="glass-card"><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
              )) : achievements.map((a: any) => (
                <Card key={a.id} className="glass-card hover:border-primary/20 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="h-10 w-10 rounded-xl bg-yellow-500/10 flex items-center justify-center">
                        <Award className="h-5 w-5 text-yellow-400" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-sm">{a.name}</h3>
                        <Badge variant="outline" className="text-[9px]">{a.category}</Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{a.description}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs font-mono font-bold text-primary">+{a.rewardPoints} pts</span>
                      <Badge variant={a.isActive ? "default" : "secondary"} className="text-[9px]">{a.isActive ? "Active" : "Inactive"}</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {achievements.length === 0 && !loadAchievements && (
                <div className="col-span-3 text-center py-12 text-sm text-muted-foreground">No achievements configured.</div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
