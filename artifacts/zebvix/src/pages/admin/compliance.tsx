import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Scale, Plus, FileCheck, AlertTriangle, User } from 'lucide-react';

const API = '/api/v1/admin/compliance';
function useH() { return { Authorization: `Bearer ${localStorage.getItem('accessToken')}`, 'Content-Type': 'application/json' }; }
function tAgo(d: string) { const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago`; }

const RISK_COLORS: Record<string, string> = {
  low: 'text-green-400 border-green-500/30', medium: 'text-yellow-400 border-yellow-500/30',
  high: 'text-orange-400 border-orange-500/30', critical: 'text-red-400 border-red-500/30',
};
const CASE_TYPES = ['aml', 'pep', 'sanctions', 'travel_rule', 'kyc', 'risk_review', 'suspicious_activity', 'other'];

export default function AdminCompliancePage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useH();
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<'cases' | 'kyc'>('cases');
  const [statusFilter, setStatusFilter] = useState('open');
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ userId: '', caseType: 'kyc', title: '', description: '', riskLevel: 'low', priority: 'normal', userEmail: '' });

  const { data: dash } = useQuery({
    queryKey: ['compliance-dash'],
    queryFn: () => fetch(`${API}/dashboard`, { headers }).then(r => r.json()),
    refetchInterval: 30_000,
  });

  const params = new URLSearchParams({ page: String(page), limit: '20' });
  if (statusFilter) params.set('status', statusFilter);

  const { data: cases = { data: [], total: 0 } } = useQuery({
    queryKey: ['compliance-cases', page, statusFilter],
    queryFn: () => fetch(`${API}/cases?${params}`, { headers }).then(r => r.json()),
    enabled: tab === 'cases',
    refetchInterval: 15_000,
  });

  const kycParams = new URLSearchParams({ page: String(page), limit: '20', status: 'pending' });
  const { data: kycQueue = { data: [], total: 0 } } = useQuery({
    queryKey: ['kyc-queue'],
    queryFn: () => fetch(`${API}/kyc-queue?${kycParams}`, { headers }).then(r => r.json()),
    enabled: tab === 'kyc',
    refetchInterval: 10_000,
  });

  const createCase = useMutation({
    mutationFn: () => fetch(`${API}/cases`, { method: 'POST', headers, body: JSON.stringify(createForm) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['compliance-cases'] }); toast({ title: 'Compliance case created' }); setShowCreate(false); },
    onError: (e: any) => toast({ title: e.message || 'Error', variant: 'destructive' }),
  });

  const updateCase = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => fetch(`${API}/cases/${id}`, { method: 'PATCH', headers, body: JSON.stringify(data) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['compliance-cases'] }); toast({ title: 'Case updated' }); },
  });

  const stats = dash?.stats ?? {};
  const byType: any[] = dash?.byType ?? [];
  const casesList: any[] = cases.data ?? [];
  const kycList: any[] = kycQueue.data ?? [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Compliance Center</h1>
            <p className="text-muted-foreground text-sm mt-1">KYC, AML, PEP, risk review and compliance case management</p>
          </div>
          <Button onClick={() => setShowCreate(!showCreate)}><Plus className="w-4 h-4 mr-2" />New Case</Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total Cases', value: stats.totalCases ?? 0 },
            { label: 'Open', value: stats.openCases ?? 0, color: 'text-red-400' },
            { label: 'High Risk', value: stats.highRisk ?? 0, color: 'text-orange-400' },
            { label: 'Critical', value: stats.critical ?? 0, color: 'text-red-400' },
            { label: 'KYC Pending', value: stats.pendingKyc ?? 0, color: 'text-yellow-400' },
            { label: 'KYC In Review', value: stats.reviewKyc ?? 0, color: 'text-blue-400' },
          ].map(s => (
            <Card key={s.label}><CardContent className="pt-3 pb-3">
              <div className="text-xs text-muted-foreground">{s.label}</div>
              <div className={`text-xl font-bold ${s.color ?? ''}`}>{s.value}</div>
            </CardContent></Card>
          ))}
        </div>

        {/* Case Types */}
        {byType.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {byType.map((t: any) => (
              <Badge key={t.caseType} variant="outline" className="text-xs px-3 py-1">
                {t.caseType}: {t.open} open / {t.count} total
              </Badge>
            ))}
          </div>
        )}

        {/* Create Form */}
        {showCreate && (
          <Card className="border-blue-500/30">
            <CardHeader><CardTitle>Create Compliance Case</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div><Label className="text-xs">User ID</Label><Input value={createForm.userId} onChange={e => setCreateForm(f => ({ ...f, userId: e.target.value }))} className="mt-1 h-8 font-mono text-xs" /></div>
                <div><Label className="text-xs">Case Type</Label>
                  <select value={createForm.caseType} onChange={e => setCreateForm(f => ({ ...f, caseType: e.target.value }))} className="mt-1 w-full bg-background border border-border rounded-md px-3 py-1 text-sm h-8">
                    {CASE_TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ').toUpperCase()}</option>)}
                  </select>
                </div>
                <div><Label className="text-xs">Risk Level</Label>
                  <select value={createForm.riskLevel} onChange={e => setCreateForm(f => ({ ...f, riskLevel: e.target.value }))} className="mt-1 w-full bg-background border border-border rounded-md px-3 py-1 text-sm h-8">
                    {['low', 'medium', 'high', 'critical'].map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="col-span-2"><Label className="text-xs">Title</Label><Input value={createForm.title} onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))} className="mt-1 h-8" /></div>
                <div><Label className="text-xs">Priority</Label>
                  <select value={createForm.priority} onChange={e => setCreateForm(f => ({ ...f, priority: e.target.value }))} className="mt-1 w-full bg-background border border-border rounded-md px-3 py-1 text-sm h-8">
                    {['low', 'normal', 'high', 'urgent'].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => createCase.mutate()} disabled={createCase.isPending || !createForm.userId || !createForm.title}>Create Case</Button>
                <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <div className="flex gap-1 border-b border-border">
          {(['cases', 'kyc'] as const).map(t => (
            <button key={t} onClick={() => { setTab(t); setPage(1); }} className={`px-4 py-2 text-sm font-medium transition-colors capitalize ${tab === t ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
              {t === 'kyc' ? 'KYC Queue' : 'Cases'}
              {t === 'kyc' && stats.pendingKyc > 0 && <Badge className="ml-2 text-xs h-4">{stats.pendingKyc}</Badge>}
            </button>
          ))}
          {tab === 'cases' && (
            <div className="ml-auto flex gap-1 items-center pb-1">
              {['', 'open', 'in_review', 'escalated', 'cleared', 'flagged', 'closed'].map(s => (
                <Button key={s} size="sm" variant={statusFilter === s ? 'default' : 'outline'} onClick={() => { setStatusFilter(s); setPage(1); }} className="text-xs h-6">{s || 'All'}</Button>
              ))}
            </div>
          )}
        </div>

        {/* Cases List */}
        {tab === 'cases' && (
          <Card>
            <CardContent className="p-0">
              {casesList.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground"><Scale className="w-8 h-8 mx-auto mb-3 opacity-40" /><p>No compliance cases.</p></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="text-muted-foreground border-b border-border text-xs">
                      <th className="text-left py-2 px-4">Case</th>
                      <th className="text-left py-2 px-4">User</th>
                      <th className="text-left py-2 px-4">Type</th>
                      <th className="text-left py-2 px-4">Risk</th>
                      <th className="text-left py-2 px-4">Priority</th>
                      <th className="text-left py-2 px-4">Status</th>
                      <th className="text-left py-2 px-4">Created</th>
                      <th className="text-right py-2 px-4">Actions</th>
                    </tr></thead>
                    <tbody>
                      {casesList.map((row: any) => {
                        const c = row.case ?? row;
                        return (
                          <tr key={c.id} className="border-b border-border/50 hover:bg-muted/20">
                            <td className="py-2 px-4 max-w-[160px]"><div className="text-xs font-medium truncate">{c.title}</div></td>
                            <td className="py-2 px-4 text-xs text-muted-foreground truncate max-w-[120px]">{row.email ?? c.userId?.slice(0, 8)}</td>
                            <td className="py-2 px-4"><Badge variant="outline" className="text-xs">{c.caseType}</Badge></td>
                            <td className="py-2 px-4"><Badge variant="outline" className={`text-xs ${RISK_COLORS[c.riskLevel] ?? ''}`}>{c.riskLevel}</Badge></td>
                            <td className="py-2 px-4 text-xs capitalize">{c.priority}</td>
                            <td className="py-2 px-4 text-xs capitalize">{c.status?.replace('_', ' ')}</td>
                            <td className="py-2 px-4 text-xs text-muted-foreground">{tAgo(c.createdAt)}</td>
                            <td className="py-2 px-4 text-right">
                              <div className="flex gap-1 justify-end">
                                {c.status === 'open' && <Button size="sm" variant="outline" className="h-6 text-xs" onClick={() => updateCase.mutate({ id: c.id, data: { status: 'in_review' } })}>Review</Button>}
                                {['open', 'in_review'].includes(c.status) && <Button size="sm" variant="outline" className="h-6 text-xs border-green-500/50 text-green-400" onClick={() => updateCase.mutate({ id: c.id, data: { status: 'cleared' } })}>Clear</Button>}
                                {['open', 'in_review'].includes(c.status) && <Button size="sm" variant="outline" className="h-6 text-xs border-red-500/50 text-red-400" onClick={() => updateCase.mutate({ id: c.id, data: { status: 'flagged' } })}>Flag</Button>}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div className="flex items-center justify-between p-3 text-xs text-muted-foreground border-t border-border">
                    <span>{cases.total} total</span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="h-6" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</Button>
                      <span>p{page}</span>
                      <Button size="sm" variant="outline" className="h-6" onClick={() => setPage(p => p + 1)} disabled={casesList.length < 20}>Next</Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* KYC Queue */}
        {tab === 'kyc' && (
          <Card>
            <CardContent className="p-0">
              {kycList.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground"><FileCheck className="w-8 h-8 mx-auto mb-3 opacity-40" /><p>KYC queue is empty.</p></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="text-muted-foreground border-b border-border text-xs">
                      <th className="text-left py-2 px-4">User</th>
                      <th className="text-left py-2 px-4">Level</th>
                      <th className="text-left py-2 px-4">Document</th>
                      <th className="text-left py-2 px-4">Status</th>
                      <th className="text-left py-2 px-4">Submitted</th>
                    </tr></thead>
                    <tbody>
                      {kycList.map((row: any) => {
                        const k = row.kyc ?? row;
                        return (
                          <tr key={k.id} className="border-b border-border/50 hover:bg-muted/20">
                            <td className="py-2 px-4 text-xs">{row.name ?? row.email ?? k.userId?.slice(0, 8)}</td>
                            <td className="py-2 px-4"><Badge variant="outline" className="text-xs">Level {k.level}</Badge></td>
                            <td className="py-2 px-4 text-xs capitalize">{k.documentType?.replace('_', ' ')}</td>
                            <td className="py-2 px-4"><Badge variant="secondary" className="text-xs">{k.status}</Badge></td>
                            <td className="py-2 px-4 text-xs text-muted-foreground">{k.submittedAt ? tAgo(k.submittedAt) : '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
