import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Bell, Mail, MessageSquare, Globe, Plus, Trash2, TestTube, Save } from 'lucide-react';

const API = '/api/v1/admin/notifications';
function useH() { return { Authorization: `Bearer ${localStorage.getItem('accessToken')}`, 'Content-Type': 'application/json' }; }

const CHANNEL_ICONS: Record<string, any> = {
  email: Mail, sms: MessageSquare, browser: Globe,
  push: Bell, telegram: MessageSquare, discord: Globe, webhook: Globe,
};

const CHANNEL_COLORS: Record<string, string> = {
  email: 'text-blue-400', sms: 'text-green-400', browser: 'text-purple-400',
  push: 'text-yellow-400', telegram: 'text-cyan-400', discord: 'text-indigo-400', webhook: 'text-orange-400',
};

export default function AdminNotificationsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const headers = useH();
  const [activeTab, setActiveTab] = useState<'channels' | 'smtp' | 'sms'>('channels');
  const [editChannel, setEditChannel] = useState<string | null>(null);
  const [channelConfig, setChannelConfig] = useState<any>({});
  const [smtpForm, setSmtpForm] = useState({ name: '', host: '', port: 587, secure: false, username: '', password: '', fromName: 'Zebvix Exchange', fromEmail: '', replyEmail: '', isDefault: true });
  const [testEmail, setTestEmail] = useState('');
  const [testPhone, setTestPhone] = useState('');
  const [smsForm, setSmsForm] = useState<any>({});

  const { data: channels = [] } = useQuery<any[]>({
    queryKey: ['notification-channels'],
    queryFn: () => fetch(`${API}/channels`, { headers }).then(r => r.json()),
  });

  const { data: smtpList = [] } = useQuery<any[]>({
    queryKey: ['smtp-list'],
    queryFn: () => fetch(`${API}/smtp`, { headers }).then(r => r.json()),
  });

  const { data: smsData } = useQuery<any>({
    queryKey: ['sms-config'],
    queryFn: () => fetch(`${API}/sms`, { headers }).then(r => r.json()),
  });

  const toggleChannel = useMutation({
    mutationFn: (ch: string) => fetch(`${API}/channels/${ch}/toggle`, { method: 'POST', headers }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['notification-channels'] }); toast({ title: 'Channel toggled' }); },
  });

  const updateChannel = useMutation({
    mutationFn: ({ ch, data }: { ch: string; data: any }) => fetch(`${API}/channels/${ch}`, { method: 'PUT', headers, body: JSON.stringify(data) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['notification-channels'] }); toast({ title: 'Channel config saved' }); setEditChannel(null); },
  });

  const createSmtp = useMutation({
    mutationFn: () => fetch(`${API}/smtp`, { method: 'POST', headers, body: JSON.stringify(smtpForm) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['smtp-list'] }); toast({ title: 'SMTP config saved' }); setSmtpForm(f => ({ ...f, password: '' })); },
    onError: (e: any) => toast({ title: e.message || 'Error', variant: 'destructive' }),
  });

  const deleteSmtp = useMutation({
    mutationFn: (id: string) => fetch(`${API}/smtp/${id}`, { method: 'DELETE', headers }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['smtp-list'] }); toast({ title: 'SMTP config deleted' }); },
  });

  const testSmtp = useMutation({
    mutationFn: (id: string) => fetch(`${API}/smtp/${id}/test`, { method: 'POST', headers, body: JSON.stringify({ to: testEmail }) }).then(r => r.json()),
    onSuccess: (d) => toast({ title: d.message }),
    onError: () => toast({ title: 'Test failed', variant: 'destructive' }),
  });

  const saveSms = useMutation({
    mutationFn: () => fetch(`${API}/sms`, { method: 'PATCH', headers, body: JSON.stringify({ smsConfig: smsForm }) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['sms-config'] }); toast({ title: 'SMS config saved' }); },
  });

  const testSms = useMutation({
    mutationFn: () => fetch(`${API}/sms/test`, { method: 'POST', headers, body: JSON.stringify({ phone: testPhone }) }).then(r => r.json()),
    onSuccess: (d) => toast({ title: d.message }),
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Notification Settings</h1>
          <p className="text-muted-foreground text-sm mt-1">Configure channels, SMTP, SMS, and notification events</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-border">
          {(['channels', 'smtp', 'sms'] as const).map(t => (
            <button key={t} onClick={() => setActiveTab(t)} className={`px-4 py-2 text-sm font-medium transition-colors capitalize ${activeTab === t ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
              {t === 'smtp' ? 'SMTP Email' : t === 'sms' ? 'SMS' : 'Channels'}
            </button>
          ))}
        </div>

        {/* Channels Tab */}
        {activeTab === 'channels' && (
          <div className="space-y-3">
            {channels.map((ch: any) => {
              const Icon = CHANNEL_ICONS[ch.channel] ?? Bell;
              const color = CHANNEL_COLORS[ch.channel] ?? 'text-muted-foreground';
              return (
                <Card key={ch.channel}>
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center gap-4">
                      <Icon className={`w-5 h-5 flex-shrink-0 ${color}`} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm capitalize">{ch.channel}</span>
                          <Badge variant={ch.isEnabled ? 'default' : 'secondary'} className="text-xs">
                            {ch.isEnabled ? 'Active' : 'Disabled'}
                          </Badge>
                          {ch.rateLimitPerHour && (
                            <span className="text-xs text-muted-foreground">{ch.rateLimitPerHour}/hr limit</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch checked={ch.isEnabled} onCheckedChange={() => toggleChannel.mutate(ch.channel)} />
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => { setEditChannel(editChannel === ch.channel ? null : ch.channel); setChannelConfig(ch.config ?? {}); }}>
                          Configure
                        </Button>
                      </div>
                    </div>

                    {editChannel === ch.channel && (
                      <div className="mt-4 border-t border-border pt-4 space-y-3">
                        <div className="text-xs text-muted-foreground mb-2">Channel Configuration (JSON fields)</div>
                        {ch.channel === 'telegram' && (
                          <div className="grid grid-cols-2 gap-3">
                            <div><Label className="text-xs">Bot Token</Label><Input value={channelConfig.botToken ?? ''} onChange={e => setChannelConfig((c: any) => ({ ...c, botToken: e.target.value }))} className="mt-1 h-8 text-sm font-mono" /></div>
                            <div><Label className="text-xs">Chat ID</Label><Input value={channelConfig.chatId ?? ''} onChange={e => setChannelConfig((c: any) => ({ ...c, chatId: e.target.value }))} className="mt-1 h-8 text-sm font-mono" /></div>
                          </div>
                        )}
                        {ch.channel === 'discord' && (
                          <div><Label className="text-xs">Webhook URL</Label><Input value={channelConfig.webhookUrl ?? ''} onChange={e => setChannelConfig((c: any) => ({ ...c, webhookUrl: e.target.value }))} className="mt-1 h-8 text-sm" /></div>
                        )}
                        {ch.channel === 'webhook' && (
                          <div className="grid grid-cols-2 gap-3">
                            <div><Label className="text-xs">URL</Label><Input value={channelConfig.url ?? ''} onChange={e => setChannelConfig((c: any) => ({ ...c, url: e.target.value }))} className="mt-1 h-8 text-sm" /></div>
                            <div><Label className="text-xs">Secret</Label><Input value={channelConfig.secret ?? ''} onChange={e => setChannelConfig((c: any) => ({ ...c, secret: e.target.value }))} className="mt-1 h-8 text-sm font-mono" /></div>
                          </div>
                        )}
                        {['email', 'sms', 'browser', 'push'].includes(ch.channel) && (
                          <div className="text-xs text-muted-foreground">Configure {ch.channel === 'email' ? 'SMTP settings in the SMTP tab' : ch.channel === 'sms' ? 'SMS provider in the SMS tab' : 'via your push service provider'}.</div>
                        )}
                        <Button size="sm" onClick={() => updateChannel.mutate({ ch: ch.channel, data: { config: channelConfig } })}>
                          <Save className="w-3.5 h-3.5 mr-1.5" />Save Config
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* SMTP Tab */}
        {activeTab === 'smtp' && (
          <div className="space-y-4">
            {/* Existing configs */}
            {smtpList.length > 0 && (
              <div className="space-y-2">
                {smtpList.map((s: any) => (
                  <Card key={s.id}>
                    <CardContent className="py-3 px-4 flex items-center gap-4">
                      <Mail className="w-4 h-4 text-blue-400 flex-shrink-0" />
                      <div className="flex-1 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{s.name}</span>
                          {s.isDefault && <Badge variant="default" className="text-xs">Default</Badge>}
                          {!s.isActive && <Badge variant="secondary" className="text-xs">Inactive</Badge>}
                        </div>
                        <div className="text-xs text-muted-foreground">{s.fromEmail} via {s.host}:{s.port}</div>
                        {s.lastTestedAt && <div className="text-xs text-muted-foreground">Last tested: {new Date(s.lastTestedAt).toLocaleString()}</div>}
                      </div>
                      <div className="flex gap-1">
                        <Input value={testEmail} onChange={e => setTestEmail(e.target.value)} placeholder="test@example.com" className="h-7 text-xs w-36" />
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => testSmtp.mutate(s.id)} disabled={!testEmail || testSmtp.isPending}>
                          <TestTube className="w-3 h-3 mr-1" />Test
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-muted-foreground hover:text-red-400" onClick={() => deleteSmtp.mutate(s.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* New SMTP Form */}
            <Card className="border-blue-500/30">
              <CardHeader><CardTitle className="text-base">Add SMTP Configuration</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div><Label className="text-xs">Name</Label><Input value={smtpForm.name} onChange={e => setSmtpForm(f => ({ ...f, name: e.target.value }))} className="mt-1 h-8 text-sm" placeholder="Primary SMTP" /></div>
                  <div><Label className="text-xs">Host</Label><Input value={smtpForm.host} onChange={e => setSmtpForm(f => ({ ...f, host: e.target.value }))} className="mt-1 h-8 text-sm" placeholder="smtp.hostinger.com" /></div>
                  <div><Label className="text-xs">Port</Label><Input type="number" value={smtpForm.port} onChange={e => setSmtpForm(f => ({ ...f, port: parseInt(e.target.value) }))} className="mt-1 h-8 text-sm" /></div>
                  <div><Label className="text-xs">Username</Label><Input value={smtpForm.username} onChange={e => setSmtpForm(f => ({ ...f, username: e.target.value }))} className="mt-1 h-8 text-sm" /></div>
                  <div><Label className="text-xs">Password</Label><Input type="password" value={smtpForm.password} onChange={e => setSmtpForm(f => ({ ...f, password: e.target.value }))} className="mt-1 h-8 text-sm" /></div>
                  <div><Label className="text-xs">From Name</Label><Input value={smtpForm.fromName} onChange={e => setSmtpForm(f => ({ ...f, fromName: e.target.value }))} className="mt-1 h-8 text-sm" /></div>
                  <div><Label className="text-xs">From Email</Label><Input value={smtpForm.fromEmail} onChange={e => setSmtpForm(f => ({ ...f, fromEmail: e.target.value }))} className="mt-1 h-8 text-sm" /></div>
                  <div><Label className="text-xs">Reply-To</Label><Input value={smtpForm.replyEmail} onChange={e => setSmtpForm(f => ({ ...f, replyEmail: e.target.value }))} className="mt-1 h-8 text-sm" /></div>
                  <div className="flex items-end gap-4 pb-1">
                    <div className="flex items-center gap-2"><Switch checked={smtpForm.secure} onCheckedChange={v => setSmtpForm(f => ({ ...f, secure: v }))} /><Label className="text-xs">TLS</Label></div>
                    <div className="flex items-center gap-2"><Switch checked={smtpForm.isDefault} onCheckedChange={v => setSmtpForm(f => ({ ...f, isDefault: v }))} /><Label className="text-xs">Default</Label></div>
                  </div>
                </div>
                <Button onClick={() => createSmtp.mutate()} disabled={createSmtp.isPending || !smtpForm.host || !smtpForm.password}>
                  <Save className="w-4 h-4 mr-2" />Save SMTP Config
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* SMS Tab */}
        {activeTab === 'sms' && (
          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">SMS Provider Configuration</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    { key: 'provider', label: 'Provider', placeholder: 'twilio | custom | vonage' },
                    { key: 'apiUrl', label: 'API URL', placeholder: 'https://api.provider.com/send' },
                    { key: 'apiKey', label: 'API Key', placeholder: '••••••' },
                    { key: 'senderId', label: 'Sender ID', placeholder: 'ZEBVIX' },
                    { key: 'otpLength', label: 'OTP Length', placeholder: '6' },
                    { key: 'maxRetries', label: 'Max Retries', placeholder: '3' },
                  ].map(f => (
                    <div key={f.key}>
                      <Label className="text-xs">{f.label}</Label>
                      <Input
                        value={smsForm[f.key] ?? smsData?.smsConfig?.[f.key] ?? ''}
                        onChange={e => setSmsForm((s: any) => ({ ...s, [f.key]: e.target.value }))}
                        className="mt-1 h-8 text-sm"
                        placeholder={f.placeholder}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-3 items-end">
                  <div>
                    <Label className="text-xs">Test Phone</Label>
                    <Input value={testPhone} onChange={e => setTestPhone(e.target.value)} placeholder="+1234567890" className="mt-1 h-8 text-sm w-40" />
                  </div>
                  <Button variant="outline" onClick={() => testSms.mutate()} disabled={testSms.isPending || !testPhone}>
                    <TestTube className="w-4 h-4 mr-2" />Test SMS
                  </Button>
                  <Button onClick={() => saveSms.mutate()} disabled={saveSms.isPending}>
                    <Save className="w-4 h-4 mr-2" />Save Config
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
