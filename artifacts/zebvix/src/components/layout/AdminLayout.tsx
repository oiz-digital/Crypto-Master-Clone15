import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import {
  LayoutDashboard, Users, ShoppingCart, Activity, Database,
  BarChart3, Settings, ShieldAlert, LogOut, Menu, ChevronRight,
  Sun, Moon, Zap, Flag, History, TrendingUp, Vault, ArrowDownLeft,
  ArrowUpRight, Crown, Bell, Eye, Scale, Heart, Terminal, Cpu,
  Coins, Percent, Gift, Wallet, Headphones, FileText, Image,
  Lock, Code2, HardDrive, Shield, ChevronDown, Layers,
  BookOpen, BarChart2, Globe, Key, Wrench, RefreshCw, Search,
  UserCheck, AlertTriangle, DollarSign, Briefcase, Network, Server,
  Link2, SquareStack, Fuel, Rocket, Building2, Smartphone, PackageCheck,
  GitBranch, RotateCcw, Clock, MonitorCog, CloudCog
} from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: any;
  exact?: boolean;
  badge?: string;
};

type NavGroup = {
  group: string;
  links: NavItem[];
};

const adminLinks: NavGroup[] = [
  {
    group: "Overview", links: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/admin/reports", label: "Reports", icon: FileText },
    ]
  },
  {
    group: "Users & Access", links: [
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/roles", label: "Roles & Permissions", icon: Shield },
      { href: "/admin/kyc", label: "KYC", icon: UserCheck },
    ]
  },
  {
    group: "Exchange", links: [
      { href: "/admin/markets", label: "Markets", icon: Globe },
      { href: "/admin/coins", label: "Coins", icon: Coins },
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
      { href: "/admin/trades", label: "Trades", icon: Activity },
    ]
  },
  {
    group: "Finance", links: [
      { href: "/admin/finance", label: "Finance", icon: TrendingUp },
      { href: "/admin/treasury", label: "Treasury", icon: Vault },
      { href: "/admin/wallets", label: "Wallets", icon: Wallet },
      { href: "/admin/deposits", label: "Deposits", icon: ArrowDownLeft },
      { href: "/admin/withdrawals", label: "Withdrawals", icon: ArrowUpRight },
      { href: "/admin/fees", label: "Fees", icon: Percent },
      { href: "/admin/vip", label: "VIP Levels", icon: Crown },
      { href: "/admin/referrals", label: "Referrals", icon: Gift },
    ]
  },
  {
    group: "Advanced Trading", links: [
      { href: "/admin/trading-controls", label: "Trading Controls", icon: Wrench },
      { href: "/admin/earn", label: "Earn & Staking", icon: TrendingUp },
      { href: "/admin/copy-trading", label: "Copy Trading", icon: SquareStack },
      { href: "/admin/ai-trading", label: "AI Trading", icon: Cpu },
      { href: "/admin/launchpad", label: "Launchpad", icon: Rocket },
      { href: "/admin/p2p", label: "P2P Trading", icon: ArrowUpRight },
      { href: "/admin/otc", label: "OTC Desk", icon: Briefcase },
      { href: "/admin/institution", label: "Institutional", icon: Building2 },
    ]
  },
  {
    group: "Engine", links: [
      { href: "/admin/engine", label: "Engine Control", icon: Zap },
      { href: "/admin/feature-flags", label: "Feature Flags", icon: Flag },
    ]
  },
  {
    group: "Risk & Compliance", links: [
      { href: "/admin/risk", label: "Risk Engine", icon: ShieldAlert },
      { href: "/admin/surveillance", label: "Surveillance", icon: Eye },
      { href: "/admin/compliance", label: "Compliance", icon: Scale },
    ]
  },
  {
    group: "CRM & Support", links: [
      { href: "/admin/crm", label: "CRM", icon: Users },
      { href: "/admin/support-tickets", label: "Support Tickets", icon: Headphones },
    ]
  },
  {
    group: "Business Intelligence", links: [
      { href: "/admin/bi-dashboard", label: "BI Dashboard", icon: BarChart3 },
    ]
  },
  {
    group: "Marketing & Growth", links: [
      { href: "/admin/campaigns", label: "Campaigns", icon: Bell },
      { href: "/admin/marketing", label: "Marketing Center", icon: Globe },
      { href: "/admin/promotions", label: "Promotions & Coupons", icon: Gift },
      { href: "/admin/loyalty", label: "Loyalty Program", icon: Crown },
      { href: "/admin/referral-engine", label: "Referral Engine", icon: ChevronRight },
      { href: "/admin/seo", label: "SEO Management", icon: Search },
    ]
  },
  {
    group: "Content", links: [
      { href: "/admin/cms", label: "CMS", icon: BookOpen },
      { href: "/admin/media", label: "Media Library", icon: Image },
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
      { href: "/admin/support", label: "Support (Legacy)", icon: Headphones },
    ]
  },
  {
    group: "System", links: [
      { href: "/admin/health", label: "System Health", icon: Heart },
      { href: "/admin/system", label: "System Ops", icon: Terminal },
      { href: "/admin/monitoring", label: "Monitoring", icon: BarChart2 },
      { href: "/admin/security-center", label: "Security Center", icon: Lock },
      { href: "/admin/developer", label: "Developer Tools", icon: Code2 },
      { href: "/admin/backups", label: "Backups", icon: HardDrive },
    ]
  },
  {
    group: "DevOps & Infrastructure", links: [
      { href: "/admin/infrastructure", label: "Infrastructure", icon: MonitorCog },
      { href: "/admin/deployments", label: "Deployments", icon: GitBranch },
      { href: "/admin/backup-restore", label: "Backup & Restore", icon: RotateCcw },
      { href: "/admin/feature-flags", label: "Feature Flags", icon: Flag },
    ]
  },
  {
    group: "Blockchain", links: [
      { href: "/admin/blockchain", label: "Blockchain Dashboard", icon: Network, exact: true },
      { href: "/admin/blockchain/networks", label: "Networks", icon: Globe },
      { href: "/admin/blockchain/nodes", label: "Nodes", icon: Server },
      { href: "/admin/blockchain/deposits", label: "Chain Deposits", icon: ArrowDownLeft },
      { href: "/admin/blockchain/withdrawals", label: "Chain Withdrawals", icon: ArrowUpRight },
      { href: "/admin/blockchain/treasury", label: "Treasury Wallets", icon: Vault },
      { href: "/admin/blockchain/listings", label: "Listing Requests", icon: TrendingUp },
      { href: "/admin/blockchain/gas", label: "Gas Monitor", icon: Fuel },
      { href: "/admin/blockchain/logs", label: "Chain Logs", icon: Database },
    ]
  },
  {
    group: "Mobile Center", links: [
      { href: "/admin/mobile-center", label: "Mobile Dashboard", icon: Smartphone },
      { href: "/admin/mobile-devices", label: "Devices", icon: Cpu },
      { href: "/admin/mobile-push", label: "Push Notifications", icon: Bell },
      { href: "/admin/mobile-versions", label: "App Versions", icon: PackageCheck },
    ]
  },
  {
    group: "Configuration", links: [
      { href: "/admin/settings", label: "Exchange Settings", icon: Settings },
      { href: "/admin/settings-history", label: "Settings History", icon: History },
      { href: "/admin/audit-logs", label: "Audit Logs", icon: Cpu },
    ]
  },
];

