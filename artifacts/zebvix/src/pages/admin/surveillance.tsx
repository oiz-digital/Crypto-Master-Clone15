import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Eye, Search, AlertTriangle, CheckCircle, RefreshCw, Plus } from 'lucide-react';

const API = '/api/v1/admin/surveillance';
function useH() { return { Authorization: `Bearer ${localStorage.getItem('accessToken')}`, 'Content-Type': 'application/json' }; }
function tAgo(d: string) { const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`; }

const PATTERN_LABELS: Record<string, string> = {
  wash_trading: '🔄 Wash Trading', spoofing: '📦 Spoofing', layering: '🎭 Layering',
  quote_stuffing: '📡 Quote Stuffing', pump_dump: '📈 Pump & Dump',
  suspicious_trading: '🚨 Suspicious Trading', abnormal_volume: '📊 Abnormal Volume',
  abnormal_price: '💹 Abnormal Price', hf_abuse: '⚡ HF Abuse', manipulation: '🔧 Manipulation',
};
const SEV_COLORS: Record<string, string> = {
  low: 'text-blue-400 border-blue-500/30', medium: 'text-yellow-400 border-yellow-500/30',
  high: 'text-orange-400 border-orange-500/30', critical: 'text-red-400 border-red-500/30',
};
const STATUS_COLORS: Record<string, string> = {
  open: 'text-red-400 border-red-500/30', investigating: 'text-yellow-400 border-yellow-500/30',
  resolved: 'text-green-400 border-green-500/30', dismissed: 'text-gray-400 border-gray-500/30',
};

export default function AdminSurveillancePage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useH();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('open');
  const [severityFilter, setSeverityFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showScan, setShowScan] = useState(false);
  const [createForm, setCreateForm] = useState({ symbol: '', patternType: 'wash_trading', severity: 'medium', description: '', userEmail: '' });
  const [scanForm, setScanForm] = useState({ symbol: '', windowMinutes: 60 });

  const { data: dash } = useQuery({
    queryKey: ['surv-dash'],
    queryFn: () => fetch(`${API}/dashboard`, { headers }).then(r => r.json()),
    refetchInterval: 30_000,
  });

  const params = new URLSearchParams({ page: String(page), limit: '20' });
  if (statusFilter) params.set('status', statusFilter);
  if (severityFilter) params.set('severity', severityFilter);

  const { data: alerts = { data: [], total: 0 } } = useQuery({
    queryKey: ['surv-alerts', page, statusFilter, severityFilter],
    queryFn: () => fetch(`${API}/alerts?${params}`, { headers }).then(r => r.json()),
    refetchInterval: 15_000,
  });

  const updateAlert = useMutation({
    mutationFn: ({ id, status, resolution }: { id: string; status: string; resolution?: string }) =>
      fetch(`${API}/alerts/${id}`, { method: 'PATCH', headers, body: JSON.stringify({ status, resolution }) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['surv-alerts'] }); qc.invalidateQueries({ queryKey: ['surv-dash'] }); toast({ title: 'Alert updated' }); },
  });

  const createAlert = useMutation({
    mutationFn: () => fetch(`${API}/alerts`, { method: 'POST', headers, body: JSON.stringify(createForm) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['surv-alerts'] }); toast({ title: 'Alert created' }); setShowCreate(false); },
  });

  const runScan = useMutation({
    mutationFn: () => fetch(`${API}/scan`, { method: 'POST', headers, body: JSON.stringify(scanForm) }).then(r => r.json()),
    onSuccess: (d) => { qc.invalidateQueries({ queryKey: ['surv-alerts'] }); qc.invalidateQueries({ queryKey: ['surv-dash'] }); toast({ title: `Scan complete: ${d.alertsGenerated} alerts` }); setShowScan(false); },
  });

  const stats = dash?.stats ?? {};
  const byPattern: any[] = dash?.byPattern ?? [];
  const alertsList: any[] = alerts.data ?? [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Market Surveillance</h1>
            <p className="text-muted-foreground text-sm mt-1">Detect and investigate suspicious trading patterns</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowScan(!showScan)}><RefreshCw className="w-4 h-4 mr-2" />Run Scan</Button>
            <Button onClick={() => setShowCreate(!showCreate)}><Plus className="w-4 h-4 mr-2" />Create Alert</Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Total Alerts', value: stats.total ?? 0, color: 'text-foreground' },
            { label: 'Open', value: stats.open ?? 0, color: 'text-red-400' },
            { label: 'Critical', value: stats.critical ?? 0, color: 'text-red-400' },
            { label: "Today's Alerts", value: stats.today ?? 0, color: 'text-yellow-400' },
          ].map(s => (
            <Card key={s.label}><CardContent className="pt-4">
              <div className="text-xs text-muted-foreground">{s.label}</div>
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            </CardContent></Card>
          ))}
        </div>

        {/* Pattern Breakdown */}
        {byPattern.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-sm">Patterns Detected</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {byPattern.map((p: any) => (
                <div key={p.patternType} className="flex items-center gap-3 text-sm">
                  <span className="w-36 text-xs">{PATTERN_LABELS[p.patternType] ?? p.patternType}</span>
                  <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-orange-500 rounded-full" style={{ width: `${Math.min(100, (p.open / Math.max(1, p.count)) * 100)}%` }} />
                  </div>
                  <span className="text-xs text-orange-400 w-8">{p.open}</span>
                  <span className="text-xs text-muted-foreground w-16 text-right">{p.count} total</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Scan Form */}
        {showScan && (
          <Card className="border-purple-500/30">
            <CardHeader><CardTitle>Run Pattern Scan</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">Symbol (leave blank for all)</Label><Input value={scanForm.symbol} onChange={e => setScanForm(f => ({ ...f, symbol: e.target.value.toUpperCase() }))} className="mt-1 h-8" placeholder="BTCUSDT" /></div>
                <div><Label className="text-xs">Window (minutes)</Label><Input type="number" value={scanForm.windowMinutes} onChange={e => setScanForm(f => ({ ...f, windowMinutes: parseInt(e.target.value) }))} className="mt-1 h-8" /></div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => runScan.mutate()} disabled={runScan.isPending}>{runScan.isPending ? 'Scanning…' : 'Run Scan'}</Button>
                <Button variant="outline" onClick={() => setShowScan(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Create Form */}
        {showCreate && (
          <Card className="border-blue-500/30">
            <CardHeader><CardTitle>Create Manual Alert</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div><Label className="text-xs">Symbol</Label><Input value={createForm.symbol} onChange={e => setCreateForm(f => ({ ...f, symbol: e.target.value.toUpperCase() }))} className="mt-1 h-8" /></div>
                <div><Label className="text-xs">Pattern</Label>
                  <select value={createForm.patternType} onChange={e => setCreateForm(f => ({ ...f, patternType: e.target.value }))} className="mt-1 w-full bg-background border border-border rounded-md px-3 py-1 text-sm h-8">
                    {Object.keys(PATTERN_LABELS).map(p => <option key={p} value={p}>{PATTERN_LABELS[p]}</option>)}
                  </select>
                </div>
                <div><Label className="text-xs">Severity</Label>
                  <select value={createForm.severity} onChange={e => setCreateForm(f => ({ ...f, severity: e.target.value }))} className="mt-1 w-full bg-background border border-border rounded-md px-3 py-1 text-sm h-8">
                    {['low', 'medium', 'high', 'critical'].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="col-span-2"><Label className="text-xs">Description</Label><Input value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} className="mt-1 h-8" /></div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => createAlert.mutate()} disabled={createAlert.isPending || !createForm.symbol || !createForm.description}>Create</Button>
                <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          {['', 'open', 'investigating', 'resolved', 'dismissed'].map(s => (
            <Button key={s} size="sm" variant={statusFilter === s ? 'default' : 'outline'} onClick={() => { setStatusFilter(s); setPage(1); }} className="text-xs">{s || 'All'}</Button>
          ))}
          <div className="ml-auto flex gap-1">
            {['', 'low', 'medium', 'high', 'critical'].map(s => (
              <Button key={s} size="sm" variant={severityFilter === s ? 'default' : 'outline'} onClick={() => setSeverityFilter(s)} className="text-xs h-7">{s || 'All Sev'}</Button>
            ))}
          </div>
        </div>

        {/* Alert Table */}
        <Card>
          <CardContent className="p-0">
            {alertsList.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground"><Eye className="w-8 h-8 mx-auto mb-3 opacity-40" /><p>No alerts. Markets are clean.</p></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-muted-foreground border-b border-border text-xs">
                    <th className="text-left py-2 px-4">Pattern</th>
                    <th className="text-left py-2 px-4">Symbol</th>
                    <th className="text-left py-2 px-4">Severity</th>
                    <th className="text-left py-2 px-4">Status</th>
                    <th className="text-left py-2 px-4">Description</th>
                    <th className="text-left py-2 px-4">Age</th>
                    <th className="text-right py-2 px-4">Actions</th>
                  </tr></thead>
                  <tbody>
                    {alertsList.map((a: any) => (
                      <tr key={a.id} className="border-b border-border/50 hover:bg-muted/20">
                        <td className="py-2 px-4 text-xs">{PATTERN_LABELS[a.patternType] ?? a.patternType}</td>
                        <td className="py-2 px-4 font-mono text-xs">{a.symbol}</td>
                        <td className="py-2 px-4"><Badge variant="outline" className={`text-xs ${SEV_COLORS[a.severity] ?? ''}`}>{a.severity}</Badge></td>
                        <td className="py-2 px-4"><Badge variant="outline" className={`text-xs ${STATUS_COLORS[a.status] ?? ''}`}>{a.status}</Badge></td>
                        <td className="py-2 px-4 text-xs text-muted-foreground max-w-[200px] truncate">{a.description}</td>
                        <td className="py-2 px-4 text-xs text-muted-foreground">{tAgo(a.createdAt)}</td>
                        <td className="py-2 px-4 text-right">
                          {a.status === 'open' && (
                            <div className="flex gap-1 justify-end">
                              <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => updateAlert.mutate({ id: a.id, status: 'investigating' })}>Investigate</Button>
                              <Button size="sm" variant="outline" className="h-6 text-xs border-green-500/50 text-green-400" onClick={() => updateAlert.mutate({ id: a.id, status: 'resolved', resolution: 'Resolved by admin' })}><CheckCircle className="w-3 h-3" /></Button>
                              <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => updateAlert.mutate({ id: a.id, status: 'dismissed', resolution: 'False positive' })}>Dismiss</Button>
                            </div>
                          )}
                          {a.status === 'investigating' && (
                            <Button size="sm" variant="outline" className="h-6 text-xs border-green-500/50 text-green-400" onClick={() => updateAlert.mutate({ id: a.id, status: 'resolved', resolution: 'Investigation complete' })}>Resolve</Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex items-center justify-between p-3 text-xs text-muted-foreground border-t border-border">
                  <span>{alerts.total} total</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="h-6" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</Button>
                    <span>p{page}</span>
                    <Button size="sm" variant="outline" className="h-6" onClick={() => setPage(p => p + 1)} disabled={alertsList.length < 20}>Next</Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
