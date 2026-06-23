import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  MessageSquare, Search, ChevronDown, ChevronRight, Plus, Clock,
  CheckCircle2, AlertCircle, HelpCircle, BookOpen, Zap, Shield,
  CreditCard, BarChart2, Globe, FileText, ExternalLink, Send,
  Headphones, Star, ThumbsUp, ThumbsDown, Ticket, X
} from "lucide-react";

const faqItems = [
  {
    category: "Getting Started",
    icon: Zap,
    color: "text-yellow-500",
    questions: [
      {
        q: "How do I create an account on Zebvix?",
        a: "Creating an account is simple. Click 'Get Started' on the homepage, enter your email and password, and verify your email address. Once verified, you can start trading immediately with basic limits.",
      },
      {
        q: "What documents do I need for KYC verification?",
        a: "For Level 1 KYC, you need a government-issued ID (passport, driver's license, or national ID). For Level 2, you also need a selfie with the document and a proof of address document (utility bill or bank statement dated within 3 months).",
      },
      {
        q: "How long does verification take?",
        a: "Basic verification (Level 1) is usually completed within 30 minutes. Advanced verification (Level 2) can take 1–3 business days. We'll notify you by email once your verification is complete.",
      },
    ],
  },
  {
    category: "Deposits & Withdrawals",
    icon: CreditCard,
    color: "text-blue-500",
    questions: [
      {
        q: "What are the deposit fees?",
        a: "Crypto deposits are free on Zebvix. There are no deposit fees for any supported cryptocurrency. Withdrawals have a small network fee that varies by blockchain congestion.",
      },
      {
        q: "How long do deposits take to appear?",
        a: "Bitcoin deposits require 2 confirmations (approximately 20–30 minutes). Ethereum deposits require 12 confirmations (approximately 2–3 minutes). Other assets vary by blockchain.",
      },
      {
        q: "What is the minimum withdrawal amount?",
        a: "Minimum withdrawal amounts vary by asset. For BTC it's 0.0001 BTC, for ETH it's 0.01 ETH, and for USDT (ERC-20) it's 20 USDT. Check the wallet page for asset-specific minimums.",
      },
    ],
  },
  {
    category: "Trading",
    icon: BarChart2,
    color: "text-green-500",
    questions: [
      {
        q: "What order types does Zebvix support?",
        a: "Zebvix supports Market orders, Limit orders, and Stop-Limit orders. Market orders execute immediately at the best available price. Limit orders execute at your specified price or better. Stop-Limit orders trigger a limit order when the stop price is reached.",
      },
      {
        q: "What are the trading fees?",
        a: "Zebvix uses a maker/taker fee model. Makers (limit orders that add liquidity) pay 0.08% and takers (orders that remove liquidity) pay 0.10%. Fees decrease with higher trading volume or ZBX token holdings.",
      },
      {
        q: "Is there a maximum trade size?",
        a: "There is no hard maximum per trade, but large orders may be split for better execution. Unverified accounts have a 2 BTC equivalent daily trading limit. Verified accounts have higher limits based on KYC level.",
      },
    ],
  },
  {
    category: "Security",
    icon: Shield,
    color: "text-purple-500",
    questions: [
      {
        q: "How do I enable two-factor authentication?",
        a: "Go to Security Settings → Two-Factor Authentication. Scan the QR code with an authenticator app (Google Authenticator, Authy, etc.) and enter the 6-digit code to enable 2FA. We strongly recommend enabling 2FA on all accounts.",
      },
      {
        q: "What should I do if I suspect unauthorized access?",
        a: "Immediately go to Security → Active Sessions and terminate all sessions. Change your password and re-enable 2FA. Contact support immediately via this page. We can temporarily freeze your account and withdrawals while investigating.",
      },
      {
        q: "How does Zebvix protect my funds?",
        a: "95% of user funds are stored in cold (offline) wallets. Hot wallets are protected by hardware security modules (HSMs). We maintain a full insurance fund. All sensitive operations require multi-signature authorization.",
      },
    ],
  },
];

const mockTickets = [
  { id: "ZBX-10045", subject: "Withdrawal pending for 2 hours", status: "open", priority: "high", date: "2026-06-22", replies: 2 },
  { id: "ZBX-10023", subject: "KYC document resubmission request", status: "in_progress", priority: "medium", date: "2026-06-20", replies: 5 },
  { id: "ZBX-9987", subject: "Unable to place market order on ETHUSDT", status: "resolved", priority: "low", date: "2026-06-15", replies: 3 },
  { id: "ZBX-9902", subject: "2FA reset assistance", status: "resolved", priority: "medium", date: "2026-06-10", replies: 7 },
];

const quickLinks = [
  { label: "API Documentation", icon: FileText, href: "#" },
  { label: "Fee Schedule", icon: CreditCard, href: "#" },
  { label: "Trading Rules", icon: BookOpen, href: "#" },
  { label: "System Status", icon: Globe, href: "#" },
];

