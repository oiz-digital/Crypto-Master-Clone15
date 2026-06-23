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
import { AlertTriangle, Play, Square, RefreshCw, Zap, Activity, Settings, Clock } from 'lucide-react';

const API = '/api/v1/admin/engine';

function useAuthHeaders() {
  const token = localStorage.getItem('accessToken');
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

export default function AdminEnginePage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useAuthHeaders();
  const [emergencyReason, setEmergencyReason] = useState('Emergency stop activated by admin');
  const [cfgSection, setCfgSection] = useState('matchingConfig');
  const [cfgValues, setCfgValues] = useState('');

  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-engine-stats'],
    queryFn: () => fetch(`${API}/stats`, { headers }).then(r => r.json()),
    refetchInterval: 3000,
  });

  const { data: config } = useQuery({
    queryKey: ['admin-engine-config'],
    queryFn: () => fetch(`${API}/config`, { headers }).then(r => r.json()),
  });

  const { data: cb } = useQuery({
    queryKey: ['admin-engine-cb'],
    queryFn: () => fetch(`${API}/circuit-breaker`, { headers }).then(r => r.json()),
  });

  const emergencyStop = useMutation({
    mutationFn: () => fetch(`${API}/emergency-stop`, {
      method: 'POST', headers,
      body: JSON.stringify({ reason: emergencyReason }),
    }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-engine-stats'] }); toast({ title: '🚨 Emergency Stop Activated', variant: 'destructive' }); },
  });

  const resumeAll = useMutation({
    mutationFn: () => fetch(`${API}/resume-all`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: (d) => { qc.invalidateQueries({ queryKey: ['admin-engine-stats'] }); toast({ title: `✅ ${d.resumed?.length ?? 0} markets resumed` }); },
  });

  const gtdFlush = useMutation({
    mutationFn: () => fetch(`${API}/gtd-flush`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: (d) => toast({ title: `GTD Flush: ${d.expired} orders expired` }),
  });

  const reloadMarkets = useMutation({
    mutationFn: () => fetch(`${API}/reload-markets`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: (d) => { qc.invalidateQueries({ queryKey: ['admin-engine-stats'] }); toast({ title: d.message }); },
  });

  const updateConfig = useMutation({
    mutationFn: () => {
      let values: Record<string, unknown>;
      try { values = JSON.parse(cfgValues); } catch { throw new Error('Invalid JSON'); }
      return fetch(`${API}/config`, {
        method: 'PATCH', headers,
        body: JSON.stringify({ section: cfgSection, values }),
      }).then(r => r.json());
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-engine-config'] }); toast({ title: 'Config updated' }); setCfgValues(''); },
    onError: (e: any) => toast({ title: e.message, variant: 'destructive' }),
  });

  const haltMarket = useMutation({
    mutationFn: (symbol: string) => fetch(`${API}/halt/${symbol}`, { method: 'POST', headers, body: JSON.stringify({ reason: 'Admin halt' }) }).then(r => r.json()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-engine-stats'] }),
  });

  const resumeMarket = useMutation({
    mutationFn: (symbol: string) => fetch(`${API}/resume/${symbol}`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-engine-stats'] }),
  });

  const engine = stats?.engine ?? {};
  const markets: any[] = stats?.markets ?? [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Engine Control Center</h1>
            <p className="text-muted-foreground text-sm mt-1">Real-time matching engine management and emergency controls</p>
          </div>
          <Badge variant={markets.some((m: any) => m.status === 'halted') ? 'destructive' : 'default'} className="text-sm px-3 py-1">
            {markets.some((m: any) => m.status === 'halted') ? '⚠ Some Markets Halted' : '● All Markets Active'}
          </Badge>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Orders/sec', value: engine.ordersPerSecond ?? 0, icon: <Zap className="w-4 h-4" /> },
            { label: 'Trades/sec', value: engine.tradesPerSecond ?? 0, icon: <Activity className="w-4 h-4" /> },
            { label: 'Avg Latency', value: `${engine.avgMatchingLatencyUs ?? 0}µs`, icon: <Clock className="w-4 h-4" /> },
            { label: 'WS Connections', value: stats?.ws?.wsConnections ?? 0, icon: <Activity className="w-4 h-4" /> },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">{s.icon}{s.label}</div>
                <div className="text-2xl font-bold">{s.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Emergency Controls */}
        <Card className="border-red-500/30">
          <CardHeader><CardTitle className="flex items-center gap-2 text-red-400"><AlertTriangle className="w-5 h-5" />Emergency Controls</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <Label>Emergency Stop Reason</Label>
                <Input value={emergencyReason} onChange={e => setEmergencyReason(e.target.value)} className="mt-1" />
              </div>
            </div>
            <div className="flex gap-3 flex-wrap">
              <Button variant="destructive" onClick={() => emergencyStop.mutate()} disabled={emergencyStop.isPending}>
                <Square className="w-4 h-4 mr-2" />Emergency Stop All
              </Button>
              <Button variant="outline" className="border-green-500 text-green-400 hover:bg-green-500/10" onClick={() => resumeAll.mutate()} disabled={resumeAll.isPending}>
                <Play className="w-4 h-4 mr-2" />Resume All Markets
              </Button>
              <Button variant="outline" onClick={() => gtdFlush.mutate()} disabled={gtdFlush.isPending}>
                <Clock className="w-4 h-4 mr-2" />Flush Expired GTD
              </Button>
              <Button variant="outline" onClick={() => reloadMarkets.mutate()} disabled={reloadMarkets.isPending}>
                <RefreshCw className="w-4 h-4 mr-2" />Reload Markets
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Markets Table */}
        <Card>
          <CardHeader><CardTitle>Market Status</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? <div className="text-muted-foreground text-sm">Loading…</div> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-muted-foreground border-b border-border">
                      <th className="text-left py-2">Symbol</th>
                      <th className="text-left py-2">Status</th>
                      <th className="text-right py-2">Open Orders</th>
                      <th className="text-right py-2">Bid Levels</th>
                      <th className="text-right py-2">Ask Levels</th>
                      <th className="text-right py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {markets.map((m: any) => (
                      <tr key={m.symbol} className="border-b border-border/50 hover:bg-muted/30">
                        <td className="py-2 font-mono font-medium">{m.symbol}</td>
                        <td className="py-2">
                          <Badge variant={m.status === 'trading' ? 'default' : 'destructive'} className="text-xs">
                            {m.status}
                          </Badge>
                        </td>
                        <td className="py-2 text-right">{m.openOrders ?? 0}</td>
                        <td className="py-2 text-right">{m.bids ?? 0}</td>
                        <td className="py-2 text-right">{m.asks ?? 0}</td>
                        <td className="py-2 text-right">
                          {m.status === 'trading' ? (
                            <Button size="sm" variant="outline" className="text-xs h-7 border-red-500/50 text-red-400" onClick={() => haltMarket.mutate(m.symbol)}>
                              Halt
                            </Button>
                          ) : (
                            <Button size="sm" variant="outline" className="text-xs h-7 border-green-500/50 text-green-400" onClick={() => resumeMarket.mutate(m.symbol)}>
                              Resume
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Circuit Breaker */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-yellow-400" />Circuit Breaker Config</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-muted-foreground">Trigger Threshold:</span> <span className="font-semibold">{cb?.circuitBreakerPercent ?? 25}%</span></div>
              <div><span className="text-muted-foreground">Price Protection:</span> <span className="font-semibold">{cb?.priceProtectionPercent ?? 10}%</span></div>
            </div>
          </CardContent>
        </Card>

        {/* Live Config Editor */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Settings className="w-4 h-4" />Live Config Editor</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Config Section</Label>
                <select value={cfgSection} onChange={e => setCfgSection(e.target.value)} className="mt-1 w-full bg-background border border-border rounded-md px-3 py-2 text-sm">
                  <option value="matchingConfig">Matching Config</option>
                  <option value="wsConfig">WebSocket Config</option>
                  <option value="apiConfig">API Config</option>
                  <option value="riskConfig">Risk Config</option>
                  <option value="rateLimitConfig">Rate Limit Config</option>
                  <option value="sessionConfig">Session Config</option>
                </select>
              </div>
              <div>
                <Label>Current Value</Label>
                <pre className="mt-1 text-xs bg-muted rounded p-2 overflow-auto max-h-32">
                  {config ? JSON.stringify((config as any)[cfgSection], null, 2) : 'Loading…'}
                </pre>
              </div>
            </div>
            <div>
              <Label>Patch Values (JSON)</Label>
              <textarea
                value={cfgValues}
                onChange={e => setCfgValues(e.target.value)}
                placeholder='{"heartbeatIntervalMs": 15000}'
                className="mt-1 w-full bg-background border border-border rounded-md px-3 py-2 text-sm font-mono h-24 resize-none"
              />
            </div>
            <Button onClick={() => updateConfig.mutate()} disabled={updateConfig.isPending || !cfgValues.trim()}>
              Apply Config
            </Button>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
