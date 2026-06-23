import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { HardDrive, Download, RefreshCw, CheckCircle2, AlertCircle, Clock, Database, FileText } from "lucide-react";

const BACKUP_LOGS = [
  { id: "BKP-2024-0620-03", type: "Full", size: "12.4 GB", status: "success", started: "2024-06-20 03:00:00", duration: "18m 32s", location: "S3 us-east-1" },
  { id: "BKP-2024-0619-03", type: "Full", size: "12.1 GB", status: "success", started: "2024-06-19 03:00:00", duration: "17m 48s", location: "S3 us-east-1" },
  { id: "BKP-2024-0618-03", type: "Full", size: "11.9 GB", status: "success", started: "2024-06-18 03:00:00", duration: "17m 12s", location: "S3 us-east-1" },
  { id: "BKP-2024-0617-03", type: "Full", size: "11.7 GB", status: "failed", started: "2024-06-17 03:00:00", duration: "—", location: "—" },
  { id: "BKP-2024-0620-12", type: "Incremental", size: "840 MB", status: "success", started: "2024-06-20 12:00:00", duration: "2m 14s", location: "S3 us-east-1" },
  { id: "BKP-2024-0620-18", type: "Incremental", size: "621 MB", status: "success", started: "2024-06-20 18:00:00", duration: "1m 48s", location: "S3 us-east-1" },
];

const BACKUP_CONFIG = {
  fullBackupSchedule: "Daily at 03:00 UTC",
  incrementalSchedule: "Every 6 hours",
  retention: "30 days",
  encryption: "AES-256",
  destination: "AWS S3 (us-east-1)",
  notifyOnFailure: true,
};

export default function AdminBackups() {
  const [running, setRunning] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<any>(null);

  const handleManualBackup = () => {
    setRunning(true);
    setTimeout(() => setRunning(false), 3000);
  };

  const successCount = BACKUP_LOGS.filter(b => b.status === "success").length;
  const failCount = BACKUP_LOGS.filter(b => b.status === "failed").length;

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Backups</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Database backup management and restore</p>
          </div>
          <button
            onClick={handleManualBackup}
            disabled={running}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-60"
          >
            {running ? <RefreshCw className="h-4 w-4 animate-spin" /> : <HardDrive className="h-4 w-4" />}
            {running ? "Running..." : "Manual Backup"}
          </button>
        </div>

        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
          {[
            { label: "Total Backups", value: BACKUP_LOGS.length, icon: HardDrive, color: "text-primary bg-primary/10" },
            { label: "Successful", value: successCount, icon: CheckCircle2, color: "text-emerald-400 bg-emerald-500/10" },
            { label: "Failed", value: failCount, icon: AlertCircle, color: "text-red-400 bg-red-500/10" },
            { label: "Last Backup", value: "3h ago", icon: Clock, color: "text-blue-400 bg-blue-500/10" },
          ].map(s => (
            <Card key={s.label} className="glass-card">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${s.color}`}>
                  <s.icon className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="text-xl font-black">{s.value}</div>
                  <div className="text-[10px] text-muted-foreground">{s.label}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Backup History</CardTitle>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                    <tr>
                      <th className="px-5 py-3 text-left font-semibold">Backup ID</th>
                      <th className="px-5 py-3 text-left font-semibold">Type</th>
                      <th className="px-5 py-3 text-right font-semibold">Size</th>
                      <th className="px-5 py-3 text-left font-semibold">Started</th>
                      <th className="px-5 py-3 text-right font-semibold">Duration</th>
                      <th className="px-5 py-3 text-center font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {BACKUP_LOGS.map(backup => (
                      <tr
                        key={backup.id}
                        onClick={() => setSelectedBackup(backup)}
                        className={`hover:bg-muted/20 transition-colors cursor-pointer ${selectedBackup?.id === backup.id ? "bg-primary/5" : ""}`}
                      >
                        <td className="px-5 py-3 font-mono text-xs">{backup.id}</td>
                        <td className="px-5 py-3">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${backup.type === "Full" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                            {backup.type}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-xs">{backup.size}</td>
                        <td className="px-5 py-3 text-xs text-muted-foreground">{backup.started}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs">{backup.duration}</td>
                        <td className="px-5 py-3 text-center">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${backup.status === "success" ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>
                            {backup.status === "success" ? "✓ OK" : "✗ FAILED"}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {backup.status === "success" && (
                            <div className="flex items-center justify-end gap-2">
                              <button className="text-xs text-primary hover:text-primary/80 font-semibold flex items-center gap-1">
                                <Download className="h-3 w-3" /> Download
                              </button>
                              <button className="text-xs text-amber-400 hover:text-amber-300 font-semibold">
                                Restore
                              </button>
                            </div>
                          )}
                          {backup.status === "failed" && (
                            <button className="text-xs text-primary hover:text-primary/80 font-semibold flex items-center gap-1">
                              <RefreshCw className="h-3 w-3" /> Retry
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Backup Configuration</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-3">
                {[
                  { label: "Full Backup", value: BACKUP_CONFIG.fullBackupSchedule },
                  { label: "Incremental", value: BACKUP_CONFIG.incrementalSchedule },
                  { label: "Retention", value: BACKUP_CONFIG.retention },
                  { label: "Encryption", value: BACKUP_CONFIG.encryption },
                  { label: "Destination", value: BACKUP_CONFIG.destination },
                ].map(c => (
                  <div key={c.label} className="flex items-start justify-between gap-2">
                    <span className="text-xs text-muted-foreground shrink-0">{c.label}</span>
                    <span className="text-xs font-semibold text-right">{c.value}</span>
                  </div>
                ))}
                <button className="w-full mt-2 py-2 text-xs font-semibold bg-muted hover:bg-muted/80 rounded-lg border border-border/50 transition-colors">
                  Edit Configuration
                </button>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold flex items-center gap-2 text-amber-400">
                  <AlertCircle className="h-4 w-4" />
                  Restore
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground mb-4">
                  Restoring from a backup will overwrite all current data. This action requires 2FA confirmation and cannot be undone.
                </p>
                {selectedBackup ? (
                  <div className="space-y-3">
                    <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
                      <div className="text-xs font-mono font-bold">{selectedBackup.id}</div>
                      <div className="text-[10px] text-muted-foreground mt-1">{selectedBackup.started} • {selectedBackup.size}</div>
                    </div>
                    <button className="w-full py-2.5 text-sm font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-lg hover:bg-amber-500/20 transition-colors">
                      ⚠️ Restore from this Backup
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Select a backup from the table to restore from it.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
