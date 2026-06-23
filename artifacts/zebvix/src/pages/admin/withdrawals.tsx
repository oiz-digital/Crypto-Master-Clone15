import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { ArrowUpRight, Search, CheckCircle, XCircle, CheckCheck, Shield } from 'lucide-react';

const API = '/api/v1/admin/withdrawals';
function useH() { return { Authorization: `Bearer ${localStorage.getItem('accessToken')}`, 'Content-Type': 'application/json' }; }
function fmt(n: any, d = 6) { return parseFloat(n ?? '0').toFixed(d); }
function tAgo(d: string) { const diff = Date.now() - new Date(d).getTime(); const m = Math.floor(diff / 60000); if (m < 1) return 'just now'; if (m < 60) return `${m}m ago`; return `${Math.floor(m / 60)}h ago`; }

const STATUS_COLORS: Record<string, string> = {
  pending: 'text-yellow-400 border-yellow-500/30',
  security_check: 'text-orange-400 border-orange-500/30',
  admin_review: 'text-blue-400 border-blue-500/30',
  approved: 'text-cyan-400 border-cyan-500/30',
  processing: 'text-indigo-400 border-indigo-500/30',
  completed: 'text-green-400 border-green-500/30',
  rejected: 'text-red-400 border-red-500/30',
  cancelled: 'text-gray-400 border-gray-500/30',
  failed: 'text-red-400 border-red-500/30',
};

