import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import {
  Search, LayoutDashboard, Users, ShoppingCart, Activity, Database,
  Settings, ShieldAlert, Flag, TrendingUp, Vault, ArrowDownLeft,
  ArrowUpRight, Crown, Bell, Eye, Scale, Headphones, FileText,
  Lock, Code2, HardDrive, Globe, Wallet, Percent, Zap,
  BarChart3, Network, Server, Fuel, Rocket, Building2, Smartphone,
  GitBranch, RotateCcw, UserCheck, Cpu, BookOpen, Image, Gift,
  Coins, BarChart2, Heart, Terminal, MonitorCog,
  ArrowRight, X, Clock
} from "lucide-react";

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  href: string;
  icon: any;
  group: string;
  keywords?: string[];
}

const ALL_COMMANDS: CommandItem[] = [
  { id: "dashboard", label: "Dashboard", description: "Exchange command center", href: "/admin", icon: LayoutDashboard, group: "Overview", keywords: ["home", "overview", "metrics"] },
  { id: "analytics", label: "Analytics", description: "Platform analytics & KPIs", href: "/admin/analytics", icon: BarChart3, group: "Overview" },
  { id: "reports", label: "Reports", description: "Financial & operational reports", href: "/admin/reports", icon: FileText, group: "Overview" },
  { id: "users", label: "Users", description: "Manage platform users", href: "/admin/users", icon: Users, group: "Users & Access", keywords: ["accounts", "members", "customers"] },
  { id: "roles", label: "Roles & Permissions", description: "RBAC configuration", href: "/admin/roles", icon: Lock, group: "Users & Access", keywords: ["permissions", "access", "rbac"] },
  { id: "kyc", label: "KYC Center", description: "Identity verification queue", href: "/admin/kyc", icon: UserCheck, group: "Users & Access", keywords: ["identity", "verification", "aml"] },
  { id: "markets", label: "Markets", description: "Trading pair management", href: "/admin/markets", icon: Globe, group: "Exchange", keywords: ["pairs", "trading", "symbols"] },
  { id: "coins", label: "Coins", description: "Coin & token management", href: "/admin/coins", icon: Coins, group: "Exchange" },
  { id: "orders", label: "Orders", description: "Live & historical orders", href: "/admin/orders", icon: ShoppingCart, group: "Exchange" },
  { id: "trades", label: "Trades", description: "Trade history & audit", href: "/admin/trades", icon: Activity, group: "Exchange" },
  { id: "finance", label: "Finance Center", description: "Revenue, P&L, accounting", href: "/admin/finance", icon: TrendingUp, group: "Finance", keywords: ["revenue", "profit", "accounting"] },
  { id: "treasury", label: "Treasury", description: "Hot/warm/cold wallets", href: "/admin/treasury", icon: Vault, group: "Finance" },
  { id: "wallets", label: "Wallets", description: "User wallet management", href: "/admin/wallets", icon: Wallet, group: "Finance" },
  { id: "deposits", label: "Deposits", description: "Pending & completed deposits", href: "/admin/deposits", icon: ArrowDownLeft, group: "Finance" },
  { id: "withdrawals", label: "Withdrawals", description: "Withdrawal queue & processing", href: "/admin/withdrawals", icon: ArrowUpRight, group: "Finance" },
  { id: "fees", label: "Fees", description: "Fee schedule configuration", href: "/admin/fees", icon: Percent, group: "Finance" },
  { id: "vip", label: "VIP Levels", description: "VIP tier management", href: "/admin/vip", icon: Crown, group: "Finance" },
  { id: "referrals", label: "Referrals", description: "Referral program stats", href: "/admin/referrals", icon: Gift, group: "Finance" },
  { id: "engine", label: "Engine Control", description: "Matching engine management", href: "/admin/engine", icon: Zap, group: "Engine", keywords: ["matching", "engine", "restart", "halt"] },
  { id: "feature-flags", label: "Feature Flags", description: "Toggle platform features", href: "/admin/feature-flags", icon: Flag, group: "Engine", keywords: ["features", "toggle", "flags"] },
  { id: "risk", label: "Risk Engine", description: "Risk rules & circuit breakers", href: "/admin/risk", icon: ShieldAlert, group: "Risk & Compliance" },
  { id: "surveillance", label: "Surveillance", description: "Market surveillance & detection", href: "/admin/surveillance", icon: Eye, group: "Risk & Compliance" },
  { id: "compliance", label: "Compliance", description: "AML/KYC compliance center", href: "/admin/compliance", icon: Scale, group: "Risk & Compliance" },
  { id: "crm", label: "CRM", description: "Customer relationship management", href: "/admin/crm", icon: Users, group: "CRM & Support" },
  { id: "support-tickets", label: "Support Tickets", description: "Customer support queue", href: "/admin/support-tickets", icon: Headphones, group: "CRM & Support" },
  { id: "bi-dashboard", label: "BI Dashboard", description: "Business intelligence reports", href: "/admin/bi-dashboard", icon: BarChart2, group: "BI" },
  { id: "campaigns", label: "Campaigns", description: "Marketing campaigns", href: "/admin/campaigns", icon: Bell, group: "Marketing" },
  { id: "promotions", label: "Promotions", description: "Coupons & bonuses", href: "/admin/promotions", icon: Gift, group: "Marketing" },
  { id: "cms", label: "CMS", description: "Content management system", href: "/admin/cms", icon: BookOpen, group: "Content" },
  { id: "notifications", label: "Notifications", description: "Email, SMS, push config", href: "/admin/notifications", icon: Bell, group: "Content" },
  { id: "health", label: "System Health", description: "Live server health metrics", href: "/admin/health", icon: Heart, group: "System", keywords: ["uptime", "cpu", "ram", "memory"] },
  { id: "monitoring", label: "Monitoring", description: "Performance monitoring", href: "/admin/monitoring", icon: BarChart2, group: "System" },
  { id: "security-center", label: "Security Center", description: "IP blocks, sessions, events", href: "/admin/security-center", icon: Lock, group: "System", keywords: ["security", "ip", "block", "firewall"] },
  { id: "developer", label: "Developer Tools", description: "API keys, logs, webhooks", href: "/admin/developer", icon: Code2, group: "System" },
  { id: "infrastructure", label: "Infrastructure", description: "Servers, Redis, PostgreSQL", href: "/admin/infrastructure", icon: MonitorCog, group: "DevOps" },
  { id: "deployments", label: "Deployments", description: "Deployment history", href: "/admin/deployments", icon: GitBranch, group: "DevOps" },
  { id: "blockchain", label: "Blockchain", description: "Chain nodes & monitoring", href: "/admin/blockchain", icon: Network, group: "Blockchain" },
  { id: "blockchain-nodes", label: "Nodes", description: "RPC node management", href: "/admin/blockchain/nodes", icon: Server, group: "Blockchain" },
  { id: "blockchain-deposits", label: "Chain Deposits", description: "On-chain deposit queue", href: "/admin/blockchain/deposits", icon: ArrowDownLeft, group: "Blockchain" },
  { id: "blockchain-gas", label: "Gas Monitor", description: "Network gas pricing", href: "/admin/blockchain/gas", icon: Fuel, group: "Blockchain" },
  { id: "mobile-center", label: "Mobile Center", description: "Mobile app management", href: "/admin/mobile-center", icon: Smartphone, group: "Mobile" },
  { id: "settings", label: "Exchange Settings", description: "Global exchange configuration", href: "/admin/settings", icon: Settings, group: "Configuration", keywords: ["config", "smtp", "api", "limits"] },
  { id: "settings-history", label: "Settings History", description: "Config version history & rollback", href: "/admin/settings-history", icon: RotateCcw, group: "Configuration" },
  { id: "audit-logs", label: "Audit Logs", description: "All admin actions logged", href: "/admin/audit-logs", icon: Database, group: "Configuration", keywords: ["logs", "history", "audit"] },
];