type CollapsibleGroupProps = {
  group: string;
  links: NavItem[];
  location: string;
  onNavigate: () => void;
};

function CollapsibleGroup({ group, links, location, onNavigate }: CollapsibleGroupProps) {
  const isActiveGroup = links.some(l =>
    l.exact ? location === l.href : (location === l.href || location.startsWith(l.href + "/"))
  );
  const [open, setOpen] = useState(isActiveGroup);

  const isActive = (href: string, exact = false) =>
    exact ? location === href : (location === href || location.startsWith(href + "/"));

  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 hover:text-muted-foreground transition-colors"
      >
        <span>{group}</span>
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="space-y-0.5 mt-0.5">
          {links.map(({ href, label, icon: Icon, exact, badge }: NavItem) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{label}</span>
                {badge && (
                  <span className="text-[9px] font-bold bg-destructive text-destructive-foreground px-1.5 py-0.5 rounded-full">
                    {badge}
                  </span>
                )}
                {active && <ChevronRight className="h-3 w-3 text-primary/50" />}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  const Sidebar = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 flex items-center gap-3 px-4 border-b border-border/50 shrink-0">
        <div className="h-8 w-8 rounded-lg bg-destructive/20 flex items-center justify-center border border-destructive/30">
          <ShieldAlert className="h-4 w-4 text-destructive" />
        </div>
        <div>
          <div className="font-black tracking-tighter text-sm leading-none">
            ZEB<span className="text-primary">VIX</span>
          </div>
          <div className="text-[10px] font-semibold text-muted-foreground tracking-widest uppercase">Control Center</div>
        </div>
      </div>

      <div className="px-3 py-2 border-b border-border/50 shrink-0">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
          <input
            placeholder="Search admin..."
            className="w-full bg-muted/50 text-xs pl-7 pr-3 py-1.5 rounded-md border border-border/50 focus:outline-none focus:border-primary/50 placeholder:text-muted-foreground/60"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-1">
        {adminLinks.map(({ group, links }) => (
          <CollapsibleGroup
            key={group}
            group={group}
            links={links}
            location={location}
            onNavigate={() => setSidebarOpen(false)}
          />
        ))}
      </nav>

      <div className="p-3 border-t border-border/50 shrink-0 bg-card/20">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg mb-2">
          <div className="h-8 w-8 rounded-full bg-destructive/20 border border-destructive/30 flex items-center justify-center text-xs font-bold text-destructive shrink-0">
            {(user?.email?.[0] ?? "A").toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-foreground truncate">{user?.firstName || "Admin"}</div>
            <div className="text-[10px] text-muted-foreground truncate">{user?.email}</div>
          </div>
          <div className="text-[9px] font-bold bg-destructive/20 text-destructive px-1.5 py-0.5 rounded border border-destructive/30">
            ADMIN
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1">
          <Link
            href="/"
            className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors border border-border/50"
          >
            <Globe className="h-3 w-3" />
            <span>Exchange</span>
          </Link>
          <button
            onClick={logout}
            className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors border border-border/50"
          >
            <LogOut className="h-3 w-3" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-border/50 bg-card/30 fixed inset-y-0 left-0 z-30">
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

      <div className="flex-1 md:ml-64 flex flex-col min-h-screen">
        <header className="md:hidden h-14 border-b border-border/50 flex items-center justify-between px-4 bg-card/30 sticky top-0 z-20">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-muted">
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-black text-sm">ZEB<span className="text-primary">VIX</span> Admin</span>
          <div className="w-9" />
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