export default function AdminWithdrawalsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useH();
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [completeTxHash, setCompleteTxHash] = useState<Record<string, string>>({});

  const params = new URLSearchParams({ page: String(page), limit: '20' });
  if (statusFilter) params.set('status', statusFilter);

  const { data = { data: [], total: 0 }, isLoading } = useQuery({
    queryKey: ['admin-withdrawals', statusFilter, page],
    queryFn: () => fetch(`${API}/?${params}`, { headers }).then(r => r.json()),
    refetchInterval: 10_000,
  });

  const { data: qStats = {} } = useQuery({
    queryKey: ['admin-wd-queue-stats'],
    queryFn: () => fetch(`${API}/queue-stats`, { headers }).then(r => r.json()),
    refetchInterval: 15_000,
  });

  const approve = useMutation({
    mutationFn: (id: string) => fetch(`${API}/${id}/approve`, { method: 'POST', headers, body: '{}' }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-withdrawals'] }); qc.invalidateQueries({ queryKey: ['admin-wd-queue-stats'] }); toast({ title: '✅ Withdrawal approved' }); },
  });

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => fetch(`${API}/${id}/reject`, { method: 'POST', headers, body: JSON.stringify({ reason }) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-withdrawals'] }); qc.invalidateQueries({ queryKey: ['admin-wd-queue-stats'] }); toast({ title: 'Withdrawal rejected, balance restored', variant: 'destructive' }); },
  });

  const complete = useMutation({
    mutationFn: ({ id, txHash }: { id: string; txHash: string }) => fetch(`${API}/${id}/complete`, { method: 'POST', headers, body: JSON.stringify({ txHash }) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-withdrawals'] }); toast({ title: '✅ Withdrawal marked complete' }); },
  });

  const withdrawals: any[] = data.data ?? [];
  const STATUSES = ['', 'pending', 'security_check', 'admin_review', 'approved', 'completed', 'rejected', 'failed'];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Withdrawal Management</h1>
            <p className="text-muted-foreground text-sm mt-1">Approval queue, security review, and processing</p>
          </div>
        </div>

        {/* Queue Stats */}
        <div className="flex gap-2 flex-wrap">
          {[
            { key: 'pending', label: 'Pending', color: 'text-yellow-400 border-yellow-500/30' },
            { key: 'admin_review', label: 'Need Approval', color: 'text-blue-400 border-blue-500/30' },
            { key: 'approved', label: 'Approved', color: 'text-cyan-400 border-cyan-500/30' },
            { key: 'completed', label: 'Completed', color: 'text-green-400 border-green-500/30' },
            { key: 'rejected', label: 'Rejected', color: 'text-red-400 border-red-500/30' },
          ].map(s => (
            <Card key={s.key} className={`border ${s.color} cursor-pointer`} onClick={() => { setStatusFilter(s.key); setPage(1); }}>
              <CardContent className="py-2 px-3">
                <div className={`text-xs ${s.color.split(' ')[0]}`}>{s.label}</div>
                <div className="text-lg font-bold">{(qStats as any)[s.key] ?? 0}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <div className="flex gap-3 flex-wrap items-center">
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
            ) : withdrawals.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground"><ArrowUpRight className="w-8 h-8 mx-auto mb-3 opacity-40" /><p>No withdrawals found.</p></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-muted-foreground border-b border-border text-xs">
                      <th className="text-left py-3 px-4">User</th>
                      <th className="text-left py-3 px-4">Coin</th>
                      <th className="text-right py-3 px-4">Amount / Net</th>
                      <th className="text-left py-3 px-4">Address</th>
                      <th className="text-left py-3 px-4">Status</th>
                      <th className="text-left py-3 px-4">Security</th>
                      <th className="text-left py-3 px-4">Created</th>
                      <th className="text-right py-3 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {withdrawals.map((row: any) => {
                      const wr = row.withdrawal ?? row;
                      const canApprove = ['pending', 'security_check', 'admin_review'].includes(wr.status);
                      const canReject = !['completed', 'rejected', 'cancelled'].includes(wr.status);
                      const canComplete = wr.status === 'approved';
                      return (
                        <tr key={wr.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                          <td className="py-2.5 px-4">
                            <div className="font-medium truncate max-w-[120px]">{row.email ?? wr.userId?.slice(0, 8)}</div>
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="font-mono font-medium">{wr.coin}</div>
                            <div className="text-xs text-muted-foreground">{wr.network}</div>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="font-mono font-medium">{fmt(wr.amount)}</div>
                            <div className="text-xs text-muted-foreground">Net: {fmt(wr.netAmount)}</div>
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="font-mono text-xs truncate max-w-[100px]" title={wr.toAddress}>{wr.toAddress?.slice(0, 10)}…</div>
                          </td>
                          <td className="py-2.5 px-4">
                            <Badge variant="outline" className={`text-xs ${STATUS_COLORS[wr.status] ?? ''}`}>{wr.status?.replace('_', ' ')}</Badge>
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="flex gap-1">
                              {wr.otpVerified && <Badge variant="outline" className="text-xs px-1">OTP</Badge>}
                              {wr.twoFaVerified && <Badge variant="outline" className="text-xs px-1">2FA</Badge>}
                              {wr.kycVerified && <Badge variant="outline" className="text-xs px-1">KYC</Badge>}
                              {wr.riskScore > 50 && <Badge variant="destructive" className="text-xs px-1">Risk:{wr.riskScore}</Badge>}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-xs text-muted-foreground">{tAgo(wr.createdAt)}</td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="flex gap-1 justify-end">
                              {canApprove && (
                                <Button size="sm" variant="outline" className="h-7 text-xs border-green-500/50 text-green-400" onClick={() => approve.mutate(wr.id)}>
                                  <CheckCircle className="w-3 h-3" />
                                </Button>
                              )}
                              {canComplete && (
                                <Button size="sm" variant="outline" className="h-7 text-xs border-cyan-500/50 text-cyan-400"
                                  onClick={() => complete.mutate({ id: wr.id, txHash: completeTxHash[wr.id] || '' })}>
                                  <CheckCheck className="w-3 h-3" />
                                </Button>
                              )}
                              {canReject && (
                                <Button size="sm" variant="outline" className="h-7 text-xs border-red-500/50 text-red-400"
                                  onClick={() => { if (confirm('Reject and restore balance?')) reject.mutate({ id: wr.id, reason: 'Admin rejection' }); }}>
                                  <XCircle className="w-3 h-3" />
                                </Button>
                              )}
                            </div>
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
            <Button size="sm" variant="outline" onClick={() => setPage(p => p + 1)} disabled={withdrawals.length < 20}>Next</Button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
