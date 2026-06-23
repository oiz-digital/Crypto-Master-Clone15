import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useGetWalletBalances, useListNotifications } from "@workspace/api-client-react";
import { formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";
import {
  Moon, Sun, Bell, User as UserIcon, CandlestickChart, TrendingUp, LogOut,
  LayoutDashboard, Wallet, Briefcase, ClipboardList, Settings, ShieldAlert,
  Headphones, Download, ShieldCheck, ChevronDown, Zap, Lock, Copy, Bot,
  ArrowRightLeft, Building2, Crown, Rocket, Trophy, Lightbulb, AlertTriangle,
  DollarSign, BarChart3, Globe
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel
} from "@/components/ui/dropdown-menu";

type MenuItem = { href: string; label: string; icon: any; desc?: string };

const tradeItems: MenuItem[] = [
  { href: "/trade/BTCUSDT", label: "Spot Trading", icon: CandlestickChart, desc: "Buy & sell crypto" },
  { href: "/futures", label: "Futures", icon: Zap, desc: "USDT perpetual contracts" },
  { href: "/margin", label: "Margin", icon: DollarSign, desc: "Leveraged trading" },
  { href: "/copy-trading", label: "Copy Trading", icon: Copy, desc: "Follow top traders" },
  { href: "/ai-trading", label: "AI Trading", icon: Bot, desc: "Automated strategies" },
];

const earnItems: MenuItem[] = [
  { href: "/earn", label: "Flexible Earn", icon: TrendingUp, desc: "Daily interest rewards" },
  { href: "/staking", label: "Staking", icon: Lock, desc: "Lock & earn APY" },
  { href: "/launchpad", label: "Launchpad", icon: Rocket, desc: "Early token access" },
  { href: "/p2p", label: "P2P Trading", icon: ArrowRightLeft, desc: "Direct peer trades" },
];

const moreItems: MenuItem[] = [
  { href: "/otc", label: "OTC Desk", icon: Building2, desc: "Large block trades" },
  { href: "/vip", label: "VIP Program", icon: Crown, desc: "Exclusive benefits" },
  { href: "/institution", label: "Institutional", icon: Building2, desc: "Corporate accounts" },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy, desc: "Top traders" },
  { href: "/insights", label: "Market Insights", icon: Lightbulb, desc: "Trends & analysis" },
  { href: "/alerts", label: "Price Alerts", icon: AlertTriangle, desc: "Never miss a move" },
];

function NavDropdown({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1 h-8 px-3 text-sm font-medium text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
      >
        {label}
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 w-64 bg-card border border-border/50 rounded-xl shadow-xl overflow-hidden z-50">
          <div className="p-1.5 grid grid-cols-1 gap-0.5">
            {items.map(item => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors group"
              >
                <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center shrink-0 group-hover:bg-primary/10 transition-colors">
                  <item.icon className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <div>
                  <div className="text-sm font-medium text-foreground">{item.label}</div>
                  {item.desc && <div className="text-xs text-muted-foreground">{item.desc}</div>}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [location] = useLocation();

  const { data: wallet } = useGetWalletBalances({ query: { enabled: !!user } as any });
  const { data: notificationsData } = useListNotifications(undefined, { query: { enabled: !!user } as any });

  const unreadCount = (notificationsData as any)?.unreadCount ?? ((notificationsData as any)?.data ?? []).filter((n: any) => !n.isRead).length;
  const totalUsdt = (wallet as any)?.totalUsdtValue ?? 0;

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/90 backdrop-blur-md">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2 mr-2">
            <div className="h-7 w-7 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
              <CandlestickChart className="h-4 w-4 text-primary" />
            </div>
            <span className="font-black text-base tracking-tighter">
              ZEB<span className="text-primary">VIX</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-0.5">
            <Link href="/markets">
              <Button variant="ghost" size="sm" className="h-8 px-3 text-sm font-medium text-muted-foreground hover:text-foreground">
                <TrendingUp className="h-3.5 w-3.5 mr-1.5" /> Markets
              </Button>
            </Link>
            <NavDropdown label="Trade" items={tradeItems} />
            <NavDropdown label="Earn" items={earnItems} />
            <NavDropdown label="More" items={moreItems} />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {!user ? (
            <div className="flex items-center gap-2">
              <Link href="/auth/login">
                <Button variant="ghost" size="sm" className="h-8 px-3 text-sm font-medium">Sign In</Button>
              </Link>
              <Link href="/auth/register">
                <Button size="sm" className="h-8 px-3 text-sm font-bold shadow-sm shadow-primary/20">Get Started</Button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              {totalUsdt > 0 && (
                <div className="hidden md:flex items-center px-2.5 py-1 rounded-lg bg-muted/50 border border-border/50">
                  <span className="text-xs font-mono font-semibold">${formatPrice(totalUsdt)}</span>
                </div>
              )}

              <Link href="/notifications" className="relative h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="h-8 w-8 flex items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-primary hover:bg-primary/20 transition-colors text-xs font-bold">
                    {(user.email?.[0] ?? "U").toUpperCase()}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-3 py-2 border-b border-border/50">
                    <p className="text-xs font-semibold truncate">{user.firstName || user.email}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{user.email}</p>
                  </div>

                  <DropdownMenuLabel className="text-[10px] text-muted-foreground uppercase tracking-widest px-3 pt-2 pb-0.5 font-medium">Trading</DropdownMenuLabel>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard" className="flex items-center gap-2"><LayoutDashboard className="h-3.5 w-3.5" /> Dashboard</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/wallet" className="flex items-center gap-2"><Wallet className="h-3.5 w-3.5" /> Wallet</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/portfolio" className="flex items-center gap-2"><Briefcase className="h-3.5 w-3.5" /> Portfolio</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/orders" className="flex items-center gap-2"><ClipboardList className="h-3.5 w-3.5" /> Orders</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/futures" className="flex items-center gap-2"><Zap className="h-3.5 w-3.5" /> Futures</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/earn" className="flex items-center gap-2"><TrendingUp className="h-3.5 w-3.5" /> Earn</Link>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="text-[10px] text-muted-foreground uppercase tracking-widest px-3 pt-2 pb-0.5 font-medium">Account</DropdownMenuLabel>
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="flex items-center gap-2"><Settings className="h-3.5 w-3.5" /> Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/kyc" className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5" /> KYC Verification</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/vip" className="flex items-center gap-2"><Crown className="h-3.5 w-3.5" /> VIP Program</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/alerts" className="flex items-center gap-2"><AlertTriangle className="h-3.5 w-3.5" /> Price Alerts</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings" className="flex items-center gap-2"><Settings className="h-3.5 w-3.5" /> Settings</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/support" className="flex items-center gap-2"><Headphones className="h-3.5 w-3.5" /> Support</Link>
                  </DropdownMenuItem>

                  {user.role === "admin" && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/admin" className="flex items-center gap-2 text-destructive"><ShieldAlert className="h-3.5 w-3.5" /> Admin Panel</Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="flex items-center gap-2 text-destructive cursor-pointer">
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
