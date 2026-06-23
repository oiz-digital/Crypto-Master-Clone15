import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Terminal, AlertOctagon, Megaphone, Database, LogOut, Server, Plus, Trash2, RefreshCw } from 'lucide-react';

const API = '/api/v1/admin/system';
function useH() { return { Authorization: `Bearer ${localStorage.getItem('accessToken')}`, 'Content-Type': 'application/json' }; }
function tAgo(d: string) { const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago`; }

export default function AdminSystemPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useH();
  const [activeTab, setActiveTab] = useState<'emergency' | 'broadcast' | 'backup' | 'sessions' | 'info'>('emergency');
  const [broadcastForm, setBroadcastForm] = useState({ title: '', message: '', type: 'announcement', severity: 'info', targetUserId: '' });
  const [forceLogoutUserId, setForceLogoutUserId] = useState('');
  const [backupPage, setBackupPage] = useState(1);

  const { data: sysInfo } = useQuery({
    queryKey: ['sys-info'],
    queryFn: () => fetch(`${API}/info`, { headers }).then(r => r.json()),
    refetchInterval: 30_000,
  });

  const { data: backups = { data: [], total: 0 } } = useQuery({
    queryKey: ['backups', backupPage],
    queryFn: () => fetch(`${API}/backups?page=${backupPage}&limit=15`, { headers }).then(r => r.json()),
    enabled: activeTab === 'backup',
    refetchInterval: 10_000,
  });

  const { data: sessions = { data: [], total: 0 } } = useQuery({
    queryKey: ['live-sessions'],
    queryFn: () => fetch(`${API}/live-sessions?limit=20`, { headers }).then(r => r.json()),
    enabled: activeTab === 'sessions',
    refetchInterval: 15_000,
  });

  const emergencyStop = useMutation({
    mutationFn: (reason: string) => fetch(`${API}/emergency-stop`, { method: 'POST', headers, body: JSON.stringify({ reason }) }).then(r => r.json()),
    onSuccess: (d) => { toast({ title: `🛑 Emergency Stop: ${d.haltedMarkets} markets halted`, variant: 'destructive' }); },
  });

  const resumeAll = useMutation({
    mutationFn: () => fetch(`${API}/resume-all`, { method: 'POST', headers, body: '{}' }).then(r => r.json()),
    onSuccess: (d) => { toast({ title: `✅ ${d.resumedMarkets} markets resumed` }); },
  });

  const forceLogout = useMutation({
    mutationFn: (uid: string) => fetch(`${API}/force-logout/${uid}`, { method: 'POST', headers, body: '{}' }).then(r => r.json()),
    onSuccess: (d) => { toast({ title: d.message }); setForceLogoutUserId(''); qc.invalidateQueries({ queryKey: ['live-sessions'] }); },
    onError: () => toast({ title: 'Error — check User ID', variant: 'destructive' }),
  });

  const forceLogoutAll = useMutation({
    mutationFn: () => fetch(`${API}/force-logout-all`, { method: 'POST', headers, body: JSON.stringify({ reason: 'Admin force logout all' }) }).then(r => r.json()),
    onSuccess: () => { toast({ title: 'All sessions terminated', variant: 'destructive' }); qc.invalidateQueries({ queryKey: ['live-sessions'] }); },
  });

  const broadcast = useMutation({
    mutationFn: () => fetch(`${API}/broadcast`, { method: 'POST', headers, body: JSON.stringify(broadcastForm) }).then(r => r.json()),
    onSuccess: () => { toast({ title: '📢 Broadcast sent' }); setBroadcastForm(f => ({ ...f, title: '', message: '' })); },
  });

  const createBackup = useMutation({
    mutationFn: ({ backupType, scope }: { backupType: string; scope: string }) =>
      fetch(`${API}/backups`, { method: 'POST', headers, body: JSON.stringify({ backupType, scope }) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['backups'] }); toast({ title: '💾 Backup initiated' }); },
  });

  const deleteBackup = useMutation({
    mutationFn: (id: string) => fetch(`${API}/backups/${id}`, { method: 'DELETE', headers }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['backups'] }); toast({ title: 'Backup deleted' }); },
  });

  const backupList: any[] = backups.data ?? [];
  const sessionList: any[] = sessions.data ?? [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">System Operations</h1>
            <p className="text-muted-foreground text-sm mt-1">Emergency controls, broadcast, backup/restore and session management</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-border">
          {(['emergency', 'broadcast', 'backup', 'sessions', 'info'] as const).map(t => (
            <button key={t} onClick={() => setActiveTab(t)} className={`px-4 py-2 text-sm font-medium transition-colors capitalize ${activeTab === t ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
              {t === 'emergency' ? '🚨 Emergency' : t === 'broadcast' ? '📢 Broadcast' : t === 'backup' ? '💾 Backup' : t === 'sessions' ? '👥 Sessions' : '⚙️ Info'}
            </button>
          ))}
        </div>

        {/* Emergency Tab */}
        {activeTab === 'emergency' && (
          <div className="space-y-4">
            <Card className="border-red-500/30">
              <CardHeader><CardTitle className="flex items-center gap-2 text-red-400"><AlertOctagon className="w-5 h-5" />Emergency Controls</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 space-y-3">
                    <div><div className="font-semibold text-sm text-red-400">Emergency Stop All Trading</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Halts all markets immediately. Circuit breakers activate.</div>
                    </div>
                    <Button variant="destructive" className="w-full" onClick={() => { if (confirm('EMERGENCY STOP all trading? This will halt all markets.')) emergencyStop.mutate('Emergency stop initiated by admin'); }} disabled={emergencyStop.isPending}>
                      <AlertOctagon className="w-4 h-4 mr-2" />EMERGENCY STOP
                    </Button>
                  </div>
                  <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/30 space-y-3">
                    <div><div className="font-semibold text-sm text-green-400">Resume All Markets</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Restores all halted markets to trading status.</div>
                    </div>
                    <Button variant="outline" className="w-full border-green-500/50 text-green-400" onClick={() => { if (confirm('Resume all markets?')) resumeAll.mutate(); }} disabled={resumeAll.isPending}>
                      <RefreshCw className="w-4 h-4 mr-2" />Resume All Markets
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-orange-500/30">
              <CardHeader><CardTitle className="flex items-center gap-2 text-orange-400"><LogOut className="w-5 h-5" />Force Logout</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-3 items-end">
                  <div className="flex-1"><Label className="text-xs">User ID (UUID)</Label><Input value={forceLogoutUserId} onChange={e => setForceLogoutUserId(e.target.value)} className="mt-1 h-8 font-mono text-xs" placeholder="UUID" /></div>
                  <Button variant="outline" className="border-orange-500/50 text-orange-400 h-8" onClick={() => { if (forceLogoutUserId) forceLogout.mutate(forceLogoutUserId); }} disabled={!forceLogoutUserId || forceLogout.isPending}>Force Logout User</Button>
                </div>
                <div className="pt-2 border-t border-border">
                  <Button variant="outline" className="border-red-500/50 text-red-400 w-full" onClick={() => { if (confirm('Terminate ALL user sessions? You will remain logged in.')) forceLogoutAll.mutate(); }} disabled={forceLogoutAll.isPending}>
                    <LogOut className="w-4 h-4 mr-2" />Force Logout ALL Users
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Broadcast Tab */}
        {activeTab === 'broadcast' && (
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Megaphone className="w-4 h-4" />Broadcast Message</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2"><Label className="text-xs">Title</Label><Input value={broadcastForm.title} onChange={e => setBroadcastForm(f => ({ ...f, title: e.target.value }))} className="mt-1" /></div>
                <div className="col-span-2">
                  <Label className="text-xs">Message</Label>
                  <textarea value={broadcastForm.message} onChange={e => setBroadcastForm(f => ({ ...f, message: e.target.value }))} className="mt-1 w-full h-24 bg-background border border-border rounded-md px-3 py-2 text-sm resize-none" />
                </div>
                <div><Label className="text-xs">Type</Label>
                  <select value={broadcastForm.type} onChange={e => setBroadcastForm(f => ({ ...f, type: e.target.value }))} className="mt-1 w-full bg-background border border-border rounded-md px-3 py-2 text-sm">
                    {['announcement', 'maintenance', 'alert', 'promotion', 'system'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div><Label className="text-xs">Severity</Label>
                  <select value={broadcastForm.severity} onChange={e => setBroadcastForm(f => ({ ...f, severity: e.target.value }))} className="mt-1 w-full bg-background border border-border rounded-md px-3 py-2 text-sm">
                    {['info', 'warning', 'critical', 'emergency'].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="col-span-2"><Label className="text-xs">Target User ID (leave blank to broadcast to all)</Label><Input value={broadcastForm.targetUserId} onChange={e => setBroadcastForm(f => ({ ...f, targetUserId: e.target.value }))} className="mt-1 font-mono text-xs" placeholder="Leave blank for all users" /></div>
              </div>
              <Button onClick={() => broadcast.mutate()} disabled={broadcast.isPending || !broadcastForm.title || !broadcastForm.message}>
                <Megaphone className="w-4 h-4 mr-2" />Send Broadcast
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Backup Tab */}
        {activeTab === 'backup' && (
          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-sm">Create Backup</CardTitle></CardHeader>
              <CardContent className="flex gap-3 flex-wrap">
                {[
                  { type: 'manual', scope: 'full', label: '🗂️ Full Backup' },
                  { type: 'manual', scope: 'schema', label: '📐 Schema Only' },
                  { type: 'manual', scope: 'data', label: '📊 Data Only' },
                  { type: 'manual', scope: 'wallets', label: '💰 Wallets' },
                ].map(b => (
                  <Button key={b.label} variant="outline" onClick={() => createBackup.mutate({ backupType: b.type, scope: b.scope })} disabled={createBackup.isPending} className="text-sm">
                    {b.label}
                  </Button>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-sm">Backup History</CardTitle></CardHeader>
              <CardContent className="p-0">
                {backupList.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground text-sm"><Database className="w-6 h-6 mx-auto mb-2 opacity-40" />No backups yet.</div>
                ) : (
                  <table className="w-full text-sm">
                    <thead><tr className="text-muted-foreground border-b border-border text-xs">
                      <th className="text-left py-2 px-4">File</th>
                      <th className="text-left py-2 px-4">Type</th>
                      <th className="text-left py-2 px-4">Scope</th>
                      <th className="text-left py-2 px-4">Status</th>
                      <th className="text-left py-2 px-4">Size</th>
                      <th className="text-left py-2 px-4">Duration</th>
                      <th className="text-left py-2 px-4">Created</th>
                      <th className="text-right py-2 px-4"></th>
                    </tr></thead>
                    <tbody>
                      {backupList.map((b: any) => (
                        <tr key={b.id} className="border-b border-border/50 hover:bg-muted/20">
                          <td className="py-2 px-4 font-mono text-xs truncate max-w-[200px]">{b.fileName ?? b.id.slice(0, 16) + '…'}</td>
                          <td className="py-2 px-4 text-xs capitalize">{b.backupType}</td>
                          <td className="py-2 px-4 text-xs capitalize">{b.scope}</td>
                          <td className="py-2 px-4"><Badge variant={b.status === 'completed' ? 'default' : b.status === 'failed' ? 'destructive' : 'secondary'} className="text-xs">{b.status}</Badge></td>
                          <td className="py-2 px-4 text-xs">{b.fileSizeMb ? `${parseFloat(b.fileSizeMb).toFixed(1)} MB` : '—'}</td>
                          <td className="py-2 px-4 text-xs">{b.durationSec ? `${b.durationSec}s` : '—'}</td>
                          <td className="py-2 px-4 text-xs text-muted-foreground">{tAgo(b.createdAt)}</td>
                          <td className="py-2 px-4 text-right">
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-muted-foreground hover:text-red-400" onClick={() => deleteBackup.mutate(b.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Sessions Tab */}
        {activeTab === 'sessions' && (
          <Card>
            <CardHeader><CardTitle className="text-sm">Live Sessions ({sessions.total})</CardTitle></CardHeader>
            <CardContent className="p-0">
              {sessionList.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground text-sm">No active sessions.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead><tr className="text-muted-foreground border-b border-border text-xs">
                    <th className="text-left py-2 px-4">User</th>
                    <th className="text-left py-2 px-4">Name</th>
                    <th className="text-left py-2 px-4">Created</th>
                    <th className="text-left py-2 px-4">Expires</th>
                    <th className="text-right py-2 px-4"></th>
                  </tr></thead>
                  <tbody>
                    {sessionList.map((row: any) => {
                      const s = row.session ?? row;
                      return (
                        <tr key={s.id} className="border-b border-border/50 hover:bg-muted/20">
                          <td className="py-2 px-4 text-xs truncate max-w-[150px]">{row.email}</td>
                          <td className="py-2 px-4 text-xs">{row.firstName} {row.lastName}</td>
                          <td className="py-2 px-4 text-xs text-muted-foreground">{tAgo(s.createdAt)}</td>
                          <td className="py-2 px-4 text-xs text-muted-foreground">{tAgo(s.expiresAt)}</td>
                          <td className="py-2 px-4 text-right">
                            <Button size="sm" variant="outline" className="h-6 text-xs border-orange-500/50 text-orange-400" onClick={() => { if (confirm('Force logout this user?')) forceLogout.mutate(s.userId); }}>
                              <LogOut className="w-3 h-3" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        )}

        {/* Info Tab */}
        {activeTab === 'info' && sysInfo && (
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Server className="w-4 h-4" />Server Info</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {[
                  ['Node.js', sysInfo.node], ['Platform', sysInfo.platform], ['Architecture', sysInfo.arch],
                  ['Process ID', sysInfo.pid], ['Environment', sysInfo.env],
                  ['Uptime', `${Math.floor(sysInfo.uptime / 3600)}h ${Math.floor((sysInfo.uptime % 3600) / 60)}m`],
                  ['Started At', new Date(sysInfo.startedAt).toLocaleString()],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between py-0.5 border-b border-border/30">
                    <span className="text-muted-foreground text-xs">{k}</span>
                    <span className="font-mono text-xs">{v}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Terminal className="w-4 h-4" />Memory</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {Object.entries(sysInfo.memory ?? {}).map(([k, v]) => (
                  <div key={k} className="flex justify-between py-0.5 border-b border-border/30">
                    <span className="text-muted-foreground text-xs capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                    <span className="font-mono text-xs">{String(v)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
