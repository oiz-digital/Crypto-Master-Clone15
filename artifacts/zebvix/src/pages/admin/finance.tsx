import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { TrendingUp, DollarSign, ArrowDownLeft, ArrowUpRight, Users, Activity, RefreshCw, Download } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const API = '/api/v1/admin/finance';
function useH() { return { Authorization: `Bearer ${localStorage.getItem('accessToken')}`, 'Content-Type': 'application/json' }; }
function fmt(n: any, d = 2) { return parseFloat(n ?? '0').toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); }

export default function AdminFinancePage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useH();

  const { data: dash, isLoading } = useQuery({
    queryKey: ['admin-finance-dash'],
    queryFn: () => fetch(`${API}/dashboard`, { headers }).then(r => r.json()),
    refetchInterval: 60_000,
  });

  const { data: chart = [] } = useQuery({
    queryKey: ['admin-finance-chart'],
    queryFn: () => fetch(`${API}/revenue?limit=30`, { headers }).then(r => r.json()),
  });

  const { data: fees = [] } = useQuery({
    queryKey: ['admin-finance-fees'],
    queryFn: () => fetch(`${API}/fees`, { headers }).then(r => r.json()),
  });

  const snapshot = useMutation({
    mutationFn: () => fetch(`${API}/snapshot`, { method: 'POST', headers, body: JSON.stringify({}) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-finance-dash'] }); toast({ title: '📊 Snapshot saved' }); },
  });

  const m = dash?.month ?? {};
  const today = dash?.today ?? {};
  const queues = dash?.queues ?? {};

  const statCards = [
    { label: "Today's Revenue", value: `$${fmt(today.totalRevenue ?? 0)}`, sub: `Net: $${fmt(today.netRevenue ?? 0)}`, icon: <DollarSign className="w-4 h-4" />, color: "text-green-400" },
    { label: "Month Revenue", value: `$${fmt(m.totalRevenue ?? 0)}`, sub: `Trading Fees: $${fmt(m.tradingFee ?? 0)}`, icon: <TrendingUp className="w-4 h-4" />, color: "text-blue-400" },
    { label: "Month Volume", value: `$${fmt(m.tradingVolume ?? 0, 0)}`, sub: `Trades: ${fmt(m.tradeCount ?? 0, 0)}`, icon: <Activity className="w-4 h-4" />, color: "text-purple-400" },
    { label: "New Users (MTD)", value: fmt(m.newUsers ?? 0, 0), sub: `Deposits: ${queues.pendingDeposits} pending`, icon: <Users className="w-4 h-4" />, color: "text-yellow-400" },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Finance Dashboard</h1>
            <p className="text-muted-foreground text-sm mt-1">Revenue, trading fees, and exchange performance</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => snapshot.mutate()} disabled={snapshot.isPending}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Snapshot Today
            </Button>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statCards.map(s => (
            <Card key={s.label}>
              <CardContent className="pt-4">
                <div className={`flex items-center gap-2 text-sm mb-1 ${s.color}`}>{s.icon}{s.label}</div>
                <div className="text-xl font-bold">{s.value}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{s.sub}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Queues Alert */}
        {(queues.pendingDeposits > 0 || queues.awaitingApproval > 0) && (
          <div className="flex gap-3 flex-wrap">
            {queues.pendingDeposits > 0 && (
              <Badge variant="outline" className="border-yellow-500/50 text-yellow-400 text-sm px-3 py-1">
                <ArrowDownLeft className="w-3.5 h-3.5 mr-1.5" />{queues.pendingDeposits} Pending Deposits
              </Badge>
            )}
            {queues.awaitingApproval > 0 && (
              <Badge variant="outline" className="border-orange-500/50 text-orange-400 text-sm px-3 py-1">
                <ArrowUpRight className="w-3.5 h-3.5 mr-1.5" />{queues.awaitingApproval} Withdrawals Need Approval
              </Badge>
            )}
          </div>
        )}

        {/* Revenue Chart */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="w-4 h-4" />Daily Revenue (Last 30 Days)</CardTitle></CardHeader>
          <CardContent>
            {chart.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                No data yet. Click "Snapshot Today" to start tracking.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chart}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} tickFormatter={d => d.slice(5)} />
                  <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickFormatter={v => `$${v}`} />
                  <Tooltip formatter={(v: any) => [`$${fmt(v)}`, 'Revenue']} labelFormatter={l => `Date: ${l}`} contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }} />
                  <Area type="monotone" dataKey="totalRevenue" stroke="#3b82f6" fill="url(#revGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Fee Revenue by Coin */}
        <Card>
          <CardHeader><CardTitle>Fee Revenue by Coin</CardTitle></CardHeader>
          <CardContent>
            {fees.length === 0 ? (
              <div className="text-sm text-muted-foreground py-4">No fee data yet.</div>
            ) : (
              <div className="space-y-2">
                {fees.slice(0, 10).map((f: any) => (
                  <div key={f.coin} className="flex items-center gap-3">
                    <span className="w-16 font-mono text-sm font-medium">{f.coin}</span>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.min(100, parseFloat(f.total ?? '0') / parseFloat(fees[0]?.total ?? '1') * 100)}%` }} />
                    </div>
                    <span className="text-sm text-right w-28 font-mono">{fmt(f.total, 6)}</span>
                    <span className="text-xs text-muted-foreground w-16 text-right">{f.count} trades</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Financial Summary Table */}
        <Card>
          <CardHeader><CardTitle>Month-to-Date Summary</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              {[
                { label: 'Trading Fee Revenue', value: `$${fmt(m.tradingFee ?? 0)}` },
                { label: 'Withdrawal Fee Revenue', value: `$${fmt(m.withdrawalFee ?? 0)}` },
                { label: 'Deposit Fee Revenue', value: `$${fmt(m.depositFee ?? 0)}` },
                { label: 'Total Revenue', value: `$${fmt(m.totalRevenue ?? 0)}`, bold: true },
                { label: 'Net Revenue', value: `$${fmt(m.netRevenue ?? 0)}`, bold: true, green: true },
                { label: 'Total Trade Count', value: fmt(m.tradeCount ?? 0, 0) },
              ].map(item => (
                <div key={item.label} className="p-3 rounded-lg bg-muted/30 border border-border/50">
                  <div className="text-xs text-muted-foreground">{item.label}</div>
                  <div className={`text-lg font-semibold mt-1 ${item.green ? 'text-green-400' : ''}`}>{item.value}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
