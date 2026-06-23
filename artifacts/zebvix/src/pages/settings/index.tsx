import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "next-themes";
import {
  Settings, Globe, Moon, Sun, Monitor, DollarSign, Bell, Eye,
  Lock, Smartphone, Check, Save, RefreshCw, AlertCircle,
  ToggleLeft, ToggleRight, Languages, Clock, Palette
} from "lucide-react";

const languages = ["English", "中文 (Chinese)", "Español", "Français", "Deutsch", "日本語", "한국어", "Русский", "العربية", "Português"];
const currencies = ["USD", "EUR", "GBP", "JPY", "KRW", "CNY", "AUD", "CAD", "CHF", "SGD", "INR", "BRL"];
const timezones = [
  "UTC (GMT+0)", "EST (GMT-5)", "CST (GMT-6)", "PST (GMT-8)",
  "GMT+1 (London)", "GMT+2 (Paris/Berlin)", "GMT+3 (Moscow)", "GMT+4 (Dubai)",
  "GMT+5:30 (India)", "GMT+8 (Singapore/HK)", "GMT+9 (Tokyo/Seoul)", "GMT+10 (Sydney)",
];
const dateFormats = ["MM/DD/YYYY", "DD/MM/YYYY", "YYYY-MM-DD"];

type ToggleSetting = {
  label: string;
  description: string;
  key: string;
};

const notifSettings: ToggleSetting[] = [
  { label: "Price alerts", description: "Get notified when prices hit your targets", key: "priceAlerts" },
  { label: "Order fills", description: "Notify when your orders are executed", key: "orderFills" },
  { label: "Deposits & withdrawals", description: "Confirm all fund movements", key: "transfers" },
  { label: "Security events", description: "Login attempts and suspicious activity", key: "security" },
  { label: "Market news", description: "Breaking crypto and market news", key: "news" },
  { label: "Promotions", description: "Discounts, campaigns, and offers", key: "promotions" },
  { label: "Email digest", description: "Weekly account summary email", key: "digest" },
  { label: "Browser notifications", description: "Real-time browser push alerts", key: "browser" },
];

const privacySettings: ToggleSetting[] = [
  { label: "Show portfolio publicly", description: "Other users can view your profile stats", key: "publicPortfolio" },
  { label: "Show in leaderboard", description: "Appear on trading volume leaderboards", key: "leaderboard" },
  { label: "Data analytics", description: "Help improve Zebvix with anonymous usage data", key: "analytics" },
  { label: "Personalized ads", description: "Receive relevant offers based on activity", key: "personalizedAds" },
];

