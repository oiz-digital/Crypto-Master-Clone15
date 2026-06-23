import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useListNotifications } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { 
  LayoutDashboard, TrendingUp, Wallet, Briefcase, ClipboardList,
  User, Shield, Key, Bell, Users, LogOut, Menu, X,
  CandlestickChart, ChevronRight, Sun, Moon, ChevronDown,
  Settings, Headphones, ShieldCheck, Download, Zap,
  Rocket, ArrowRightLeft, Building2, Crown, Bot, Copy,
  AlertTriangle, BarChart3, Lightbulb, Trophy, Lock, Cpu,
  DollarSign, Globe, Gift
} from "lucide-react";
import { useTheme } from "next-themes";

type NavItem = { href: string; label: string; icon: any };
type NavSection = { title: string; items: NavItem[] };

const navSections: NavSection[] = [
  {
    title: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/markets", label: "Markets", icon: TrendingUp },
      { href: "/portfolio", label: "Portfolio", icon: Briefcase },
    ],
  },
  {
    title: "Trading",
    items: [
      { href: "/trade/BTCUSDT", label: "Spot Trade", icon: CandlestickChart },
      { href: "/futures", label: "Futures", icon: Zap },
      { href: "/margin", label: "Margin", icon: DollarSign },
      { href: "/orders", label: "Orders", icon: ClipboardList },
    ],
  },
  {
    title: "Earn & DeFi",
    items: [
      { href: "/earn", label: "Earn", icon: TrendingUp },
      { href: "/staking", label: "Staking", icon: Lock },
      { href: "/copy-trading", label: "Copy Trading", icon: Copy },
      { href: "/ai-trading", label: "AI Trading", icon: Bot },
    ],
  },
  {
    title: "Finance",
    items: [
      { href: "/wallet", label: "Wallet", icon: Wallet },
      { href: "/deposit", label: "Deposit", icon: ArrowRightLeft },
      { href: "/referral", label: "Referral", icon: Gift },
    ],
  },
  {
    title: "More",
    items: [
      { href: "/p2p", label: "P2P Trading", icon: ArrowRightLeft },
      { href: "/otc", label: "OTC Desk", icon: Building2 },
      { href: "/launchpad", label: "Launchpad", icon: Rocket },
      { href: "/vip", label: "VIP Program", icon: Crown },
      { href: "/institution", label: "Institutional", icon: Building2 },
    ],
  },
  {
    title: "Discover",
    items: [
      { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
      { href: "/insights", label: "Insights", icon: Lightbulb },
      { href: "/alerts", label: "Alerts", icon: AlertTriangle },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/notifications", label: "Notifications", icon: Bell },
      { href: "/profile", label: "Profile", icon: User },
      { href: "/security", label: "Security", icon: Shield },
      { href: "/kyc", label: "KYC Verification", icon: ShieldCheck },
      { href: "/api-keys", label: "API Keys", icon: Key },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
  {
    title: "Resources",
    items: [
      { href: "/support", label: "Support", icon: Headphones },
      { href: "/download", label: "Download App", icon: Download },
    ],
  },
];

export function DashboardLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const { data: notificationsData } = useListNotifications({ limit: 5 });
  const unreadCount = (notificationsData as any)?.unreadCount ?? 0;

  function toggleSection(title: string) {
    setCollapsedSections(prev => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  }

  const isActive = (href: string) =>
    href === "/trade/BTCUSDT" ? location.startsWith("/trade") : location === href;

  const NavLink = ({ href, label, icon: Icon }: NavItem) => {
    const active = isActive(href);
    return (
      <Link
        href={href}
        onClick={() => setSidebarOpen(false)}
        className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all group ${
          active
            ? "bg-primary/10 text-primary border border-primary/20 shadow-sm"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        <Icon className={`h-4 w-4 shrink-0 transition-transform ${active ? "" : "group-hover:scale-110"}`} />
        <span className="flex-1">{label}</span>
        {active && <ChevronRight className="h-3 w-3 text-primary/50" />}
        {label === "Notifications" && unreadCount > 0 && (
          <span className="ml-auto h-5 min-w-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center px-1">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Link>
    );
  };

  const Sidebar = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 flex items-center px-4 border-b border-border/50 shrink-0">
        <Link href="/" className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center">
            <CandlestickChart className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-black tracking-tighter text-lg">
            ZEB<span className="text-primary">VIX</span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navSections.map(({ title, items }) => {
          const collapsed = collapsedSections.has(title);
          const sectionActive = items.some(i => isActive(i.href));
          return (
            <div key={title}>
              <button
                onClick={() => toggleSection(title)}
                className="w-full flex items-center justify-between px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 hover:text-muted-foreground transition-colors"
              >
                <span>{title}</span>
                <ChevronDown className={`h-3 w-3 transition-transform ${collapsed ? "-rotate-90" : ""}`} />
              </button>
              {!collapsed && (
                <div className="space-y-0.5 mt-0.5">
                  {items.map(item => <NavLink key={item.href} {...item} />)}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border/50 shrink-0">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg mb-1">
          <div className="h-8 w-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-xs font-bold text-primary shrink-0">
            {(user?.email?.[0] ?? "U").toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-foreground truncate">{user?.firstName || "Trader"}</div>
            <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
          </div>
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={logout}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border/50 bg-card/30 fixed inset-y-0 left-0 z-30">
        <Sidebar />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-card border-r border-border/50 z-50">
            <Sidebar />
          </aside>
        </div>
      )}

      <div className="flex-1 md:ml-60 flex flex-col min-h-screen">
        <header className="md:hidden h-14 border-b border-border/50 flex items-center justify-between px-4 bg-card/30 backdrop-blur-sm sticky top-0 z-20">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/" className="font-black tracking-tighter text-base">
            ZEB<span className="text-primary">VIX</span>
          </Link>
          <Link href="/notifications" className="relative p-2 rounded-lg hover:bg-muted transition-colors">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </Link>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-y-auto">
          <div className="mx-auto max-w-7xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
