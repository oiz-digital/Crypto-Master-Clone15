import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuth } from "@/hooks/useAuth";
import { useUpdateProfile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { User, Mail, Phone, Globe, Clock, DollarSign, Camera, CheckCircle2, AlertCircle, Save } from "lucide-react";

const COUNTRIES = ["United States", "United Kingdom", "Germany", "France", "Japan", "China", "India", "Canada", "Australia", "Singapore", "Other"];
const LANGUAGES = ["English", "Mandarin", "Spanish", "French", "German", "Japanese", "Korean", "Arabic", "Portuguese"];
const TIMEZONES = ["UTC-12", "UTC-8 (PST)", "UTC-5 (EST)", "UTC+0 (GMT)", "UTC+1 (CET)", "UTC+3", "UTC+5:30 (IST)", "UTC+8 (CST)", "UTC+9 (JST)", "UTC+10 (AEST)"];
const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "CNY", "KRW", "INR", "AUD", "CAD", "SGD"];

export default function ProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const updateProfile = useUpdateProfile();

  const [username, setUsername] = useState("");
  const [email] = useState((user as any)?.email ?? "");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("United States");
  const [language, setLanguage] = useState("English");
  const [timezone, setTimezone] = useState("UTC+0 (GMT)");
  const [currency, setCurrency] = useState("USD");
  const [bio, setBio] = useState("");

  useEffect(() => {
    if (user) {
      setUsername((user as any)?.username ?? "");
      setPhone((user as any)?.phone ?? "");
      setCountry((user as any)?.country ?? "United States");
    }
  }, [user]);

  function handleSave() {
    updateProfile.mutate(
      { data: { username, phone, country } } as any,
      {
        onSuccess: () => toast({ title: "Profile updated", description: "Your changes have been saved successfully." }),
        onError: (err: any) => toast({ variant: "destructive", title: "Update failed", description: err?.data?.message }),
      }
    );
  }

  const kycStatus = (user as any)?.kycStatus ?? "pending";
  const initials = username ? username.slice(0, 2).toUpperCase() : (email ? email.slice(0, 2).toUpperCase() : "ZV");

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 max-w-3xl">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Profile</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Manage your personal information and preferences</p>
          </div>
          <Button size="sm" className="h-8 gap-1.5 text-xs font-bold" onClick={handleSave} disabled={updateProfile.isPending}>
            <Save className="h-3.5 w-3.5" />
            {updateProfile.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>

        {/* Avatar + Status */}
        <Card className="glass-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 border-2 border-primary/30 flex items-center justify-center text-2xl font-black text-primary">
                  {initials}
                </div>
                <button className="absolute -bottom-2 -right-2 h-7 w-7 rounded-full bg-primary flex items-center justify-center border-2 border-background hover:bg-primary/90 transition-colors">
                  <Camera className="h-3 w-3 text-primary-foreground" />
                </button>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="text-lg font-black">{username || "Set username"}</h2>
                  <Badge variant="outline" className={`text-xs ${
                    kycStatus === "approved" ? "text-emerald-400 border-emerald-400/30 bg-emerald-400/5" :
                    kycStatus === "pending" ? "text-yellow-400 border-yellow-400/30 bg-yellow-400/5" :
                    "text-muted-foreground"
                  }`}>
                    {kycStatus === "approved" ? <CheckCircle2 className="h-3 w-3 mr-1" /> : <AlertCircle className="h-3 w-3 mr-1" />}
                    KYC {kycStatus}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{email}</p>
                <p className="text-xs text-muted-foreground mt-1">Member since {new Date().getFullYear()}</p>
              </div>
              <div className="hidden md:flex flex-col items-end gap-1">
                <div className="text-xs text-muted-foreground">User ID</div>
                <div className="text-xs font-mono font-bold text-muted-foreground">#{String((user as any)?.id ?? "000001").padStart(6, "0")}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Personal Information */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <User className="h-4 w-4 text-primary" /> Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">Username</Label>
              <Input value={username} onChange={(e) => setUsername(e.target.value)}
                placeholder="Your username" className="h-10 bg-muted/40 border-border/50 focus:border-primary" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">Email Address</Label>
              <div className="relative">
                <Input value={email} readOnly className="h-10 bg-muted/20 border-border/30 text-muted-foreground pr-20" />
                <Badge className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] bg-emerald-500/10 text-emerald-400 border-emerald-500/20">Verified</Badge>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">Phone Number</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 234 567 8900" className="h-10 bg-muted/40 border-border/50 focus:border-primary" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium">Country / Region</Label>
              <Select value={country} onValueChange={setCountry}>
                <SelectTrigger className="h-10 bg-muted/40 border-border/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label className="text-xs text-muted-foreground font-medium">Bio</Label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell us a bit about yourself..."
                className="w-full h-20 px-3 py-2.5 text-sm bg-muted/40 border border-border/50 rounded-lg resize-none focus:outline-none focus:border-primary text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </CardContent>
        </Card>

        {/* Preferences */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Globe className="h-4 w-4 text-primary" /> Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                <Globe className="h-3 w-3" /> Language
              </Label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="h-10 bg-muted/40 border-border/50 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                <Clock className="h-3 w-3" /> Timezone
              </Label>
              <Select value={timezone} onValueChange={setTimezone}>
                <SelectTrigger className="h-10 bg-muted/40 border-border/50 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                <DollarSign className="h-3 w-3" /> Display Currency
              </Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger className="h-10 bg-muted/40 border-border/50 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="glass-card border-red-500/20">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold text-red-400">Danger Zone</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-red-500/5 border border-red-500/20">
              <div>
                <div className="font-semibold text-sm">Deactivate Account</div>
                <div className="text-xs text-muted-foreground mt-0.5">Temporarily disable your account and halt all activity</div>
              </div>
              <Button variant="outline" size="sm" className="text-red-400 border-red-400/30 hover:bg-red-400/10 shrink-0">
                Deactivate
              </Button>
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl bg-red-500/5 border border-red-500/20">
              <div>
                <div className="font-semibold text-sm">Delete Account</div>
                <div className="text-xs text-muted-foreground mt-0.5">Permanently delete your account and all associated data</div>
              </div>
              <Button variant="outline" size="sm" className="text-red-400 border-red-400/30 hover:bg-red-400/10 shrink-0">
                Delete
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
