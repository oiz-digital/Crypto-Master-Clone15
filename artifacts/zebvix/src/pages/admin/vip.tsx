import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Crown, Plus, Trash2, UserCheck, Sparkles } from 'lucide-react';

const API = '/api/v1/admin/vip';
function useH() { return { Authorization: `Bearer ${localStorage.getItem('accessToken')}`, 'Content-Type': 'application/json' }; }

export default function AdminVipPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useH();
  const [editing, setEditing] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [showAssign, setShowAssign] = useState(false);
  const [assignForm, setAssignForm] = useState({ userId: '', level: 1, notes: '' });

  const { data: levels = [], isLoading } = useQuery<any[]>({
    queryKey: ['vip-levels'],
    queryFn: () => fetch(`${API}/`, { headers }).then(r => r.json()),
  });

  const seedDefaults = useMutation({
    mutationFn: () => fetch(`${API}/seed-defaults`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['vip-levels'] }); toast({ title: '✅ Default VIP levels seeded (0-9)' }); },
  });

  const updateLevel = useMutation({
    mutationFn: ({ level, data }: { level: number; data: any }) => fetch(`${API}/${level}`, { method: 'PATCH', headers, body: JSON.stringify(data) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['vip-levels'] }); toast({ title: 'VIP level updated' }); setEditing(null); },
  });

  const deleteLevel = useMutation({
    mutationFn: (level: number) => fetch(`${API}/${level}`, { method: 'DELETE', headers }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['vip-levels'] }); toast({ title: 'VIP level deleted' }); },
  });

  const assign = useMutation({
    mutationFn: () => fetch(`${API}/assign`, { method: 'POST', headers, body: JSON.stringify(assignForm) }).then(r => r.json()),
    onSuccess: () => { toast({ title: `VIP ${assignForm.level} assigned` }); setShowAssign(false); },
    onError: (e: any) => toast({ title: e.message || 'Error', variant: 'destructive' }),
  });

  function startEdit(l: any) {
    setEditing(l.level);
    setEditForm({
      name: l.name, makerFee: l.makerFee, takerFee: l.takerFee,
      minMonthlyVolume: l.minMonthlyVolume, withdrawalLimitUsdt: l.withdrawalLimitUsdt,
      referralCommissionPercent: l.referralCommissionPercent, badgeColor: l.badgeColor,
    });
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">VIP Level Management</h1>
            <p className="text-muted-foreground text-sm mt-1">Configure VIP 0–9 fee tiers, volume thresholds and benefits</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowAssign(!showAssign)}><UserCheck className="w-4 h-4 mr-2" />Assign VIP</Button>
            {levels.length === 0 && (
              <Button onClick={() => seedDefaults.mutate()} disabled={seedDefaults.isPending}>
                <Sparkles className="w-4 h-4 mr-2" />Seed Defaults
              </Button>
            )}
          </div>
        </div>

        {/* Assign Form */}
        {showAssign && (
          <Card className="border-yellow-500/30">
            <CardHeader><CardTitle>Assign VIP Level to User</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div><Label>User ID</Label><Input value={assignForm.userId} onChange={e => setAssignForm(f => ({ ...f, userId: e.target.value }))} className="mt-1 font-mono text-xs" /></div>
                <div><Label>VIP Level</Label>
                  <select value={assignForm.level} onChange={e => setAssignForm(f => ({ ...f, level: parseInt(e.target.value) }))} className="mt-1 w-full bg-background border border-border rounded-md px-3 py-2 text-sm">
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => <option key={n} value={n}>VIP {n}</option>)}
                  </select>
                </div>
                <div><Label>Notes</Label><Input value={assignForm.notes} onChange={e => setAssignForm(f => ({ ...f, notes: e.target.value }))} className="mt-1" /></div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => assign.mutate()} disabled={assign.isPending || !assignForm.userId}>Assign</Button>
                <Button variant="outline" onClick={() => setShowAssign(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="text-muted-foreground text-sm">Loading…</div>
        ) : levels.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Crown className="w-8 h-8 mx-auto mb-3 opacity-40" />
              <p>No VIP levels configured.</p>
              <Button className="mt-3" onClick={() => seedDefaults.mutate()} disabled={seedDefaults.isPending}>
                <Sparkles className="w-4 h-4 mr-2" />Seed Default Levels (VIP 0–9)
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {levels.map((l: any) => (
              <Card key={l.level} className="border-border/60">
                <CardContent className="py-3 px-4">
                  {editing === l.level ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-full flex-shrink-0" style={{ backgroundColor: editForm.badgeColor }} />
                        <span className="font-bold">Editing VIP {l.level}</span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                        <div><Label className="text-xs">Name</Label><Input value={editForm.name} onChange={e => setEditForm((f: any) => ({ ...f, name: e.target.value }))} className="mt-1 h-8 text-sm" /></div>
                        <div><Label className="text-xs">Maker Fee</Label><Input value={editForm.makerFee} onChange={e => setEditForm((f: any) => ({ ...f, makerFee: e.target.value }))} className="mt-1 h-8 text-sm font-mono" /></div>
                        <div><Label className="text-xs">Taker Fee</Label><Input value={editForm.takerFee} onChange={e => setEditForm((f: any) => ({ ...f, takerFee: e.target.value }))} className="mt-1 h-8 text-sm font-mono" /></div>
                        <div><Label className="text-xs">Min Volume/mo ($)</Label><Input value={editForm.minMonthlyVolume} onChange={e => setEditForm((f: any) => ({ ...f, minMonthlyVolume: e.target.value }))} className="mt-1 h-8 text-sm" /></div>
                        <div><Label className="text-xs">Withdrawal Limit ($)</Label><Input value={editForm.withdrawalLimitUsdt} onChange={e => setEditForm((f: any) => ({ ...f, withdrawalLimitUsdt: e.target.value }))} className="mt-1 h-8 text-sm" /></div>
                        <div><Label className="text-xs">Referral %</Label><Input value={editForm.referralCommissionPercent} onChange={e => setEditForm((f: any) => ({ ...f, referralCommissionPercent: e.target.value }))} className="mt-1 h-8 text-sm" /></div>
                        <div><Label className="text-xs">Badge Color</Label><Input type="color" value={editForm.badgeColor} onChange={e => setEditForm((f: any) => ({ ...f, badgeColor: e.target.value }))} className="mt-1 h-8" /></div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => updateLevel.mutate({ level: l.level, data: editForm })} disabled={updateLevel.isPending}>Save</Button>
                        <Button size="sm" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ backgroundColor: l.badgeColor }}>
                        {l.level}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm">{l.name}</span>
                          {!l.isActive && <Badge variant="secondary" className="text-xs">Inactive</Badge>}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5 flex gap-4 flex-wrap">
                          <span>Maker: <code className="font-mono">{(parseFloat(l.makerFee) * 100).toFixed(4)}%</code></span>
                          <span>Taker: <code className="font-mono">{(parseFloat(l.takerFee) * 100).toFixed(4)}%</code></span>
                          <span>Min Vol: ${parseFloat(l.minMonthlyVolume ?? '0').toLocaleString()}/mo</span>
                          <span>Withdrawal: ${parseFloat(l.withdrawalLimitUsdt ?? '0').toLocaleString()}/day</span>
                          <span>Referral: {l.referralCommissionPercent}%</span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => startEdit(l)}>Edit</Button>
                        {l.level > 0 && (
                          <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-muted-foreground hover:text-red-400"
                            onClick={() => { if (confirm(`Delete VIP ${l.level}?`)) deleteLevel.mutate(l.level); }}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
