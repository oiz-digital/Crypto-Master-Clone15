import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { Headphones, Search, Clock, CheckCircle2, AlertCircle, MessageSquare, Paperclip, Send, User } from "lucide-react";

const TICKETS = [
  { id: "TKT-0891", user: "john.doe@email.com", subject: "Withdrawal stuck for 3 days", priority: "high", status: "open", dept: "Finance", created: "2024-06-20 14:32", lastUpdate: "1h ago", unread: 2 },
  { id: "TKT-0892", user: "maria.garcia@email.com", subject: "KYC documents keep getting rejected", priority: "medium", status: "in_progress", dept: "KYC", created: "2024-06-20 11:15", lastUpdate: "3h ago", unread: 1 },
  { id: "TKT-0893", user: "wei.chen@email.com", subject: "2FA not working after phone change", priority: "high", status: "open", dept: "Security", created: "2024-06-20 09:44", lastUpdate: "5h ago", unread: 0 },
  { id: "TKT-0894", user: "anna.kowalski@email.com", subject: "Trade fee charged incorrectly", priority: "medium", status: "resolved", dept: "Finance", created: "2024-06-19 18:02", lastUpdate: "1d ago", unread: 0 },
  { id: "TKT-0895", user: "ahmed.hassan@email.com", subject: "Account suspension without reason", priority: "urgent", status: "open", dept: "Compliance", created: "2024-06-19 22:11", lastUpdate: "8h ago", unread: 3 },
  { id: "TKT-0896", user: "sofia.rossi@email.com", subject: "API key not working after reset", priority: "low", status: "in_progress", dept: "Technical", created: "2024-06-18 11:30", lastUpdate: "2d ago", unread: 0 },
];

const MESSAGES = [
  { from: "user", name: "John Doe", text: "Hi, my withdrawal of 0.5 BTC has been stuck for 3 days. Transaction ID: abc123. Please help!", time: "2024-06-20 14:32" },
  { from: "admin", name: "Support Agent", text: "Hello John, we've received your ticket. Our finance team is investigating the issue. Could you please confirm the wallet address you sent to?", time: "2024-06-20 15:10" },
  { from: "user", name: "John Doe", text: "The address is bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh", time: "2024-06-20 15:45" },
  { from: "admin", name: "Support Agent", text: "Thank you. We can see the transaction is pending due to a network congestion issue. It should be processed within the next 2-4 hours.", time: "2024-06-20 16:22" },
];

const priorityConfig: Record<string, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-amber-500/10 text-amber-400",
  high: "bg-orange-500/10 text-orange-400",
  urgent: "bg-red-500/10 text-red-400 animate-pulse",
};

const statusConfig: Record<string, string> = {
  open: "bg-blue-500/10 text-blue-400",
  in_progress: "bg-amber-500/10 text-amber-400",
  resolved: "bg-emerald-500/10 text-emerald-400",
  closed: "bg-muted text-muted-foreground",
};

