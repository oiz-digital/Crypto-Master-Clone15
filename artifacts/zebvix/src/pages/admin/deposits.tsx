import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ArrowDownLeft, Search, CheckCircle, XCircle, Plus } from 'lucide-react';

const API = '/api/v1/admin/deposits';
function useH() { return { Authorization: `Bearer ${localStorage.getItem('accessToken')}`, 'Content-Type': 'application/json' }; }
function fmt(n: any, d = 6) { return parseFloat(n ?? '0').toFixed(d); }
function tAgo(d: string) { const diff = Date.now() - new Date(d).getTime(); const m = Math.floor(diff / 60000); if (m < 1) return 'just now'; if (m < 60) return `${m}m ago`; return `${Math.floor(m / 60)}h ago`; }

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
  confirming: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  credited: 'bg-green-500/10 text-green-400 border-green-500/30',
  failed: 'bg-red-500/10 text-red-400 border-red-500/30',
  manual_review: 'bg-orange-500/10 text-orange-400 border-orange-500/30',
  cancelled: 'bg-gray-500/10 text-gray-400 border-gray-500/30',
};

export default function AdminDepositsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useH();
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ userId: '', coin: 'USDT', network: 'manual', amount: '', txHash: '', notes: '' });
  const [creditNotes, setCreditNotes] = useState<Record<string, string>>({});

  const params = new URLSearchParams({ page: String(page), limit: '20' });
  if (statusFilter) params.set('status', statusFilter);
  if (search) params.set('search', search);

  const { data = { data: [], total: 0 }, isLoading } = useQuery({
    queryKey: ['admin-deposits', statusFilter, search, page],
    queryFn: () => fetch(`${API}/?${params}`, { headers }).then(r => r.json()),
    refetchInterval: 10_000,
  });

  const credit = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string }) => fetch(`${API}/${id}/credit`, { method: 'POST', headers, body: JSON.stringify({ notes }) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-deposits'] }); toast({ title: '✅ Deposit credited' }); },
    onError: (e: any) => toast({ title: e.message || 'Error', variant: 'destructive' }),
  });

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => fetch(`${API}/${id}/reject`, { method: 'POST', headers, body: JSON.stringify({ reason }) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-deposits'] }); toast({ title: 'Deposit rejected' }); },
  });

  const create = useMutation({
    mutationFn: () => fetch(`${API}/`, { method: 'POST', headers, body: JSON.stringify(form) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-deposits'] }); toast({ title: 'Manual deposit created' }); setShowCreate(false); },
  });

  const deposits: any[] = data.data ?? [];
  const STATUSES = ['', 'pending', 'confirming', 'manual_review', 'credited', 'failed', 'cancelled'];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Deposit Management</h1>
            <p className="text-muted-foreground text-sm mt-1">Review, credit, and manage deposit requests</p>
          </div>
          <Button onClick={() => setShowCreate(!showCreate)}><Plus className="w-4 h-4 mr-2" />Manual Deposit</Button>
        </div>

        {showCreate && (
          <Card className="border-blue-500/30">
            <CardHeader><CardTitle>Create Manual Deposit</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div><Label>User ID</Label><Input value={form.userId} onChange={e => setForm(f => ({ ...f, userId: e.target.value }))} className="mt-1 font-mono text-xs" /></div>
                <div><Label>Coin</Label><Input value={form.coin} onChange={e => setForm(f => ({ ...f, coin: e.target.value.toUpperCase() }))} className="mt-1" /></div>
                <div><Label>Amount</Label><Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} className="mt-1" /></div>
                <div><Label>Tx Hash (optional)</Label><Input value={form.txHash} onChange={e => setForm(f => ({ ...f, txHash: e.target.value }))} className="mt-1 font-mono text-xs" /></div>
                <div><Label>Notes</Label><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="mt-1" /></div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => create.mutate()} disabled={create.isPending || !form.userId || !form.amount}>Create</Button>
                <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <div className="flex gap-3 flex-wrap items-center">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search email…" className="pl-9" />
          </div>
          <div className="flex gap-1 flex-wrap">
            {STATUSES.map(s => (
              <Button key={s} size="sm" variant={statusFilter === s ? 'default' : 'outline'} onClick={() => { setStatusFilter(s); setPage(1); }} className="text-xs">
                {s || 'All'}
              </Button>
            ))}
          </div>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 text-muted-foreground text-sm">Loading…</div>
            ) : deposits.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground"><ArrowDownLeft className="w-8 h-8 mx-auto mb-3 opacity-40" /><p>No deposits found.</p></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-muted-foreground border-b border-border text-xs">
                      <th className="text-left py-3 px-4">User</th>
                      <th className="text-left py-3 px-4">Coin/Network</th>
                      <th className="text-right py-3 px-4">Amount</th>
                      <th className="text-left py-3 px-4">Status</th>
                      <th className="text-left py-3 px-4">Created</th>
                      <th className="text-right py-3 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deposits.map((row: any) => {
                      const d = row.deposit ?? row;
                      const canCredit = ['pending', 'confirming', 'manual_review'].includes(d.status);
                      return (
                        <tr key={d.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                          <td className="py-2.5 px-4">
                            <div className="font-medium truncate max-w-[150px]">{row.email ?? d.userId?.slice(0, 8)}</div>
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="font-mono font-medium">{d.coin}</div>
                            <div className="text-xs text-muted-foreground">{d.network}</div>
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono font-medium">{fmt(d.amount)}</td>
                          <td className="py-2.5 px-4">
                            <Badge variant="outline" className={`text-xs ${STATUS_COLORS[d.status] ?? ''}`}>{d.status}</Badge>
                          </td>
                          <td className="py-2.5 px-4 text-xs text-muted-foreground">{tAgo(d.createdAt)}</td>
                          <td className="py-2.5 px-4 text-right">
                            {canCredit && (
                              <div className="flex gap-1 justify-end">
                                <Button size="sm" variant="outline" className="h-7 text-xs border-green-500/50 text-green-400"
                                  onClick={() => credit.mutate({ id: d.id, notes: creditNotes[d.id] ?? '' })}
                                  disabled={credit.isPending}
                                >
                                  <CheckCircle className="w-3 h-3 mr-1" />Credit
                                </Button>
                                <Button size="sm" variant="outline" className="h-7 text-xs border-red-500/50 text-red-400"
                                  onClick={() => reject.mutate({ id: d.id, reason: 'Admin rejection' })}
                                  disabled={reject.isPending}
                                >
                                  <XCircle className="w-3 h-3 mr-1" />Reject
                                </Button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pagination */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{data.total} total</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</Button>
            <span className="px-2 py-1">Page {page}</span>
            <Button size="sm" variant="outline" onClick={() => setPage(p => p + 1)} disabled={deposits.length < 20}>Next</Button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
