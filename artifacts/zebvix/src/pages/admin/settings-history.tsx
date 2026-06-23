import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { History, RotateCcw, Camera, ChevronDown, ChevronRight } from 'lucide-react';

const API = '/api/v1/admin/settings-history';

function useAuthHeaders() {
  const token = localStorage.getItem('accessToken');
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function AdminSettingsHistoryPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useAuthHeaders();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [snapshotDesc, setSnapshotDesc] = useState('');

  const { data: history = [], isLoading } = useQuery<any[]>({
    queryKey: ['settings-history'],
    queryFn: () => fetch(`${API}/`, { headers }).then(r => r.json()),
    refetchInterval: 30000,
  });

  const { data: detail } = useQuery<any>({
    queryKey: ['settings-history-detail', expanded],
    queryFn: () => fetch(`${API}/${expanded}`, { headers }).then(r => r.json()),
    enabled: !!expanded,
  });

  const rollback = useMutation({
    mutationFn: (id: string) => fetch(`${API}/${id}/rollback`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings-history'] });
      toast({ title: '✅ Settings rolled back successfully' });
    },
    onError: () => toast({ title: 'Rollback failed', variant: 'destructive' }),
  });

  const snapshot = useMutation({
    mutationFn: () => fetch(`${API}/snapshot`, {
      method: 'POST', headers,
      body: JSON.stringify({ description: snapshotDesc || 'Manual snapshot' }),
    }).then(r => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings-history'] });
      toast({ title: '📸 Snapshot saved' });
      setSnapshotDesc('');
    },
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Settings History</h1>
            <p className="text-muted-foreground text-sm mt-1">View and roll back to any previous configuration state</p>
          </div>
          <div className="flex gap-2">
            <input
              value={snapshotDesc}
              onChange={e => setSnapshotDesc(e.target.value)}
              placeholder="Snapshot description…"
              className="bg-background border border-border rounded-md px-3 py-2 text-sm w-48"
            />
            <Button variant="outline" onClick={() => snapshot.mutate()} disabled={snapshot.isPending}>
              <Camera className="w-4 h-4 mr-2" />Snapshot Now
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="text-muted-foreground text-sm">Loading history…</div>
        ) : history.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <History className="w-8 h-8 mx-auto mb-3 opacity-40" />
              <p>No settings history found. Take a snapshot to start tracking changes.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {history.map((entry: any) => (
              <Card key={entry.id} className={expanded === entry.id ? 'border-blue-500/40' : ''}>
                <CardContent className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <button
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => setExpanded(expanded === entry.id ? null : entry.id)}
                    >
                      {expanded === entry.id ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">
                          {entry.changeDescription || 'Settings changed'}
                        </span>
                        {entry.rolledBackFrom && (
                          <Badge variant="secondary" className="text-xs">Rollback</Badge>
                        )}
                        {entry.changedFields?.length > 0 && (
                          <div className="flex gap-1 flex-wrap">
                            {entry.changedFields.slice(0, 4).map((f: string) => (
                              <Badge key={f} variant="outline" className="text-xs font-mono">{f}</Badge>
                            ))}
                            {entry.changedFields.length > 4 && (
                              <Badge variant="outline" className="text-xs">+{entry.changedFields.length - 4} more</Badge>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {entry.createdByEmail ?? 'system'} · {timeAgo(entry.createdAt)} · {new Date(entry.createdAt).toLocaleString()}
                        {entry.ipAddress && ` · ${entry.ipAddress}`}
                      </div>
                    </div>

                    <Button
                      size="sm" variant="outline" className="shrink-0 text-xs h-7"
                      onClick={() => {
                        if (confirm('Roll back settings to this snapshot? This cannot be undone.')) {
                          rollback.mutate(entry.id);
                        }
                      }}
                      disabled={rollback.isPending}
                    >
                      <RotateCcw className="w-3 h-3 mr-1" />Rollback
                    </Button>
                  </div>

                  {expanded === entry.id && detail && (
                    <div className="mt-4 border-t border-border pt-4">
                      <div className="text-xs font-medium text-muted-foreground mb-2">Snapshot Preview</div>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        {['exchangeName', 'theme', 'maintenanceMode', 'tradingEnabled', 'registrationEnabled', 'kycEnabled'].map(k => (
                          detail.snapshot?.[k] !== undefined && (
                            <div key={k} className="flex items-center gap-2">
                              <span className="text-muted-foreground font-mono">{k}:</span>
                              <span className="font-medium">{String(detail.snapshot[k])}</span>
                            </div>
                          )
                        ))}
                      </div>
                      <details className="mt-3">
                        <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">Full snapshot JSON</summary>
                        <pre className="mt-2 text-xs bg-muted rounded p-3 overflow-auto max-h-64">
                          {JSON.stringify(detail.snapshot, null, 2)}
                        </pre>
                      </details>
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
