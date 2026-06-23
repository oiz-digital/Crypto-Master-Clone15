import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useGetReferralInfo } from "@workspace/api-client-react";
import { formatPrice } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Users, Copy, Gift, TrendingUp, Share2, Twitter, Send,
  MessageCircle, Link as LinkIcon, QrCode, Trophy, ArrowRight
} from "lucide-react";

export default function ReferralPage() {
  const { toast } = useToast();
  const { data: referral, isLoading } = useGetReferralInfo();

  const code = (referral as any)?.referralCode ?? "ZEBVIX2024";
  const link = `https://zebvix.com/register?ref=${code}`;
  const totalReferrals = (referral as any)?.totalReferrals ?? 0;
  const totalEarned = parseFloat((referral as any)?.totalEarned ?? "0");
  const pendingEarnings = parseFloat((referral as any)?.pendingEarnings ?? "0");
  const commissionRate = (referral as any)?.commissionRate ?? 20;
  const rewardHistory = (referral as any)?.rewardHistory ?? [];

  function copyLink() {
    navigator.clipboard.writeText(link);
    toast({ title: "Referral link copied!", description: "Share it with your friends to earn commissions." });
  }

  function copyCode() {
    navigator.clipboard.writeText(code);
    toast({ title: "Referral code copied!" });
  }

  const tiers = [
    { level: "Bronze", min: 0, max: 10, rate: "20%", color: "text-orange-400", bg: "bg-orange-400/10", border: "border-orange-400/20" },
    { level: "Silver", min: 10, max: 50, rate: "25%", color: "text-slate-300", bg: "bg-slate-400/10", border: "border-slate-400/20" },
    { level: "Gold", min: 50, max: 200, rate: "30%", color: "text-yellow-400", bg: "bg-yellow-400/10", border: "border-yellow-400/20" },
    { level: "Diamond", min: 200, max: null, rate: "35%", color: "text-blue-400", bg: "bg-blue-400/10", border: "border-blue-400/20" },
  ];

  const currentTier = tiers.find(t => totalReferrals >= t.min && (t.max === null || totalReferrals < t.max)) ?? tiers[0];

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 max-w-3xl">
        <div>
          <h1 className="text-xl font-black tracking-tight">Referral Program</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Invite friends and earn up to 35% commission on their trading fees</p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Referrals", value: isLoading ? null : String(totalReferrals), icon: Users, color: "text-primary" },
            { label: "Total Earned", value: isLoading ? null : `$${formatPrice(totalEarned)}`, icon: Trophy, color: "text-yellow-400" },
            { label: "Pending", value: isLoading ? null : `$${formatPrice(pendingEarnings)}`, icon: Gift, color: "text-violet-400" },
            { label: "Commission Rate", value: isLoading ? null : `${commissionRate}%`, icon: TrendingUp, color: "text-emerald-400" },
          ].map(({ label, value, icon: Icon, color }) => (
            <Card key={label} className="glass-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Icon className={`h-4 w-4 ${color}`} />
                  <span className="text-xs text-muted-foreground">{label}</span>
                </div>
                {value === null ? <Skeleton className="h-7 w-16" /> : (
                  <div className={`text-2xl font-black font-mono ${color}`}>{value}</div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Referral Link & Code */}
        <Card className="glass-card overflow-hidden">
          <div className="bg-gradient-to-br from-primary/10 to-violet-500/5 p-6 border-b border-border/50">
            <h2 className="font-black text-lg mb-1">Share your link</h2>
            <p className="text-sm text-muted-foreground">Every friend who registers with your link earns you a commission on their trading fees — forever.</p>
          </div>
          <CardContent className="p-5 space-y-4">
            <div>
              <label className="text-xs text-muted-foreground font-medium mb-2 block">Your Referral Link</label>
              <div className="flex gap-2">
                <div className="flex-1 flex items-center px-3 h-10 rounded-lg bg-muted/40 border border-border/50 font-mono text-xs truncate text-muted-foreground">
                  {link}
                </div>
                <Button size="sm" variant="outline" className="shrink-0 gap-1 text-xs h-10 px-4 font-bold" onClick={copyLink}>
                  <Copy className="h-3.5 w-3.5" /> Copy Link
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-2 block">Referral Code</label>
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center justify-center h-10 rounded-lg bg-primary/10 border border-primary/20 font-mono font-black text-primary tracking-widest text-sm">
                    {code}
                  </div>
                  <Button size="sm" variant="outline" className="shrink-0 h-10 px-3" onClick={copyCode}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-2 block">QR Code</label>
                <div className="h-10 rounded-lg bg-muted/30 border border-border/50 flex items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 transition-colors">
                  <QrCode className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Show QR Code</span>
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs text-muted-foreground font-medium mb-2 block">Share via</label>
              <div className="flex gap-2">
                {[
                  { label: "Twitter", icon: Twitter, color: "hover:bg-sky-400/10 hover:text-sky-400 hover:border-sky-400/30" },
                  { label: "Telegram", icon: Send, color: "hover:bg-blue-400/10 hover:text-blue-400 hover:border-blue-400/30" },
                  { label: "WhatsApp", icon: MessageCircle, color: "hover:bg-emerald-400/10 hover:text-emerald-400 hover:border-emerald-400/30" },
                  { label: "Copy Link", icon: LinkIcon, color: "hover:bg-primary/10 hover:text-primary hover:border-primary/30" },
                ].map(({ label, icon: Icon, color }) => (
                  <Button key={label} variant="outline" size="sm" className={`flex-1 h-9 text-xs gap-1.5 border-border/50 transition-all ${color}`} onClick={label === "Copy Link" ? copyLink : undefined}>
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Commission Tiers */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Trophy className="h-4 w-4 text-yellow-400" /> Commission Tiers
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 grid grid-cols-2 md:grid-cols-4 gap-3">
            {tiers.map((tier) => {
              const isActive = tier.level === currentTier.level;
              return (
                <div key={tier.level} className={`p-4 rounded-xl border text-center relative ${tier.bg} ${tier.border} ${isActive ? "ring-2 ring-primary/30" : ""}`}>
                  {isActive && <Badge className="absolute -top-2 left-1/2 -translate-x-1/2 text-[9px] bg-primary">Current</Badge>}
                  <div className={`text-xl font-black mb-1 ${tier.color}`}>{tier.rate}</div>
                  <div className="font-bold text-sm">{tier.level}</div>
                  <div className="text-[10px] text-muted-foreground mt-1">
                    {tier.max === null ? `${tier.min}+ referrals` : `${tier.min}–${tier.max} referrals`}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* How It Works */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold">How It Works</CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { step: "01", title: "Share your link", desc: "Copy your unique referral link and share it with friends via social media, email, or chat." },
                { step: "02", title: "Friend registers", desc: "Your friend creates an account using your link and completes KYC verification." },
                { step: "03", title: "Earn commissions", desc: "Earn a percentage of their trading fees every time they trade — for life." },
              ].map(({ step, title, desc }) => (
                <div key={step} className="flex flex-col items-center text-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-black text-primary text-sm">
                    {step}
                  </div>
                  <div>
                    <div className="font-bold text-sm">{title}</div>
                    <div className="text-xs text-muted-foreground mt-1 leading-relaxed">{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Reward History */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Gift className="h-4 w-4 text-violet-400" /> Reward History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            {rewardHistory.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No rewards yet</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Start referring friends to earn commissions</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-[10px] text-muted-foreground border-b border-border/50 uppercase tracking-wider">
                  <tr>
                    <th className="py-2 text-left">Friend</th>
                    <th className="py-2 text-right">Commission</th>
                    <th className="py-2 text-right">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {rewardHistory.map((r: any) => (
                    <tr key={r.id} className="border-b border-border/50">
                      <td className="py-2 text-muted-foreground">{r.referredUser}</td>
                      <td className="py-2 text-right font-mono font-bold text-emerald-400">+${formatPrice(r.commission)}</td>
                      <td className="py-2 text-right text-muted-foreground text-xs">{r.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
