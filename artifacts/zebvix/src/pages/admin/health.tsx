import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Activity, Database, Cpu, MemoryStick, Wifi, Zap, Bell, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const API = '/api/v1/admin/health';
function useH() { return { Authorization: `Bearer ${localStorage.getItem('accessToken')}`, 'Content-Type': 'application/json' }; }
function tAgo(d: string) { const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`; }

const SEV_STYLE: Record<string, string> = {
  info: 'text-blue-400 border-blue-500/30', warning: 'text-yellow-400 border-yellow-500/30',
  critical: 'text-orange-400 border-orange-500/30', emergency: 'text-red-400 border-red-500/30',
};

export default function AdminHealthPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useH();
  const [alertPage, setAlertPage] = useState(1);

  const { data: snap, isLoading, refetch } = useQuery({
    queryKey: ['health-snapshot'],
    queryFn: () => fetch(`${API}/snapshot`, { headers }).then(r => r.json()),
    refetchInterval: 15_000,
  });

  const { data: history = [] } = useQuery<any[]>({
    queryKey: ['health-history'],
    queryFn: () => fetch(`${API}/history?limit=60`, { headers }).then(r => r.json()),
    refetchInterval: 30_000,
  });

  const { data: alertsData = { data: [], total: 0 } } = useQuery({
    queryKey: ['health-alerts', alertPage],
    queryFn: () => fetch(`${API}/alerts?page=${alertPage}&limit=20&status=active`, { headers }).then(r => r.json()),
    refetchInterval: 10_000,
  });

  const acknowledge = useMutation({
    mutationFn: (id: string) => fetch(`${API}/alerts/${id}/acknowledge`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['health-alerts'] }); toast({ title: 'Alert acknowledged' }); },
  });

  const resolve = useMutation({
    mutationFn: (id: string) => fetch(`${API}/alerts/${id}/resolve`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['health-alerts'] }); toast({ title: 'Alert resolved' }); },
  });

  const s = snap?.system ?? {};
  const db = snap?.database ?? {};
  const engine = snap?.engine ?? {};
  const ws = snap?.websocket ?? {};
  const health = snap?.health ?? {};

  const healthColor = health.status === 'healthy' ? 'text-green-400' : health.status === 'degraded' ? 'text-yellow-400' : 'text-red-400';

  const chartData = history.map((h: any) => ({
    time: new Date(h.timestamp).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }),
    cpu: parseFloat(h.cpuPercent ?? '0'),
    ram: parseFloat(h.ramPercent ?? '0'),
    dbLatency: h.dbLatencyMs,
    matchingLatency: parseFloat(h.matchingLatencyUs ?? '0') / 1000, // convert to ms
  }));

  const metrics = [
    { icon: <Cpu className="w-4 h-4" />, label: 'CPU', value: `${s.cpuPercent ?? '0'}%`, ok: parseFloat(s.cpuPercent ?? '0') < 80 },
    { icon: <MemoryStick className="w-4 h-4" />, label: 'RAM', value: `${s.ramUsedMb ?? '0'} MB`, ok: true },
    { icon: <Database className="w-4 h-4" />, label: 'Database', value: db.healthy ? `${db.latencyMs}ms` : 'DOWN', ok: db.healthy },
    { icon: <Zap className="w-4 h-4" />, label: 'Engine', value: `${engine.ordersPerSec ?? 0} o/s`, ok: true },
    { icon: <Wifi className="w-4 h-4" />, label: 'WebSocket', value: `${ws.connections ?? 0} conn`, ok: true },
    { icon: <Activity className="w-4 h-4" />, label: 'Latency', value: `${engine.matchingLatencyUs ?? 0}µs`, ok: (engine.matchingLatencyUs ?? 0) < 5000 },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">System Health</h1>
            <p className="text-muted-foreground text-sm mt-1">Real-time monitoring, alerts and performance metrics</p>
          </div>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 font-semibold ${healthColor}`}>
              {health.status === 'healthy' ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              {health.status?.toUpperCase() ?? 'LOADING'} — Score: {health.score ?? '?'}/100
            </div>
            <Button variant="outline" size="sm" onClick={() => refetch()}>Refresh</Button>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {metrics.map(m => (
            <Card key={m.label} className={`border ${m.ok ? 'border-border/60' : 'border-red-500/50'}`}>
              <CardContent className="pt-3 pb-3">
                <div className={`flex items-center gap-1.5 text-xs mb-1 ${m.ok ? 'text-muted-foreground' : 'text-red-400'}`}>{m.icon}{m.label}</div>
                <div className={`text-lg font-bold font-mono ${m.ok ? '' : 'text-red-400'}`}>{isLoading ? '…' : m.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Uptime */}
        <Card>
          <CardContent className="py-3 flex gap-6 text-sm flex-wrap">
            <div><span className="text-muted-foreground mr-2">Uptime:</span><span className="font-mono">{Math.floor((s.uptimeSec ?? 0) / 3600)}h {Math.floor(((s.uptimeSec ?? 0) % 3600) / 60)}m</span></div>
            <div><span className="text-muted-foreground mr-2">Heap:</span><span className="font-mono">{s.heapUsedMb ?? '0'} / {s.heapTotalMb ?? '0'} MB</span></div>
            <div><span className="text-muted-foreground mr-2">WS Sessions:</span><span className="font-mono">{ws.sessions ?? 0}</span></div>
            <div><span className="text-muted-foreground mr-2">Engine Orders:</span><span className="font-mono">{engine.totalOrders ?? 0}</span></div>
            <div><span className="text-muted-foreground mr-2">Trades/s:</span><span className="font-mono">{engine.tradesPerSec ?? 0}</span></div>
          </CardContent>
        </Card>

        {/* Charts */}
        {chartData.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">CPU & RAM %</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={160}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#9ca3af' }} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} domain={[0, 100]} tickFormatter={v => `${v}%`} />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', fontSize: 11 }} />
                    <Line type="monotone" dataKey="cpu" stroke="#ef4444" dot={false} strokeWidth={1.5} name="CPU%" />
                    <Line type="monotone" dataKey="ram" stroke="#3b82f6" dot={false} strokeWidth={1.5} name="RAM%" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">DB & Matching Latency (ms)</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={160}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#9ca3af' }} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} tickFormatter={v => `${v}ms`} />
                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', fontSize: 11 }} />
                    <Line type="monotone" dataKey="dbLatency" stroke="#a78bfa" dot={false} strokeWidth={1.5} name="DB ms" />
                    <Line type="monotone" dataKey="matchingLatency" stroke="#f59e0b" dot={false} strokeWidth={1.5} name="Engine ms" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Active Alerts */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Bell className="w-4 h-4" />System Alerts {alertsData.total > 0 && <Badge variant="destructive" className="text-xs">{alertsData.total}</Badge>}</CardTitle></CardHeader>
          <CardContent className="p-0">
            {alertsData.data.length === 0 ? (
              <div className="py-6 text-center text-muted-foreground text-sm"><CheckCircle className="w-6 h-6 mx-auto mb-2 text-green-400 opacity-70" />No active alerts — system healthy</div>
            ) : (
              <div className="divide-y divide-border/50">
                {alertsData.data.map((alert: any) => (
                  <div key={alert.id} className="flex items-center gap-3 p-3">
                    <AlertTriangle className={`w-4 h-4 flex-shrink-0 ${SEV_STYLE[alert.severity]?.split(' ')[0]}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{alert.title}</span>
                        <Badge variant="outline" className={`text-xs ${SEV_STYLE[alert.severity] ?? ''}`}>{alert.severity}</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">{alert.message}</div>
                    </div>
                    <div className="text-xs text-muted-foreground">{tAgo(alert.createdAt)}</div>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => acknowledge.mutate(alert.id)}>Ack</Button>
                      <Button size="sm" variant="outline" className="h-6 text-xs border-green-500/50 text-green-400" onClick={() => resolve.mutate(alert.id)}>Resolve</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