const RECENT_KEY = "admin_cmd_recent";

function getRecent(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); } catch { return []; }
}
function addRecent(id: string) {
  try {
    const prev = getRecent().filter(x => x !== id);
    localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...prev].slice(0, 6)));
  } catch { }
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [, navigate] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const recent = getRecent();
  const recentItems = recent
    .map(id => ALL_COMMANDS.find(c => c.id === id))
    .filter(Boolean) as CommandItem[];

  const filtered = query.trim()
    ? ALL_COMMANDS.filter(c => {
        const q = query.toLowerCase();
        return (
          c.label.toLowerCase().includes(q) ||
          (c.description ?? "").toLowerCase().includes(q) ||
          (c.keywords ?? []).some(k => k.includes(q)) ||
          c.group.toLowerCase().includes(q)
        );
      })
    : [];

  const grouped = filtered.reduce<Record<string, CommandItem[]>>((acc, item) => {
    if (!acc[item.group]) acc[item.group] = [];
    acc[item.group].push(item);
    return acc;
  }, {});

  const flatFiltered = query.trim() ? filtered : recentItems;

  const handleOpen = useCallback(() => {
    setOpen(true);
    setQuery("");
    setCursor(0);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const handleClose = useCallback(() => {
    setOpen(false);
    setQuery("");
    setCursor(0);
  }, []);

  const handleSelect = useCallback((item: CommandItem) => {
    addRecent(item.id);
    navigate(item.href);
    handleClose();
  }, [navigate, handleClose]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        open ? handleClose() : handleOpen();
      }
      if (!open) return;
      if (e.key === "Escape") handleClose();
      if (e.key === "ArrowDown") { e.preventDefault(); setCursor(c => Math.min(c + 1, flatFiltered.length - 1)); }
      if (e.key === "ArrowUp") { e.preventDefault(); setCursor(c => Math.max(c - 1, 0)); }
      if (e.key === "Enter" && flatFiltered[cursor]) handleSelect(flatFiltered[cursor]);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, flatFiltered, cursor, handleOpen, handleClose, handleSelect]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector(`[data-idx="${cursor}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [cursor, open]);

  if (!open) {
    return (
      <button
        onClick={handleOpen}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/60 border border-border/50 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors w-full"
      >
        <Search className="h-3 w-3 shrink-0" />
        <span className="flex-1 text-left">Search admin...</span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-background/60 border border-border/50 text-[9px] font-mono font-semibold text-muted-foreground/70">
          ⌘K
        </kbd>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center pt-[10vh] px-4" onClick={handleClose}>
      <div
        className="w-full max-w-xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border/50">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => { setQuery(e.target.value); setCursor(0); }}
            placeholder="Search pages, actions, settings..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60"
          />
          {query && (
            <button onClick={() => { setQuery(""); setCursor(0); inputRef.current?.focus(); }} className="text-muted-foreground hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden sm:flex items-center px-1.5 py-0.5 rounded border border-border/50 text-[9px] font-mono text-muted-foreground/70 bg-muted/40">ESC</kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-[60vh] overflow-y-auto p-2">
          {!query.trim() && recentItems.length > 0 && (
            <div>
              <p className="px-2 pt-1 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50 flex items-center gap-1.5">
                <Clock className="h-3 w-3" /> Recent
              </p>
              {recentItems.map((item, idx) => (
                <CommandRow
                  key={item.id}
                  item={item}
                  idx={idx}
                  active={cursor === idx}
                  onSelect={handleSelect}
                  onHover={() => setCursor(idx)}
                />
              ))}
            </div>
          )}

          {query.trim() && (
            Object.entries(grouped).length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                No results for &ldquo;{query}&rdquo;
              </div>
            ) : (
              (() => {
                let globalIdx = 0;
                return Object.entries(grouped).map(([group, items]) => (
                  <div key={group}>
                    <p className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50">{group}</p>
                    {items.map(item => {
                      const idx = globalIdx++;
                      return (
                        <CommandRow
                          key={item.id}
                          item={item}
                          idx={idx}
                          active={cursor === idx}
                          onSelect={handleSelect}
                          onHover={() => setCursor(idx)}
                        />
                      );
                    })}
                  </div>
                ));
              })()
            )
          )}

          {!query.trim() && recentItems.length === 0 && (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Type to search pages, actions, and settings
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border/50 px-4 py-2 flex items-center gap-4 text-[10px] text-muted-foreground/60">
          <span className="flex items-center gap-1"><kbd className="border border-border/50 rounded px-1 bg-muted/40 font-mono">↑↓</kbd> Navigate</span>
          <span className="flex items-center gap-1"><kbd className="border border-border/50 rounded px-1 bg-muted/40 font-mono">↵</kbd> Open</span>
          <span className="flex items-center gap-1"><kbd className="border border-border/50 rounded px-1 bg-muted/40 font-mono">ESC</kbd> Close</span>
        </div>
      </div>
    </div>
  );
}

function CommandRow({
  item, idx, active, onSelect, onHover
}: { item: CommandItem; idx: number; active: boolean; onSelect: (i: CommandItem) => void; onHover: () => void }) {
  const Icon = item.icon;
  return (
    <button
      data-idx={idx}
      onClick={() => onSelect(item)}
      onMouseEnter={onHover}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
        active ? "bg-primary/10 border border-primary/20" : "hover:bg-muted border border-transparent"
      }`}
    >
      <div className={`h-7 w-7 rounded-md flex items-center justify-center shrink-0 ${active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
        <Icon className="h-3.5 w-3.5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className={`text-sm font-medium ${active ? "text-primary" : "text-foreground"}`}>{item.label}</div>
        {item.description && <div className="text-xs text-muted-foreground truncate">{item.description}</div>}
      </div>
      {active && <ArrowRight className="h-3.5 w-3.5 text-primary/50 shrink-0" />}
    </button>
  );
}
