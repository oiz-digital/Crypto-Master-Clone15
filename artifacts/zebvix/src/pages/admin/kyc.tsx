import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { UserCheck, Clock, CheckCircle2, XCircle, Eye, RotateCcw, AlertTriangle, Search, Filter, Download } from "lucide-react";

const KYC_QUEUE = [
  { id: "KYC001", user: "john.doe@email.com", name: "John Doe", country: "US", level: "L1", submitted: "2024-06-20 14:32", docs: ["ID Front", "ID Back", "Selfie"], status: "pending", risk: "low" },
  { id: "KYC002", user: "maria.garcia@email.com", name: "Maria Garcia", country: "ES", level: "L2", submitted: "2024-06-20 12:15", docs: ["Passport", "Selfie", "Proof of Address"], status: "pending", risk: "medium" },
  { id: "KYC003", user: "wei.chen@email.com", name: "Wei Chen", country: "CN", level: "L1", submitted: "2024-06-19 09:44", docs: ["ID Front", "ID Back"], status: "manual_review", risk: "high" },
  { id: "KYC004", user: "anna.kowalski@email.com", name: "Anna Kowalski", country: "PL", level: "L1", submitted: "2024-06-19 18:02", docs: ["ID Front", "ID Back", "Selfie"], status: "pending", risk: "low" },
  { id: "KYC005", user: "ahmed.hassan@email.com", name: "Ahmed Hassan", country: "AE", level: "L2", submitted: "2024-06-18 22:11", docs: ["Passport", "Bank Statement", "Selfie"], status: "pending", risk: "medium" },
  { id: "KYC006", user: "sofia.rossi@email.com", name: "Sofia Rossi", country: "IT", level: "L1", submitted: "2024-06-18 11:30", docs: ["ID Front", "ID Back"], status: "approved", risk: "low" },
  { id: "KYC007", user: "raj.patel@email.com", name: "Raj Patel", country: "IN", level: "L2", submitted: "2024-06-17 15:45", docs: ["Passport", "Aadhaar", "Selfie"], status: "rejected", risk: "low" },
];

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "Pending", color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  manual_review: { label: "Manual Review", color: "bg-orange-500/10 text-orange-400 border-orange-500/20" },
  approved: { label: "Approved", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  rejected: { label: "Rejected", color: "bg-red-500/10 text-red-400 border-red-500/20" },
};

const riskConfig: Record<string, string> = {
  low: "bg-emerald-500/10 text-emerald-400",
  medium: "bg-amber-500/10 text-amber-400",
  high: "bg-red-500/10 text-red-400",
};

