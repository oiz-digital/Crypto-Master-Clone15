import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Plus, Search, Flag, Trash2, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';

const API = '/api/v1/admin/feature-flags';

function useAuthHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('accessToken')}`, 'Content-Type': 'application/json' };
}

const CATEGORIES = ['general', 'trading', 'wallet', 'kyc', 'auth', 'admin', 'api', 'ui', 'risk', 'compliance', 'maintenance'];

// Enterprise default flags — seeded on first load if none exist
const ENTERPRISE_FLAGS = [
  // Trading
  { key: 'trading.enabled', name: 'Trading Enabled', description: 'Master switch — enables all spot trading', category: 'trading', enabled: true, rolloutPercent: 100 },
  { key: 'trading.margin', name: 'Margin Trading', description: 'Enable margin trading for eligible users', category: 'trading', enabled: false, rolloutPercent: 0 },
  { key: 'trading.futures', name: 'Futures Trading', description: 'Enable futures/perpetual contracts', category: 'trading', enabled: false, rolloutPercent: 0 },
  { key: 'trading.copy_trading', name: 'Copy Trading', description: 'Allow users to copy top traders automatically', category: 'trading', enabled: false, rolloutPercent: 0 },
  { key: 'trading.ai_trading', name: 'AI Trading Bots', description: 'Enable AI-powered automated trading bots', category: 'trading', enabled: false, rolloutPercent: 0 },
  { key: 'trading.stop_loss', name: 'Stop-Loss Orders', description: 'Enable stop-loss order type', category: 'trading', enabled: true, rolloutPercent: 100 },
  { key: 'trading.oco', name: 'OCO Orders', description: 'One-cancels-the-other order type', category: 'trading', enabled: true, rolloutPercent: 100 },
  // Wallet
  { key: 'wallet.deposit', name: 'Deposits', description: 'Allow users to deposit funds', category: 'wallet', enabled: true, rolloutPercent: 100 },
  { key: 'wallet.withdrawal', name: 'Withdrawals', description: 'Allow users to withdraw funds', category: 'wallet', enabled: true, rolloutPercent: 100 },
  { key: 'wallet.internal_transfer', name: 'Internal Transfers', description: 'Allow transfers between users', category: 'wallet', enabled: true, rolloutPercent: 100 },
  { key: 'wallet.earn', name: 'Earn / Staking', description: 'Enable earn products and staking', category: 'wallet', enabled: false, rolloutPercent: 0 },
  { key: 'wallet.crypto_deposit', name: 'Crypto Deposits', description: 'Enable on-chain crypto deposits', category: 'wallet', enabled: true, rolloutPercent: 100 },
  { key: 'wallet.fiat_deposit', name: 'Fiat Deposits', description: 'Enable fiat currency deposits', category: 'wallet', enabled: false, rolloutPercent: 0 },
  // Auth / Registration
  { key: 'auth.registration', name: 'User Registration', description: 'Allow new user sign-ups', category: 'auth', enabled: true, rolloutPercent: 100 },
  { key: 'auth.email_verification', name: 'Email Verification', description: 'Require email verification on register', category: 'auth', enabled: true, rolloutPercent: 100 },
  { key: 'auth.2fa_required', name: '2FA Required', description: 'Force 2FA for all users (high-security mode)', category: 'auth', enabled: false, rolloutPercent: 0 },
  { key: 'auth.oauth_google', name: 'Google OAuth', description: 'Sign in with Google', category: 'auth', enabled: false, rolloutPercent: 0 },
  { key: 'auth.referral', name: 'Referral Program', description: 'Enable referral codes and commission tracking', category: 'auth', enabled: true, rolloutPercent: 100 },
  // KYC / Compliance
  { key: 'kyc.required', name: 'KYC Required', description: 'Require KYC before trading or withdrawing', category: 'kyc', enabled: false, rolloutPercent: 0 },
  { key: 'kyc.level1', name: 'KYC Level 1', description: 'Enable basic identity verification', category: 'kyc', enabled: true, rolloutPercent: 100 },
  { key: 'kyc.level2', name: 'KYC Level 2', description: 'Enable advanced verification with documents', category: 'kyc', enabled: true, rolloutPercent: 100 },
  { key: 'kyc.level3', name: 'KYC Level 3', description: 'Enable full enterprise-grade verification', category: 'kyc', enabled: false, rolloutPercent: 0 },
  { key: 'kyc.aml_check', name: 'AML Check', description: 'Auto-run AML screening on high-value transactions', category: 'kyc', enabled: false, rolloutPercent: 0 },
  { key: 'kyc.pep_check', name: 'PEP Check', description: 'Politically exposed persons screening', category: 'kyc', enabled: false, rolloutPercent: 0 },
  { key: 'kyc.sanctions_check', name: 'Sanctions Check', description: 'Sanctions list screening (OFAC, UN, EU)', category: 'kyc', enabled: false, rolloutPercent: 0 },
  { key: 'kyc.travel_rule', name: 'Travel Rule', description: 'FATF travel rule compliance for transfers >$1000', category: 'kyc', enabled: false, rolloutPercent: 0 },
  // Risk
  { key: 'risk.circuit_breaker', name: 'Circuit Breaker', description: 'Auto-halt markets on extreme price swings', category: 'risk', enabled: true, rolloutPercent: 100 },
  { key: 'risk.fat_finger_protection', name: 'Fat Finger Protection', description: 'Reject orders with extreme price deviation', category: 'risk', enabled: true, rolloutPercent: 100 },
  { key: 'risk.self_trade_prevention', name: 'Self-Trade Prevention', description: 'Block users from trading against themselves', category: 'risk', enabled: true, rolloutPercent: 100 },
  { key: 'risk.duplicate_order_detection', name: 'Duplicate Order Detection', description: 'Reject duplicate clientOrderId within 60s', category: 'risk', enabled: true, rolloutPercent: 100 },
  { key: 'risk.market_surveillance', name: 'Market Surveillance', description: 'Auto-run pattern detection (wash trading, spoofing)', category: 'risk', enabled: true, rolloutPercent: 100 },
  { key: 'risk.auto_freeze', name: 'Auto-Freeze High Risk', description: 'Automatically freeze accounts exceeding risk score threshold', category: 'risk', enabled: false, rolloutPercent: 0 },
  // UI
  { key: 'ui.dark_mode', name: 'Dark Mode', description: 'Allow users to switch to dark theme', category: 'ui', enabled: true, rolloutPercent: 100 },
  { key: 'ui.trading_chart', name: 'TradingView Chart', description: 'Show TradingView chart in trading terminal', category: 'ui', enabled: true, rolloutPercent: 100 },
  { key: 'ui.portfolio_tracker', name: 'Portfolio Tracker', description: 'Show P&L and allocation charts', category: 'ui', enabled: true, rolloutPercent: 100 },
  { key: 'ui.announcement_banner', name: 'Announcement Banner', description: 'Show system announcement banner on top', category: 'ui', enabled: false, rolloutPercent: 0 },
  // Maintenance / System
  { key: 'maintenance.mode', name: 'Maintenance Mode', description: 'Show maintenance page to all users — blocks trading', category: 'maintenance', enabled: false, rolloutPercent: 0 },
  { key: 'maintenance.api_read_only', name: 'API Read-Only Mode', description: 'Allow reads but block all writes (emergency)', category: 'maintenance', enabled: false, rolloutPercent: 0 },
  { key: 'maintenance.withdrawals_paused', name: 'Withdrawals Paused', description: 'Emergency pause all withdrawal processing', category: 'maintenance', enabled: false, rolloutPercent: 0 },
  // API
  { key: 'api.public_access', name: 'Public API Access', description: 'Allow unauthenticated access to market data endpoints', category: 'api', enabled: true, rolloutPercent: 100 },
  { key: 'api.websocket', name: 'WebSocket Gateway', description: 'Enable real-time WebSocket connections', category: 'api', enabled: true, rolloutPercent: 100 },
  { key: 'api.rate_limiting', name: 'Rate Limiting', description: 'Enable per-IP and per-user rate limiting', category: 'api', enabled: true, rolloutPercent: 100 },
];

const CATEGORY_ICONS: Record<string, string> = {
  trading: '📈', wallet: '💰', auth: '🔐', kyc: '🪪', risk: '🛡️',
  compliance: '⚖️', ui: '🎨', maintenance: '🔧', api: '🔌', admin: '⚙️', general: '🏷️',
};

const CRITICAL_FLAGS = ['maintenance.mode', 'auth.registration', 'trading.enabled', 'wallet.withdrawal', 'wallet.deposit', 'maintenance.api_read_only'];

export default function AdminFeatureFlagsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useAuthHeaders();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [form, setForm] = useState({ key: '', name: '', description: '', category: 'general', rolloutPercent: 100, enabled: false });

  const { data: flags = [], isLoading } = useQuery<any[]>({
    queryKey: ['feature-flags', search, categoryFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (categoryFilter) params.set('category', categoryFilter);
      return fetch(`${API}/?${params}`, { headers }).then(r => r.json());
    },
  });

  const toggle = useMutation({
    mutationFn: ({ key, critical }: { key: string; critical: boolean }) => {
      if (critical) {
        const flag = flags.find((f: any) => f.key === key);
        const action = flag?.enabled ? 'DISABLE' : 'ENABLE';
        if (!confirm(`⚠️ CRITICAL FLAG\n\nAre you sure you want to ${action} "${key}"?\n\nThis may affect all users immediately.`)) {
          throw new Error('Cancelled');
        }
      }
      return fetch(`${API}/${key}/toggle`, { method: 'POST', headers }).then(r => r.json());
    },
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ['feature-flags'] });
      toast({ title: `Flag ${d.enabled ? 'enabled' : 'disabled'}: ${d.key}` });
    },
    onError: (e: any) => { if (e.message !== 'Cancelled') toast({ title: e.message || 'Error', variant: 'destructive' }); },
  });

  const deleteFlag = useMutation({
    mutationFn: (key: string) => fetch(`${API}/${key}`, { method: 'DELETE', headers }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['feature-flags'] }); toast({ title: 'Feature flag deleted' }); },
  });

  const createFlag = useMutation({
    mutationFn: () => fetch(`${API}/`, { method: 'POST', headers, body: JSON.stringify(form) }).then(r => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['feature-flags'] });
      toast({ title: 'Feature flag created' });
      setShowCreate(false);
      setForm({ key: '', name: '', description: '', category: 'general', rolloutPercent: 100, enabled: false });
    },
    onError: (e: any) => toast({ title: e.message || 'Failed', variant: 'destructive' }),
  });

  const seedEnterpriseFlags = async () => {
    setSeeding(true);
    let created = 0;
    const existing = new Set((flags as any[]).map((f: any) => f.key));
    for (const flag of ENTERPRISE_FLAGS) {
      if (!existing.has(flag.key)) {
        try {
          await fetch(`${API}/`, { method: 'POST', headers, body: JSON.stringify(flag) });
          created++;
        } catch { /* skip */ }
      }
    }
    setSeeding(false);
    qc.invalidateQueries({ queryKey: ['feature-flags'] });
    toast({ title: `✅ Seeded ${created} enterprise flags`, description: `${ENTERPRISE_FLAGS.length - created} already existed` });
  };

  const groupedFlags = (flags as any[]).reduce((acc: Record<string, any[]>, flag: any) => {
    const cat = flag.category || 'general';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(flag);
    return acc;
  }, {});

  const enabledCount = (flags as any[]).filter((f: any) => f.enabled).length;
  const criticalEnabled = (flags as any[]).filter((f: any) => CRITICAL_FLAGS.includes(f.key) && f.enabled && f.key !== 'trading.enabled' && f.key !== 'wallet.deposit' && f.key !== 'wallet.withdrawal' && f.key !== 'api.websocket').length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Feature Flags</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {enabledCount} of {(flags as any[]).length} flags enabled
              {criticalEnabled > 0 && <span className="text-orange-400 ml-3">⚠️ {criticalEnabled} critical flag{criticalEnabled > 1 ? 's' : ''} active</span>}
            </p>
          </div>
          <div className="flex gap-2">
            {(flags as any[]).length < ENTERPRISE_FLAGS.length && (
              <Button variant="outline" onClick={seedEnterpriseFlags} disabled={seeding}>
                <RefreshCw className={`w-4 h-4 mr-2 ${seeding ? 'animate-spin' : ''}`} />
                {seeding ? 'Seeding…' : `Seed Enterprise Flags (${ENTERPRISE_FLAGS.length - (flags as any[]).length} missing)`}
              </Button>
            )}
            <Button onClick={() => setShowCreate(!showCreate)}>
              <Plus className="w-4 h-4 mr-2" />New Flag
            </Button>
          </div>
        </div>

        {/* Maintenance Mode Warning */}
        {(flags as any[]).find((f: any) => f.key === 'maintenance.mode' && f.enabled) && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/50 text-red-400">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <div>
              <span className="font-semibold">MAINTENANCE MODE IS ACTIVE</span>
              <span className="text-sm ml-2 text-red-300">All users see the maintenance page. Disable immediately when done.</span>
            </div>
          </div>
        )}

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {CATEGORIES.filter(c => groupedFlags[c]?.length).map(cat => {
            const catFlags = groupedFlags[cat] ?? [];
            const on = catFlags.filter((f: any) => f.enabled).length;
            return (
              <button key={cat} onClick={() => setCategoryFilter(categoryFilter === cat ? '' : cat)}
                className={`text-left p-3 rounded-lg border transition-all ${categoryFilter === cat ? 'border-primary bg-primary/10' : 'border-border hover:border-border/80 bg-muted/20'}`}>
                <div className="text-base">{CATEGORY_ICONS[cat] ?? '🏷️'}</div>
                <div className="text-xs font-semibold mt-1 capitalize">{cat}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{on}/{catFlags.length} on</div>
              </button>
            );
          })}
        </div>

        {/* Create Form */}
        {showCreate && (
          <Card className="border-blue-500/30">
            <CardHeader><CardTitle>Create Feature Flag</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Key <span className="text-muted-foreground text-xs">(lowercase, dots or underscores)</span></Label>
                  <Input value={form.key} onChange={e => setForm(f => ({ ...f, key: e.target.value }))} placeholder="trading.margin_enabled" className="mt-1 font-mono" />
                </div>
                <div>
                  <Label>Name</Label>
                  <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Enable Margin Trading" className="mt-1" />
                </div>
                <div>
                  <Label>Description</Label>
                  <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Short description of what this flag controls" className="mt-1" />
                </div>
                <div>
                  <Label>Category</Label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="mt-1 w-full bg-background border border-border rounded-md px-3 py-2 text-sm">
                    {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>)}
                  </select>
                </div>
                <div>
                  <Label>Rollout % (0–100)</Label>
                  <Input type="number" min={0} max={100} value={form.rolloutPercent} onChange={e => setForm(f => ({ ...f, rolloutPercent: parseInt(e.target.value) || 0 }))} className="mt-1" />
                </div>
                <div className="flex items-center gap-3 mt-5">
                  <Switch checked={form.enabled} onCheckedChange={v => setForm(f => ({ ...f, enabled: v }))} />
                  <Label>Enabled on creation</Label>
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => createFlag.mutate()} disabled={createFlag.isPending || !form.key || !form.name}>Create Flag</Button>
                <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Search + Category Filter */}
        <div className="flex gap-3 flex-wrap items-center">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search flags…" className="pl-9" />
          </div>
          <div className="flex gap-1 flex-wrap">
            <Button size="sm" variant={categoryFilter === '' ? 'default' : 'outline'} onClick={() => setCategoryFilter('')} className="text-xs">All</Button>
            {CATEGORIES.filter(c => groupedFlags[c]?.length).map(c => (
              <Button key={c} size="sm" variant={categoryFilter === c ? 'default' : 'outline'} onClick={() => setCategoryFilter(categoryFilter === c ? '' : c)} className="text-xs">
                {CATEGORY_ICONS[c]} {c}
              </Button>
            ))}
          </div>
        </div>

        {/* Flag Groups */}
        {isLoading ? (
          <div className="text-muted-foreground text-sm py-6 flex items-center gap-2"><RefreshCw className="w-4 h-4 animate-spin" />Loading flags…</div>
        ) : (flags as any[]).length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Flag className="w-8 h-8 mx-auto mb-3 opacity-40" />
              <p className="mb-3">No feature flags found.</p>
              <div className="flex gap-2 justify-center">
                <Button variant="outline" onClick={seedEnterpriseFlags} disabled={seeding}>
                  <RefreshCw className={`w-4 h-4 mr-2 ${seeding ? 'animate-spin' : ''}`} />Seed {ENTERPRISE_FLAGS.length} Enterprise Flags
                </Button>
                <Button variant="outline" onClick={() => setShowCreate(true)}>
                  <Plus className="w-4 h-4 mr-2" />Create Custom Flag
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          Object.entries(groupedFlags)
            .filter(([cat]) => !categoryFilter || cat === categoryFilter)
            .sort(([a], [b]) => {
              const order = ['maintenance', 'trading', 'wallet', 'auth', 'kyc', 'risk', 'compliance', 'api', 'ui', 'admin', 'general'];
              return (order.indexOf(a) ?? 99) - (order.indexOf(b) ?? 99);
            })
            .map(([category, catFlags]) => (
              <Card key={category}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <span>{CATEGORY_ICONS[category] ?? '🏷️'}</span>
                    {category}
                    <Badge variant="outline" className="text-xs">{(catFlags as any[]).filter((f: any) => f.enabled).length}/{(catFlags as any[]).length} on</Badge>
                    {category === 'maintenance' && (catFlags as any[]).some((f: any) => f.enabled) && (
                      <Badge variant="destructive" className="text-xs">ACTIVE</Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {(catFlags as any[]).map((flag: any) => {
                    const isCritical = CRITICAL_FLAGS.includes(flag.key);
                    const isDangerous = ['maintenance.mode', 'maintenance.api_read_only', 'maintenance.withdrawals_paused'].includes(flag.key);
                    return (
                      <div key={flag.key}
                        className={`flex items-center gap-4 p-3 rounded-lg border transition-colors
                          ${isDangerous && flag.enabled ? 'bg-red-500/10 border-red-500/40' : 'bg-muted/30 border-border/50 hover:border-border'}`}>
                        <Switch
                          checked={flag.enabled}
                          onCheckedChange={() => toggle.mutate({ key: flag.key, critical: isCritical })}
                          disabled={toggle.isPending}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm">{flag.name}</span>
                            <code className="text-xs bg-muted px-1.5 py-0.5 rounded text-muted-foreground font-mono">{flag.key}</code>
                            {isCritical && <Badge variant="outline" className="text-xs text-orange-400 border-orange-500/40">critical</Badge>}
                            {flag.rolloutPercent < 100 && flag.rolloutPercent > 0 && (
                              <Badge variant="outline" className="text-xs">{flag.rolloutPercent}% rollout</Badge>
                            )}
                          </div>
                          {flag.description && <p className="text-xs text-muted-foreground mt-0.5">{flag.description}</p>}
                        </div>
                        <Badge variant={flag.enabled ? 'default' : 'secondary'} className="text-xs min-w-[36px] justify-center">
                          {flag.enabled
                            ? <><CheckCircle className="w-3 h-3 mr-1" />ON</>
                            : 'OFF'}
                        </Badge>
                        <Button
                          size="sm" variant="ghost" className="text-muted-foreground hover:text-red-400 h-7 w-7 p-0 flex-shrink-0"
                          onClick={() => { if (confirm(`Delete "${flag.key}"?`)) deleteFlag.mutate(flag.key); }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ))
        )}
      </div>
    </AdminLayout>
  );
}