const statusColor = (s: string) =>
  s === "open" ? "bg-blue-500/15 text-blue-400 border-blue-500/30"
  : s === "in_progress" ? "bg-yellow-500/15 text-yellow-400 border-yellow-500/30"
  : "bg-green-500/15 text-green-400 border-green-500/30";

const priorityColor = (p: string) =>
  p === "high" ? "bg-red-500/15 text-red-400 border-red-500/30"
  : p === "medium" ? "bg-yellow-500/15 text-yellow-400 border-yellow-500/30"
  : "bg-muted/50 text-muted-foreground border-border";

export default function SupportPage() {
  const [search, setSearch] = useState("");
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"faq" | "tickets" | "new">("faq");
  const [ticketForm, setTicketForm] = useState({ subject: "", category: "trading", priority: "medium", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [chatMsg, setChatMsg] = useState("");
  const [chatMessages, setChatMessages] = useState([
    { role: "bot", text: "Hi! I'm Zebi, the Zebvix support bot. How can I help you today?" },
  ]);

  const filteredFaq = faqItems.map(cat => ({
    ...cat,
    questions: cat.questions.filter(
      q => q.q.toLowerCase().includes(search.toLowerCase()) || q.a.toLowerCase().includes(search.toLowerCase())
    ),
  })).filter(cat => cat.questions.length > 0);

  const handleSendChat = () => {
    if (!chatMsg.trim()) return;
    const userMsg = chatMsg.trim();
    setChatMessages(prev => [...prev, { role: "user", text: userMsg }]);
    setChatMsg("");
    setTimeout(() => {
      setChatMessages(prev => [...prev, { role: "bot", text: "Thank you for reaching out! Our support team will review your query shortly. For immediate assistance, please create a support ticket." }]);
    }, 800);
  };

  const handleSubmitTicket = () => {
    if (!ticketForm.subject || !ticketForm.message) return;
    setSubmitted(true);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Headphones className="h-6 w-6 text-primary" /> Support Center
            </h1>
            <p className="text-muted-foreground text-sm mt-1">Get help, submit tickets, or browse our knowledge base</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="bg-green-500/15 text-green-400 border-green-500/30 border text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-green-400 mr-1.5 inline-block animate-pulse" />
              Support Online
            </Badge>
            <Badge className="bg-muted/50 text-muted-foreground border border-border text-xs">Avg response: ~4 min</Badge>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Open Tickets", value: "2", icon: Ticket, color: "text-blue-400" },
            { label: "Avg Response", value: "4 min", icon: Clock, color: "text-yellow-400" },
            { label: "Resolved", value: "2", icon: CheckCircle2, color: "text-green-400" },
            { label: "Satisfaction", value: "98.5%", icon: Star, color: "text-primary" },
          ].map(stat => (
            <div key={stat.label} className="bg-card/50 border border-border/50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
                <span className="text-xs text-muted-foreground">{stat.label}</span>
              </div>
              <div className="text-xl font-bold">{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-muted/40 rounded-xl p-1 border border-border/30 w-fit">
          {(["faq", "tickets", "new"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${
                activeTab === tab ? "bg-background border border-border/50 shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab === "faq" ? "FAQ" : tab === "tickets" ? "My Tickets" : "New Ticket"}
            </button>
          ))}
        </div>

        {/* FAQ Tab */}
        {activeTab === "faq" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search FAQs..."
                  className="pl-9 bg-card/50 border-border/50"
                />
              </div>

              {filteredFaq.map(cat => (
                <div key={cat.category} className="bg-card/50 border border-border/50 rounded-xl overflow-hidden">
                  <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border/30 bg-muted/20">
                    <cat.icon className={`h-4 w-4 ${cat.color}`} />
                    <span className="font-semibold text-sm">{cat.category}</span>
                    <Badge className="ml-auto text-[10px] bg-muted/50 text-muted-foreground border-border">{cat.questions.length}</Badge>
                  </div>
                  <div className="divide-y divide-border/30">
                    {cat.questions.map(item => {
                      const key = `${cat.category}-${item.q}`;
                      const isOpen = openFaq === key;
                      return (
                        <div key={key}>
                          <button
                            className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-muted/30 transition-colors"
                            onClick={() => setOpenFaq(isOpen ? null : key)}
                          >
                            <span className="text-sm font-medium pr-4">{item.q}</span>
                            {isOpen ? <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
                          </button>
                          {isOpen && (
                            <div className="px-4 pb-4">
                              <p className="text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border/20">
                                <span className="text-xs text-muted-foreground">Was this helpful?</span>
                                <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-green-400 transition-colors">
                                  <ThumbsUp className="h-3.5 w-3.5" /> Yes
                                </button>
                                <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-red-400 transition-colors">
                                  <ThumbsDown className="h-3.5 w-3.5" /> No
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Right: Live chat + quick links */}
            <div className="space-y-4">
              {/* Live Chat */}
              <div className="bg-card/50 border border-border/50 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-border/30 bg-muted/20 flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-sm">Live Chat</span>
                  <Badge className="ml-auto text-[10px] bg-green-500/15 text-green-400 border-green-500/30 border">Online</Badge>
                </div>
                <div className="h-52 p-3 overflow-y-auto space-y-2">
                  {chatMessages.map((m, i) => (
                    <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[85%] px-3 py-2 rounded-xl text-xs leading-relaxed ${
                        m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                      }`}>
                        {m.text}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-3 border-t border-border/30 flex gap-2">
                  <Input
                    value={chatMsg}
                    onChange={e => setChatMsg(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleSendChat()}
                    placeholder="Type a message..."
                    className="h-8 text-xs bg-muted/40 border-border/40"
                  />
                  <Button size="sm" className="h-8 w-8 p-0 shrink-0" onClick={handleSendChat}>
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Quick links */}
              <div className="bg-card/50 border border-border/50 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-border/30 bg-muted/20">
                  <span className="font-semibold text-sm">Quick Links</span>
                </div>
                <div className="p-2 space-y-1">
                  {quickLinks.map(link => (
                    <a
                      key={link.label}
                      href={link.href}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                      <link.icon className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">{link.label}</span>
                      <ExternalLink className="h-3 w-3 text-muted-foreground/50 ml-auto" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* My Tickets Tab */}
        {activeTab === "tickets" && (
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <p className="text-sm text-muted-foreground">{mockTickets.length} tickets found</p>
              <Button size="sm" onClick={() => setActiveTab("new")} className="h-8 gap-1.5">
                <Plus className="h-3.5 w-3.5" /> New Ticket
              </Button>
            </div>
            <div className="space-y-2">
              {mockTickets.map(ticket => (
                <div
                  key={ticket.id}
                  className="bg-card/50 border border-border/50 rounded-xl p-4 hover:border-primary/30 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <span className="font-mono text-xs text-muted-foreground">{ticket.id}</span>
                        <Badge className={`text-[10px] border ${statusColor(ticket.status)}`}>
                          {ticket.status.replace("_", " ")}
                        </Badge>
                        <Badge className={`text-[10px] border ${priorityColor(ticket.priority)}`}>
                          {ticket.priority} priority
                        </Badge>
                      </div>
                      <p className="font-medium text-sm">{ticket.subject}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {ticket.date}</span>
                        <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3" /> {ticket.replies} replies</span>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* New Ticket Tab */}
        {activeTab === "new" && (
          <div className="max-w-2xl">
            {submitted ? (
              <div className="bg-card/50 border border-border/50 rounded-xl p-10 flex flex-col items-center text-center gap-4">
                <div className="h-16 w-16 rounded-full bg-green-500/15 border border-green-500/30 flex items-center justify-center">
                  <CheckCircle2 className="h-8 w-8 text-green-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Ticket Submitted!</h3>
                  <p className="text-sm text-muted-foreground mt-1">Your ticket <span className="font-mono text-foreground">ZBX-10046</span> has been created. We'll respond within 4 minutes.</p>
                </div>
                <Button size="sm" onClick={() => { setSubmitted(false); setActiveTab("tickets"); }}>
                  View My Tickets
                </Button>
              </div>
            ) : (
              <div className="bg-card/50 border border-border/50 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-border/30 bg-muted/20 flex items-center gap-2">
                  <Plus className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-sm">Create New Ticket</span>
                </div>
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Category</label>
                      <select
                        value={ticketForm.category}
                        onChange={e => setTicketForm(f => ({ ...f, category: e.target.value }))}
                        className="w-full h-9 rounded-lg border border-border/50 bg-muted/40 px-3 text-sm text-foreground"
                      >
                        <option value="trading">Trading</option>
                        <option value="deposits">Deposits & Withdrawals</option>
                        <option value="kyc">KYC & Verification</option>
                        <option value="security">Security</option>
                        <option value="technical">Technical Issue</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Priority</label>
                      <select
                        value={ticketForm.priority}
                        onChange={e => setTicketForm(f => ({ ...f, priority: e.target.value }))}
                        className="w-full h-9 rounded-lg border border-border/50 bg-muted/40 px-3 text-sm text-foreground"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Subject</label>
                    <Input
                      value={ticketForm.subject}
                      onChange={e => setTicketForm(f => ({ ...f, subject: e.target.value }))}
                      placeholder="Brief description of your issue"
                      className="bg-muted/40 border-border/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Message</label>
                    <textarea
                      value={ticketForm.message}
                      onChange={e => setTicketForm(f => ({ ...f, message: e.target.value }))}
                      placeholder="Please describe your issue in detail..."
                      rows={6}
                      className="w-full rounded-lg border border-border/50 bg-muted/40 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div className="flex items-center gap-3 pt-2">
                    <Button onClick={handleSubmitTicket} disabled={!ticketForm.subject || !ticketForm.message} className="gap-2">
                      <Send className="h-4 w-4" /> Submit Ticket
                    </Button>
                    <Button variant="ghost" onClick={() => setActiveTab("faq")}>Cancel</Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