const displaySettings: ToggleSetting[] = [
  { label: "Compact number format", description: "Show 1.2K instead of 1,200", key: "compactNumbers" },
  { label: "Show portfolio value in header", description: "Display total balance in the navbar", key: "showBalance" },
  { label: "Animate charts", description: "Enable chart loading animations", key: "animateCharts" },
  { label: "Sound effects", description: "Play sounds on order fills and alerts", key: "sounds" },
];

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [saved, setSaved] = useState(false);
  const [activeSection, setActiveSection] = useState("general");

  const [general, setGeneral] = useState({
    language: "English",
    currency: "USD",
    timezone: "UTC (GMT+0)",
    dateFormat: "MM/DD/YYYY",
  });

  const [notifs, setNotifs] = useState<Record<string, boolean>>({
    priceAlerts: true,
    orderFills: true,
    transfers: true,
    security: true,
    news: false,
    promotions: false,
    digest: true,
    browser: false,
  });

  const [privacy, setPrivacy] = useState<Record<string, boolean>>({
    publicPortfolio: false,
    leaderboard: true,
    analytics: true,
    personalizedAds: false,
  });

  const [display, setDisplay] = useState<Record<string, boolean>>({
    compactNumbers: false,
    showBalance: true,
    animateCharts: true,
    sounds: false,
  });

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const sections = [
    { id: "general", label: "General", icon: Settings },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "privacy", label: "Privacy", icon: Eye },
    { id: "display", label: "Display", icon: Monitor },
  ];

  const ToggleRow = ({
    setting,
    state,
    onToggle,
  }: {
    setting: ToggleSetting;
    state: boolean;
    onToggle: () => void;
  }) => (
    <div className="flex items-center justify-between py-3.5 border-b border-border/20 last:border-0">
      <div>
        <p className="text-sm font-medium">{setting.label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{setting.description}</p>
      </div>
      <button
        onClick={onToggle}
        className={`relative h-6 w-11 rounded-full transition-colors shrink-0 ml-4 ${state ? "bg-primary" : "bg-muted border border-border"}`}
      >
        <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${state ? "translate-x-5" : "translate-x-0"}`} />
      </button>
    </div>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Settings className="h-6 w-6 text-primary" /> Settings
            </h1>
            <p className="text-muted-foreground text-sm mt-1">Manage your preferences and account configuration</p>
          </div>
          <Button onClick={handleSave} className="gap-2 h-9" size="sm">
            {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saved ? "Saved!" : "Save Changes"}
          </Button>
        </div>

        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar */}
          <aside className="md:w-48 shrink-0">
            <nav className="space-y-0.5 bg-card/40 border border-border/40 rounded-xl p-2">
              {sections.map(sec => (
                <button
                  key={sec.id}
                  onClick={() => setActiveSection(sec.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left ${
                    activeSection === sec.id
                      ? "bg-primary/10 text-primary border border-primary/20"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <sec.icon className="h-4 w-4 shrink-0" />
                  {sec.label}
                </button>
              ))}
            </nav>
          </aside>

          {/* Content */}
          <div className="flex-1 min-w-0">
            {/* General */}
            {activeSection === "general" && (
              <div className="bg-card/50 border border-border/50 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-border/30 bg-muted/20 flex items-center gap-2">
                  <Globe className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-sm">General Settings</span>
                </div>
                <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                      <Languages className="h-3 w-3" /> Language
                    </label>
                    <select
                      value={general.language}
                      onChange={e => setGeneral(g => ({ ...g, language: e.target.value }))}
                      className="w-full h-9 rounded-lg border border-border/50 bg-muted/40 px-3 text-sm text-foreground"
                    >
                      {languages.map(l => <option key={l}>{l}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                      <DollarSign className="h-3 w-3" /> Display Currency
                    </label>
                    <select
                      value={general.currency}
                      onChange={e => setGeneral(g => ({ ...g, currency: e.target.value }))}
                      className="w-full h-9 rounded-lg border border-border/50 bg-muted/40 px-3 text-sm text-foreground"
                    >
                      {currencies.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Timezone
                    </label>
                    <select
                      value={general.timezone}
                      onChange={e => setGeneral(g => ({ ...g, timezone: e.target.value }))}
                      className="w-full h-9 rounded-lg border border-border/50 bg-muted/40 px-3 text-sm text-foreground"
                    >
                      {timezones.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Date Format</label>
                    <select
                      value={general.dateFormat}
                      onChange={e => setGeneral(g => ({ ...g, dateFormat: e.target.value }))}
                      className="w-full h-9 rounded-lg border border-border/50 bg-muted/40 px-3 text-sm text-foreground"
                    >
                      {dateFormats.map(f => <option key={f}>{f}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Appearance */}
            {activeSection === "appearance" && (
              <div className="bg-card/50 border border-border/50 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-border/30 bg-muted/20 flex items-center gap-2">
                  <Palette className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-sm">Appearance</span>
                </div>
                <div className="p-6 space-y-6">
                  <div>
                    <p className="text-sm font-semibold mb-3">Theme</p>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { value: "dark", label: "Dark", icon: Moon },
                        { value: "light", label: "Light", icon: Sun },
                        { value: "system", label: "System", icon: Monitor },
                      ].map(t => (
                        <button
                          key={t.value}
                          onClick={() => setTheme(t.value)}
                          className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                            theme === t.value ? "border-primary bg-primary/10" : "border-border/50 bg-muted/30 hover:border-border"
                          }`}
                        >
                          <t.icon className={`h-5 w-5 ${theme === t.value ? "text-primary" : "text-muted-foreground"}`} />
                          <span className={`text-sm font-medium ${theme === t.value ? "text-primary" : "text-muted-foreground"}`}>{t.label}</span>
                          {theme === t.value && <Check className="h-3.5 w-3.5 text-primary" />}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-semibold mb-3">Accent Color</p>
                    <div className="flex flex-wrap gap-2">
                      {["#6366f1", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4"].map(color => (
                        <button
                          key={color}
                          className="h-8 w-8 rounded-full border-2 border-transparent hover:border-white transition-all ring-offset-background"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">Custom accent colors coming soon</p>
                  </div>
                </div>
              </div>
            )}

            {/* Notifications */}
            {activeSection === "notifications" && (
              <div className="bg-card/50 border border-border/50 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-border/30 bg-muted/20 flex items-center gap-2">
                  <Bell className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-sm">Notification Preferences</span>
                </div>
                <div className="px-6 py-2">
                  {notifSettings.map(setting => (
                    <ToggleRow
                      key={setting.key}
                      setting={setting}
                      state={notifs[setting.key]}
                      onToggle={() => setNotifs(n => ({ ...n, [setting.key]: !n[setting.key] }))}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Privacy */}
            {activeSection === "privacy" && (
              <div className="bg-card/50 border border-border/50 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-border/30 bg-muted/20 flex items-center gap-2">
                  <Eye className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-sm">Privacy Settings</span>
                </div>
                <div className="px-6 py-2">
                  {privacySettings.map(setting => (
                    <ToggleRow
                      key={setting.key}
                      setting={setting}
                      state={privacy[setting.key]}
                      onToggle={() => setPrivacy(n => ({ ...n, [setting.key]: !n[setting.key] }))}
                    />
                  ))}
                </div>
                <div className="px-6 pb-5 mt-2">
                  <div className="bg-muted/30 border border-border/30 rounded-lg p-4 flex gap-3">
                    <AlertCircle className="h-4 w-4 text-yellow-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium">Data Deletion Request</p>
                      <p className="text-xs text-muted-foreground mt-0.5">To request complete deletion of your data, contact support. This is irreversible and will close your account.</p>
                      <Button variant="destructive" size="sm" className="mt-3 h-7 text-xs">Request Data Deletion</Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Display */}
            {activeSection === "display" && (
              <div className="bg-card/50 border border-border/50 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-border/30 bg-muted/20 flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-sm">Display Preferences</span>
                </div>
                <div className="px-6 py-2">
                  {displaySettings.map(setting => (
                    <ToggleRow
                      key={setting.key}
                      setting={setting}
                      state={display[setting.key]}
                      onToggle={() => setDisplay(n => ({ ...n, [setting.key]: !n[setting.key] }))}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Save footer */}
            <div className="flex items-center justify-between mt-4 p-4 bg-muted/20 border border-border/30 rounded-xl">
              <p className="text-xs text-muted-foreground">Changes are applied immediately after saving</p>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="gap-1.5 h-8 text-xs">
                  <RefreshCw className="h-3.5 w-3.5" /> Reset to Defaults
                </Button>
                <Button size="sm" className="gap-1.5 h-8" onClick={handleSave}>
                  {saved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                  {saved ? "Saved!" : "Save"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