export default function AdminSupport() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedTicket, setSelectedTicket] = useState<any>(TICKETS[0]);
  const [reply, setReply] = useState("");

  const stats = {
    open: TICKETS.filter(t => t.status === "open").length,
    inProgress: TICKETS.filter(t => t.status === "in_progress").length,
    urgent: TICKETS.filter(t => t.priority === "urgent").length,
    resolved: TICKETS.filter(t => t.status === "resolved").length,
  };

  const filtered = TICKETS.filter(t => {
    const matchSearch = t.user.includes(search) || t.subject.toLowerCase().includes(search.toLowerCase()) || t.id.includes(search);
    const matchFilter = filter === "all" || t.status === filter || t.priority === filter;
    return matchSearch && matchFilter;
  });

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-xl font-black tracking-tight">Support Center</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Customer support ticket management</p>
        </div>

        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
          {[
            { label: "Open Tickets", value: stats.open, color: "text-blue-400 bg-blue-500/10" },
            { label: "In Progress", value: stats.inProgress, color: "text-amber-400 bg-amber-500/10" },
            { label: "Urgent", value: stats.urgent, color: "text-red-400 bg-red-500/10" },
            { label: "Resolved Today", value: stats.resolved, color: "text-emerald-400 bg-emerald-500/10" },
          ].map(s => (
            <Card key={s.label} className="glass-card">
              <CardContent className="p-4">
                <div className={`text-xl font-black ${s.color.split(" ")[0]}`}>{s.value}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{s.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-5 h-[600px]">
          {/* Ticket List */}
          <div className="lg:col-span-2 flex flex-col gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search tickets..."
                className="w-full bg-muted/50 pl-9 pr-4 py-2 text-sm rounded-lg border border-border/50 focus:outline-none focus:border-primary/50"
              />
            </div>
            <div className="flex gap-1 flex-wrap">
              {["all", "open", "in_progress", "urgent", "resolved"].map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-2 py-1 text-[10px] font-semibold rounded transition-colors border ${
                    filter === f ? "border-primary/40 bg-primary/10 text-primary" : "border-border/50 bg-muted/30 text-muted-foreground"
                  }`}
                >
                  {f === "in_progress" ? "In Progress" : f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {filtered.map(ticket => (
                <button
                  key={ticket.id}
                  onClick={() => setSelectedTicket(ticket)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                    selectedTicket?.id === ticket.id
                      ? "border-primary/40 bg-primary/5"
                      : "border-border/50 bg-card/30 hover:border-border hover:bg-muted/20"
                  }`}
                >
                  <div className="flex items-start justify-between mb-1.5">
                    <span className="text-xs font-bold font-mono text-muted-foreground">{ticket.id}</span>
                    <div className="flex items-center gap-1">
                      {ticket.unread > 0 && (
                        <span className="text-[9px] font-bold bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full">{ticket.unread}</span>
                      )}
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${priorityConfig[ticket.priority]}`}>
                        {ticket.priority.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs font-semibold line-clamp-1 mb-1">{ticket.subject}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground truncate max-w-[120px]">{ticket.user}</span>
                    <span className="text-[10px] text-muted-foreground">{ticket.lastUpdate}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${statusConfig[ticket.status]}`}>
                      {ticket.status.replace("_", " ")}
                    </span>
                    <span className="text-[9px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{ticket.dept}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Ticket Detail */}
          <div className="lg:col-span-3 flex flex-col">
            {selectedTicket ? (
              <Card className="glass-card flex flex-col h-full">
                <CardHeader className="py-3 px-5 border-b border-border/50 shrink-0">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold font-mono text-muted-foreground">{selectedTicket.id}</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${priorityConfig[selectedTicket.priority]}`}>
                          {selectedTicket.priority.toUpperCase()}
                        </span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${statusConfig[selectedTicket.status]}`}>
                          {selectedTicket.status.replace("_", " ").toUpperCase()}
                        </span>
                      </div>
                      <CardTitle className="text-sm font-bold">{selectedTicket.subject}</CardTitle>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{selectedTicket.user} • {selectedTicket.dept} • {selectedTicket.created}</p>
                    </div>
                    <div className="flex gap-1">
                      {["Assign", "Close", "Escalate"].map(action => (
                        <button key={action} className="px-2 py-1 text-[10px] font-semibold bg-muted hover:bg-muted/80 rounded border border-border/50 text-muted-foreground hover:text-foreground transition-colors">
                          {action}
                        </button>
                      ))}
                    </div>
                  </div>
                </CardHeader>

                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {MESSAGES.map((msg, i) => (
                    <div key={i} className={`flex gap-3 ${msg.from === "admin" ? "flex-row-reverse" : ""}`}>
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        msg.from === "admin" ? "bg-primary/20 text-primary border border-primary/30" : "bg-muted text-muted-foreground border border-border/50"
                      }`}>
                        {msg.from === "admin" ? "A" : msg.name[0]}
                      </div>
                      <div className={`max-w-[80%] ${msg.from === "admin" ? "items-end" : "items-start"} flex flex-col`}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-semibold text-muted-foreground">{msg.name}</span>
                          <span className="text-[9px] text-muted-foreground/60">{msg.time.split(" ")[1]}</span>
                        </div>
                        <div className={`px-4 py-2.5 rounded-2xl text-xs ${
                          msg.from === "admin"
                            ? "bg-primary/10 border border-primary/20 text-foreground rounded-tr-none"
                            : "bg-muted/60 border border-border/50 text-foreground rounded-tl-none"
                        }`}>
                          {msg.text}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-4 border-t border-border/50 shrink-0">
                  <div className="flex gap-2 mb-2">
                    {["Reply", "Note", "Template"].map(tab => (
                      <button key={tab} className="px-2 py-1 text-[10px] font-semibold text-muted-foreground hover:text-foreground bg-muted hover:bg-muted/80 rounded transition-colors">
                        {tab}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <textarea
                      value={reply}
                      onChange={e => setReply(e.target.value)}
                      placeholder="Type your reply..."
                      rows={2}
                      className="flex-1 bg-muted/50 text-sm px-3 py-2 rounded-lg border border-border/50 focus:outline-none focus:border-primary/50 resize-none"
                    />
                    <div className="flex flex-col gap-1">
                      <button className="p-2 hover:bg-muted rounded-lg transition-colors text-muted-foreground hover:text-foreground">
                        <Paperclip className="h-4 w-4" />
                      </button>
                      <button className="p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            ) : (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <Headphones className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Select a ticket to view conversation</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
