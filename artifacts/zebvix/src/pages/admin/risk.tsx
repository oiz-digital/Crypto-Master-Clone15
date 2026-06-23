import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { ShieldAlert, AlertTriangle, RefreshCw, Settings, XCircle, CheckCircle } from 'lucide-react';

const API = '/api/v1/admin/risk';
function useH() { return { Authorization: `Bearer ${localStorage.getItem('accessToken')}`, 'Content-Type': 'application/json' }; }
function tAgo(d: string) { const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`; }

const CHECK_COLORS: Record<string, string> = {
  balance: 'text-red-400', market_status: 'text-orange-400', circuit_breaker: 'text-yellow-400',
  order_size: 'text-blue-400', price: 'text-purple-400', fat_finger: 'text-pink-400',
  duplicate: 'text-cyan-400', all: 'text-green-400',
};

export default function AdminRiskPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useH();
  const [editConfig, setEditConfig] = useState(false);
  const [configDraft, setConfigDraft] = useState<any>({});
  const [page, setPage] = useState(1);
  const [filterResult, setFilterResult] = useState('failed');

  const { data: dash, isLoading } = useQuery({
    queryKey: ['risk-dash'],
    queryFn: () => fetch(`${API}/dashboard`, { headers }).then(r => r.json()),
    refetchInterval: 15_000,
  });

  const { data: events = { data: [], total: 0 } } = useQuery({
    queryKey: ['risk-events', page, filterResult],
    queryFn: () => fetch(`${API}/events?page=${page}&limit=20${filterResult ? `&result=${filterResult}` : ''}`, { headers }).then(r => r.json()),
    refetchInterval: 10_000,
  });

  const saveConfig = useMutation({
    mutationFn: () => fetch(`${API}/config`, { method: 'PATCH', headers, body: JSON.stringify({ riskConfig: configDraft }) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['risk-dash'] }); toast({ title: '✅ Risk config saved' }); setEditConfig(false); },
  });

  const resetCb = useMutation({
    mutationFn: (symbol: string) => fetch(`${API}/circuit-breakers/${symbol}/reset`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['risk-dash'] }); toast({ title: 'Circuit breaker reset' }); },
  });

  const rc = dash?.riskConfig ?? {};
  const stats = dash?.stats ?? {};
  const byType: any[] = dash?.byCheckType ?? [];
  const haltedMarkets: string[] = dash?.circuitBreakerStatus ?? [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Risk Engine</h1>
            <p className="text-muted-foreground text-sm mt-1">Pre-trade validation, circuit breakers, and risk configuration</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { setConfigDraft(rc); setEditConfig(!editConfig); }}><Settings className="w-4 h-4 mr-2" />Configure</Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card><CardContent className="pt-4"><div className="text-xs text-muted-foreground">Total Failed</div><div className="text-2xl font-bold text-red-400">{stats.totalFailed ?? 0}</div></CardContent></Card>
          <Card><CardContent className="pt-4"><div className="text-xs text-muted-foreground">Today Failed</div><div className="text-2xl font-bold text-orange-400">{stats.todayFailed ?? 0}</div></CardContent></Card>
          <Card><CardContent className="pt-4"><div className="text-xs text-muted-foreground">Halted Markets</div><div className="text-2xl font-bold text-yellow-400">{haltedMarkets.length}</div></CardContent></Card>
          <Card><CardContent className="pt-4"><div className="text-xs text-muted-foreground">Checks Today</div><div className="text-2xl font-bold text-blue-400">{byType.reduce((s: number, r: any) => s + r.total, 0)}</div></CardContent></Card>
        </div>

        {/* Circuit Breakers */}
        {haltedMarkets.length > 0 && (
          <Card className="border-yellow-500/30">
            <CardHeader><CardTitle className="flex items-center gap-2 text-yellow-400"><AlertTriangle className="w-4 h-4" />Active Circuit Breakers</CardTitle></CardHeader>
            <CardContent className="flex gap-2 flex-wrap">
              {haltedMarkets.map((sym: string) => (
                <div key={sym} className="flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/30 rounded-md px-3 py-1.5">
                  <span className="font-mono text-sm font-medium text-yellow-400">{sym}</span>
                  <Button size="sm" variant="ghost" className="h-6 text-xs p-1" onClick={() => resetCb.mutate(sym)}>
                    <RefreshCw className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Risk Config Editor */}
        {editConfig && (
          <Card className="border-blue-500/30">
            <CardHeader><CardTitle>Risk Configuration</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                {[
                  { key: 'maxDailyOrdersPerUser', label: 'Max Daily Orders/User', type: 'number' },
                  { key: 'maxOrderValueUsdt', label: 'Max Order Value ($)', type: 'text' },
                  { key: 'maxWithdrawalDailyUsdt', label: 'Max Daily Withdrawal ($)', type: 'text' },
                  { key: 'riskScoreThreshold', label: 'Risk Score Threshold (0-100)', type: 'number' },
                ].map(f => (
                  <div key={f.key}>
                    <Label className="text-xs">{f.label}</Label>
                    <Input type={f.type} value={configDraft[f.key] ?? rc[f.key] ?? ''} onChange={e => setConfigDraft((d: any) => ({ ...d, [f.key]: e.target.value }))} className="mt-1 h-8 text-sm" />
                  </div>
                ))}
                <div className="flex items-center gap-3 pt-4">
                  <Switch checked={configDraft.autoFreezeEnabled ?? rc.autoFreezeEnabled ?? false} onCheckedChange={v => setConfigDraft((d: any) => ({ ...d, autoFreezeEnabled: v }))} />
                  <Label className="text-xs">Auto-Freeze High Risk</Label>
                </div>
                <div className="flex items-center gap-3 pt-4">
                  <Switch checked={configDraft.autoBanEnabled ?? rc.autoBanEnabled ?? false} onCheckedChange={v => setConfigDraft((d: any) => ({ ...d, autoBanEnabled: v }))} />
                  <Label className="text-xs">Auto-Ban Abusers</Label>
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => saveConfig.mutate()} disabled={saveConfig.isPending}>Save Config</Button>
                <Button variant="outline" onClick={() => setEditConfig(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Check Type Breakdown */}
        <Card>
          <CardHeader><CardTitle>Risk Checks (Last 24h)</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {byType.length === 0 ? (
              <div className="text-sm text-muted-foreground py-4">No risk events in the last 24h.</div>
            ) : byType.map((row: any) => (
              <div key={row.checkType} className="flex items-center gap-3">
                <span className={`w-32 text-sm font-mono ${CHECK_COLORS[row.checkType] ?? 'text-muted-foreground'}`}>{row.checkType}</span>
                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-red-500 rounded-full" style={{ width: `${row.total > 0 ? (row.failed / row.total) * 100 : 0}%` }} />
                </div>
                <span className="text-xs text-red-400 w-12 text-right">{row.failed} fail</span>
                <span className="text-xs text-muted-foreground w-16 text-right">{row.total} total</span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Risk Events Log */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Risk Event Log</CardTitle>
              <div className="flex gap-1">
                {['', 'failed', 'passed'].map(r => (
                  <Button key={r} size="sm" variant={filterResult === r ? 'default' : 'outline'} onClick={() => { setFilterResult(r); setPage(1); }} className="text-xs h-7">
                    {r || 'All'}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-muted-foreground border-b border-border text-xs">
                  <th className="text-left py-2 px-4">User</th>
                  <th className="text-left py-2 px-4">Check</th>
                  <th className="text-left py-2 px-4">Result</th>
                  <th className="text-left py-2 px-4">Reason</th>
                  <th className="text-left py-2 px-4">Time</th>
                </tr></thead>
                <tbody>
                  {(events.data ?? []).map((row: any) => {
                    const l = row.log ?? row;
                    return (
                      <tr key={l.id} className="border-b border-border/50 hover:bg-muted/20">
                        <td className="py-2 px-4 text-xs font-mono truncate max-w-[120px]">{row.email ?? l.userId?.slice(0, 8)}</td>
                        <td className="py-2 px-4"><span className={`text-xs font-mono ${CHECK_COLORS[l.checkType] ?? ''}`}>{l.checkType}</span></td>
                        <td className="py-2 px-4">
                          <Badge variant={l.result === 'failed' ? 'destructive' : 'default'} className="text-xs">
                            {l.result === 'failed' ? <XCircle className="w-3 h-3 mr-1" /> : <CheckCircle className="w-3 h-3 mr-1" />}
                            {l.result}
                          </Badge>
                        </td>
                        <td className="py-2 px-4 text-xs text-muted-foreground max-w-[200px] truncate">{l.reason ?? '—'}</td>
                        <td className="py-2 px-4 text-xs text-muted-foreground">{tAgo(l.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between p-3 text-xs text-muted-foreground border-t border-border">
              <span>{events.total} total</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="h-6" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</Button>
                <span className="px-1">p{page}</span>
                <Button size="sm" variant="outline" className="h-6" onClick={() => setPage(p => p + 1)} disabled={(events.data ?? []).length < 20}>Next</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