export default function AdminKYC() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedKyc, setSelectedKyc] = useState<any>(null);
  const [note, setNote] = useState("");

  const filtered = KYC_QUEUE.filter(k => {
    const matchSearch = k.user.includes(search) || k.name.toLowerCase().includes(search.toLowerCase()) || k.id.includes(search);
    const matchFilter = filter === "all" || k.status === filter;
    return matchSearch && matchFilter;
  });

  const stats = {
    pending: KYC_QUEUE.filter(k => k.status === "pending").length,
    manual: KYC_QUEUE.filter(k => k.status === "manual_review").length,
    approved: KYC_QUEUE.filter(k => k.status === "approved").length,
    rejected: KYC_QUEUE.filter(k => k.status === "rejected").length,
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">KYC Management</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Identity verification queue</p>
          </div>
          <button className="flex items-center gap-2 px-3 py-2 text-xs font-medium bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border/50">
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>

        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
          {[
            { label: "Pending Review", value: stats.pending, icon: Clock, color: "text-amber-400 bg-amber-500/10" },
            { label: "Manual Review", value: stats.manual, icon: AlertTriangle, color: "text-orange-400 bg-orange-500/10" },
            { label: "Approved Today", value: stats.approved, icon: CheckCircle2, color: "text-emerald-400 bg-emerald-500/10" },
            { label: "Rejected Today", value: stats.rejected, icon: XCircle, color: "text-red-400 bg-red-500/10" },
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

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by ID, email, or name..."
              className="w-full bg-muted/50 pl-9 pr-4 py-2 text-sm rounded-lg border border-border/50 focus:outline-none focus:border-primary/50"
            />
          </div>
          <div className="flex gap-2">
            {["all", "pending", "manual_review", "approved", "rejected"].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors border ${
                  filter === f ? "border-primary/40 bg-primary/10 text-primary" : "border-border/50 bg-muted/30 text-muted-foreground hover:text-foreground"
                }`}
              >
                {f === "all" ? "All" : f === "manual_review" ? "Manual" : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card className="glass-card">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                    <tr>
                      <th className="px-5 py-3 text-left font-semibold">Applicant</th>
                      <th className="px-5 py-3 text-left font-semibold">Level</th>
                      <th className="px-5 py-3 text-left font-semibold">Country</th>
                      <th className="px-5 py-3 text-left font-semibold">Risk</th>
                      <th className="px-5 py-3 text-left font-semibold">Submitted</th>
                      <th className="px-5 py-3 text-left font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {filtered.map(kyc => (
                      <tr
                        key={kyc.id}
                        onClick={() => setSelectedKyc(kyc)}
                        className={`hover:bg-muted/20 transition-colors cursor-pointer ${selectedKyc?.id === kyc.id ? "bg-primary/5" : ""}`}
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                              {kyc.name[0]}
                            </div>
                            <div>
                              <div className="text-xs font-semibold">{kyc.name}</div>
                              <div className="text-[10px] text-muted-foreground">{kyc.user}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <span className="text-xs font-bold bg-primary/10 text-primary px-2 py-0.5 rounded">{kyc.level}</span>
                        </td>
                        <td className="px-5 py-3 text-xs font-mono text-muted-foreground">{kyc.country}</td>
                        <td className="px-5 py-3">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${riskConfig[kyc.risk]}`}>
                            {kyc.risk.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs text-muted-foreground">{kyc.submitted}</td>
                        <td className="px-5 py-3">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${statusConfig[kyc.status].color}`}>
                            {statusConfig[kyc.status].label}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            onClick={(e) => { e.stopPropagation(); setSelectedKyc(kyc); }}
                            className="text-xs text-primary hover:text-primary/80 font-semibold transition-colors"
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* Review Panel */}
          <div>
            {selectedKyc ? (
              <Card className="glass-card">
                <CardHeader className="py-4 px-5 border-b border-border/50">
                  <CardTitle className="text-sm font-bold">Review — {selectedKyc.id}</CardTitle>
                </CardHeader>
                <CardContent className="p-5 space-y-4">
                  <div className="space-y-2">
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Applicant</div>
                    <div className="text-sm font-semibold">{selectedKyc.name}</div>
                    <div className="text-xs text-muted-foreground">{selectedKyc.user}</div>
                    <div className="flex gap-2">
                      <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded">{selectedKyc.country}</span>
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">{selectedKyc.level}</span>
                      <span className={`text-xs px-2 py-0.5 rounded ${riskConfig[selectedKyc.risk]}`}>{selectedKyc.risk} risk</span>
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Documents</div>
                    <div className="space-y-1.5">
                      {selectedKyc.docs.map((doc: string) => (
                        <div key={doc} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border border-border/50">
                          <span className="text-xs font-medium">{doc}</span>
                          <button className="text-xs text-primary hover:text-primary/80 flex items-center gap-1">
                            <Eye className="h-3 w-3" /> View
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">OCR & Face Match</div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2.5 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-center">
                        <div className="text-xs font-bold text-emerald-400">OCR</div>
                        <div className="text-[10px] text-muted-foreground">98.2% match</div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-blue-500/5 border border-blue-500/20 text-center">
                        <div className="text-xs font-bold text-blue-400">Face</div>
                        <div className="text-[10px] text-muted-foreground">94.7% match</div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Review Note</div>
                    <textarea
                      value={note}
                      onChange={e => setNote(e.target.value)}
                      placeholder="Add internal note..."
                      rows={3}
                      className="w-full bg-muted/50 text-xs p-2.5 rounded-lg border border-border/50 focus:outline-none focus:border-primary/50 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button className="flex items-center justify-center gap-1.5 py-2.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-xs font-bold hover:bg-emerald-500/20 transition-colors">
                      <CheckCircle2 className="h-4 w-4" /> Approve
                    </button>
                    <button className="flex items-center justify-center gap-1.5 py-2.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg text-xs font-bold hover:bg-red-500/20 transition-colors">
                      <XCircle className="h-4 w-4" /> Reject
                    </button>
                  </div>
                  <button className="w-full flex items-center justify-center gap-1.5 py-2 bg-orange-500/10 text-orange-400 border border-orange-500/20 rounded-lg text-xs font-semibold hover:bg-orange-500/20 transition-colors">
                    <RotateCcw className="h-3.5 w-3.5" /> Request Resubmission
                  </button>
                  <button className="w-full flex items-center justify-center gap-1.5 py-2 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-lg text-xs font-semibold hover:bg-amber-500/20 transition-colors">
                    <AlertTriangle className="h-3.5 w-3.5" /> Escalate to Risk Review
                  </button>
                </CardContent>
              </Card>
            ) : (
              <div className="h-full flex items-center justify-center p-8 text-center">
                <div>
                  <UserCheck className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Select a KYC application to review</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
