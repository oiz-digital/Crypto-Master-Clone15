import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Vault, Plus, Lock, Unlock, Send, CheckCircle, XCircle, Clock } from 'lucide-react';

const API = '/api/v1/admin/treasury';
function useH() { return { Authorization: `Bearer ${localStorage.getItem('accessToken')}`, 'Content-Type': 'application/json' }; }
function fmt(n: any, d = 6) { return parseFloat(n ?? '0').toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d }); }

const WALLET_TYPES = ['hot', 'warm', 'cold', 'reserve', 'insurance', 'revenue', 'fee', 'settlement', 'liquidity', 'admin'];
const TYPE_COLORS: Record<string, string> = {
  hot: 'text-red-400 border-red-500/30',
  warm: 'text-orange-400 border-orange-500/30',
  cold: 'text-blue-400 border-blue-500/30',
  reserve: 'text-purple-400 border-purple-500/30',
  insurance: 'text-green-400 border-green-500/30',
  revenue: 'text-yellow-400 border-yellow-500/30',
  fee: 'text-cyan-400 border-cyan-500/30',
  settlement: 'text-pink-400 border-pink-500/30',
  liquidity: 'text-indigo-400 border-indigo-500/30',
  admin: 'text-gray-400 border-gray-500/30',
};

export default function AdminTreasuryPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useH();
  const [showCreate, setShowCreate] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [form, setForm] = useState({ name: '', walletType: 'hot', coin: 'USDT', network: 'ethereum', address: '', description: '' });
  const [txForm, setTxForm] = useState({ fromWalletId: '', toWalletId: '', coin: 'USDT', amount: '', txType: 'transfer', description: '', requiresApproval: true });

  const { data: dash, isLoading } = useQuery({
    queryKey: ['treasury-dash'],
    queryFn: () => fetch(`${API}/dashboard`, { headers }).then(r => r.json()),
    refetchInterval: 30_000,
  });

  const { data: txs = { data: [] } } = useQuery({
    queryKey: ['treasury-txs'],
    queryFn: () => fetch(`${API}/transactions?limit=20`, { headers }).then(r => r.json()),
  });

  const createWallet = useMutation({
    mutationFn: () => fetch(`${API}/wallets`, { method: 'POST', headers, body: JSON.stringify(form) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['treasury-dash'] }); toast({ title: 'Treasury wallet created' }); setShowCreate(false); },
  });

  const freeze = useMutation({
    mutationFn: (id: string) => fetch(`${API}/wallets/${id}/freeze`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['treasury-dash'] }); toast({ title: '🔒 Wallet frozen' }); },
  });

  const unfreeze = useMutation({
    mutationFn: (id: string) => fetch(`${API}/wallets/${id}/unfreeze`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['treasury-dash'] }); toast({ title: '🔓 Wallet unfrozen' }); },
  });

  const createTx = useMutation({
    mutationFn: () => fetch(`${API}/transactions`, { method: 'POST', headers, body: JSON.stringify(txForm) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['treasury-txs'] }); toast({ title: 'Transfer initiated' }); setShowTransfer(false); },
  });

  const approveTx = useMutation({
    mutationFn: (id: string) => fetch(`${API}/transactions/${id}/approve`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['treasury-txs'] }); toast({ title: '✅ Transfer approved' }); },
  });

  const rejectTx = useMutation({
    mutationFn: (id: string) => fetch(`${API}/transactions/${id}/reject`, { method: 'POST', headers, body: JSON.stringify({ reason: 'Admin rejection' }) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['treasury-txs'] }); toast({ title: 'Transfer rejected', variant: 'destructive' }); },
  });

  const wallets: any[] = dash?.wallets ?? [];
  const byType: Record<string, any[]> = dash?.byType ?? {};
  const totalByCoin: Record<string, number> = dash?.totalByCoin ?? {};

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Treasury Management</h1>
            <p className="text-muted-foreground text-sm mt-1">Hot, Warm, Cold, and Reserve wallet controls</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowTransfer(!showTransfer)}><Send className="w-4 h-4 mr-2" />Transfer</Button>
            <Button onClick={() => setShowCreate(!showCreate)}><Plus className="w-4 h-4 mr-2" />Add Wallet</Button>
          </div>
        </div>

        {/* Total by coin */}
        {Object.keys(totalByCoin).length > 0 && (
          <div className="flex gap-3 flex-wrap">
            {Object.entries(totalByCoin).map(([coin, total]) => (
              <Card key={coin} className="py-3 px-4">
                <div className="text-xs text-muted-foreground">{coin} Total</div>
                <div className="text-lg font-bold font-mono">{fmt(total)}</div>
              </Card>
            ))}
          </div>
        )}

        {/* Create Form */}
        {showCreate && (
          <Card className="border-blue-500/30">
            <CardHeader><CardTitle>Create Treasury Wallet</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div><Label>Name</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="mt-1" /></div>
                <div><Label>Type</Label>
                  <select value={form.walletType} onChange={e => setForm(f => ({ ...f, walletType: e.target.value }))} className="mt-1 w-full bg-background border border-border rounded-md px-3 py-2 text-sm">
                    {WALLET_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div><Label>Coin</Label><Input value={form.coin} onChange={e => setForm(f => ({ ...f, coin: e.target.value.toUpperCase() }))} className="mt-1" /></div>
                <div><Label>Network</Label><Input value={form.network} onChange={e => setForm(f => ({ ...f, network: e.target.value }))} className="mt-1" /></div>
                <div className="col-span-2"><Label>Address</Label><Input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="0x..." className="mt-1 font-mono text-xs" /></div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => createWallet.mutate()} disabled={createWallet.isPending || !form.name}>Create</Button>
                <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Transfer Form */}
        {showTransfer && (
          <Card className="border-purple-500/30">
            <CardHeader><CardTitle>Initiate Treasury Transfer</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div><Label>From Wallet ID</Label><Input value={txForm.fromWalletId} onChange={e => setTxForm(f => ({ ...f, fromWalletId: e.target.value }))} className="mt-1 font-mono text-xs" placeholder="UUID or leave blank" /></div>
                <div><Label>To Wallet ID</Label><Input value={txForm.toWalletId} onChange={e => setTxForm(f => ({ ...f, toWalletId: e.target.value }))} className="mt-1 font-mono text-xs" placeholder="UUID" /></div>
                <div><Label>Coin</Label><Input value={txForm.coin} onChange={e => setTxForm(f => ({ ...f, coin: e.target.value.toUpperCase() }))} className="mt-1" /></div>
                <div><Label>Amount</Label><Input type="number" value={txForm.amount} onChange={e => setTxForm(f => ({ ...f, amount: e.target.value }))} className="mt-1" /></div>
                <div><Label>Type</Label>
                  <select value={txForm.txType} onChange={e => setTxForm(f => ({ ...f, txType: e.target.value }))} className="mt-1 w-full bg-background border border-border rounded-md px-3 py-2 text-sm">
                    {['transfer', 'sweep', 'rotation', 'settlement', 'fee_collection', 'admin_credit', 'admin_debit'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div><Label>Description</Label><Input value={txForm.description} onChange={e => setTxForm(f => ({ ...f, description: e.target.value }))} className="mt-1" /></div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => createTx.mutate()} disabled={createTx.isPending || !txForm.amount}>Submit Transfer</Button>
                <Button variant="outline" onClick={() => setShowTransfer(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Wallets by Type */}
        {isLoading ? (
          <div className="text-muted-foreground text-sm">Loading…</div>
        ) : wallets.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground"><Vault className="w-8 h-8 mx-auto mb-3 opacity-40" /><p>No treasury wallets configured.</p></CardContent></Card>
        ) : (
          Object.entries(byType).map(([type, typeWallets]) => (
            <Card key={type} className={`border ${TYPE_COLORS[type] ?? 'border-border'}`}>
              <CardHeader className="pb-2">
                <CardTitle className={`text-sm font-medium uppercase tracking-wider ${TYPE_COLORS[type]?.split(' ')[0]}`}>
                  {type} Wallet{typeWallets.length > 1 ? 's' : ''}
                  <Badge variant="outline" className="ml-2 text-xs">{typeWallets.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {typeWallets.map((w: any) => (
                  <div key={w.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/20 border border-border/30">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{w.name}</span>
                        <Badge variant="outline" className="text-xs">{w.coin}</Badge>
                        {w.isFrozen && <Badge variant="destructive" className="text-xs">FROZEN</Badge>}
                        {!w.isActive && <Badge variant="secondary" className="text-xs">Inactive</Badge>}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5 font-mono">{w.address ? `${w.address.slice(0, 8)}…${w.address.slice(-6)}` : 'No address'}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-sm font-semibold">{fmt(w.balance)} {w.coin}</div>
                      {w.targetBalance && <div className="text-xs text-muted-foreground">Target: {fmt(w.targetBalance)}</div>}
                    </div>
                    <div className="flex gap-1">
                      {w.isFrozen ? (
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => unfreeze.mutate(w.id)}><Unlock className="w-3 h-3" /></Button>
                      ) : (
                        <Button size="sm" variant="outline" className="h-7 text-xs border-red-500/50 text-red-400" onClick={() => freeze.mutate(w.id)}><Lock className="w-3 h-3" /></Button>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))
        )}

        {/* Pending Transactions */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Clock className="w-4 h-4" />Recent Transactions</CardTitle></CardHeader>
          <CardContent>
            {txs.data.length === 0 ? (
              <div className="text-sm text-muted-foreground py-4">No transactions.</div>
            ) : (
              <div className="space-y-2">
                {txs.data.map((tx: any) => (
                  <div key={tx.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/20 text-sm">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">{tx.txType}</Badge>
                        <span className="font-mono font-medium">{fmt(tx.amount)} {tx.coin}</span>
                        <Badge variant={tx.status === 'completed' ? 'default' : tx.status === 'rejected' ? 'destructive' : 'secondary'} className="text-xs">{tx.status}</Badge>
                      </div>
                      {tx.description && <div className="text-xs text-muted-foreground mt-0.5">{tx.description}</div>}
                    </div>
                    {tx.status === 'pending' && (
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="h-7 text-xs border-green-500/50 text-green-400" onClick={() => approveTx.mutate(tx.id)}><CheckCircle className="w-3 h-3" /></Button>
                        <Button size="sm" variant="outline" className="h-7 text-xs border-red-500/50 text-red-400" onClick={() => rejectTx.mutate(tx.id)}><XCircle className="w-3 h-3" /></Button>
                      </div>
                    )}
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
