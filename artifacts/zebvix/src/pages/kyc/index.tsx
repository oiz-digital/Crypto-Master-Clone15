import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Shield, CheckCircle2, Clock, AlertCircle, Upload, User,
  FileText, Camera, Globe, ChevronRight, Info, RefreshCw,
  CreditCard, Home, Phone, Building2, Star, Lock, Zap
} from "lucide-react";

type KycLevel = 0 | 1 | 2 | 3;

const levels = [
  {
    level: 0 as KycLevel,
    title: "Unverified",
    desc: "Register and verify your email",
    icon: User,
    color: "text-muted-foreground",
    bg: "bg-muted/20",
    border: "border-border",
    limits: { daily: "$0", monthly: "$0", withdrawal: "$0" },
    features: ["Browse markets", "View order book", "Paper trading"],
  },
  {
    level: 1 as KycLevel,
    title: "Level 1 — Basic",
    desc: "Government-issued ID + selfie",
    icon: CreditCard,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
    limits: { daily: "$10,000", monthly: "$50,000", withdrawal: "$5,000" },
    features: ["Spot trading", "Deposits & withdrawals", "API access", "Mobile app"],
  },
  {
    level: 2 as KycLevel,
    title: "Level 2 — Advanced",
    desc: "Proof of address required",
    icon: Home,
    color: "text-purple-400",
    bg: "bg-purple-500/10",
    border: "border-purple-500/30",
    limits: { daily: "$100,000", monthly: "$500,000", withdrawal: "$50,000" },
    features: ["Higher limits", "OTC trading", "Priority support", "Lower fees"],
  },
  {
    level: 3 as KycLevel,
    title: "Level 3 — Institutional",
    desc: "Business documents + video call",
    icon: Building2,
    color: "text-yellow-400",
    bg: "bg-yellow-500/10",
    border: "border-yellow-500/30",
    limits: { daily: "Unlimited", monthly: "Unlimited", withdrawal: "Unlimited" },
    features: ["Unlimited trading", "Dedicated manager", "Custom fee structure", "White-glove service"],
  },
];

const history = [
  { id: "KYC-1048", level: "Level 1", status: "approved", date: "2026-05-10", doc: "Passport" },
  { id: "KYC-0923", level: "Level 1", status: "rejected", date: "2026-05-08", doc: "Driver's License", reason: "Photo unclear, please resubmit" },
];

const docTypes = ["Passport", "Driver's License", "National ID Card"];

export default function KycPage() {
  const [currentLevel] = useState<KycLevel>(1);
  const [activeStep, setActiveStep] = useState<"overview" | "upload" | "history">("overview");
  const [uploadTarget, setUploadTarget] = useState<KycLevel | null>(null);
  const [docType, setDocType] = useState("Passport");
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const statusBadge = (status: string) =>
    status === "approved"
      ? "bg-green-500/15 text-green-400 border-green-500/30"
      : status === "rejected"
      ? "bg-red-500/15 text-red-400 border-red-500/30"
      : "bg-yellow-500/15 text-yellow-400 border-yellow-500/30";

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" /> Identity Verification
            </h1>
            <p className="text-muted-foreground text-sm mt-1">Complete KYC to unlock higher trading limits and features</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="bg-blue-500/15 text-blue-400 border-blue-500/30 border">
              <CheckCircle2 className="h-3 w-3 mr-1" /> Level 1 Verified
            </Badge>
            <Badge className="bg-muted/50 text-muted-foreground border border-border text-xs">
              Next: Level 2
            </Badge>
          </div>
        </div>

        {/* Level Progress bar */}
        <div className="bg-card/50 border border-border/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Verification Progress</span>
            <span className="text-xs text-primary font-semibold">Level {currentLevel} / 3</span>
          </div>
          <div className="h-2 bg-muted/40 rounded-full overflow-hidden mb-4">
            <div
              className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full transition-all"
              style={{ width: `${(currentLevel / 3) * 100}%` }}
            />
          </div>
          <div className="flex justify-between gap-2">
            {levels.map((lv, idx) => (
              <div
                key={lv.level}
                className={`flex-1 flex flex-col items-center text-center gap-1 p-2 rounded-lg border transition-all ${
                  currentLevel >= lv.level ? `${lv.bg} ${lv.border} border` : "border-border/30"
                }`}
              >
                <lv.icon className={`h-4 w-4 ${currentLevel >= lv.level ? lv.color : "text-muted-foreground"}`} />
                <span className={`text-[10px] font-semibold hidden md:block ${currentLevel >= lv.level ? lv.color : "text-muted-foreground"}`}>
                  {idx === 0 ? "None" : `L${lv.level}`}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-muted/40 rounded-xl p-1 border border-border/30 w-fit">
          {(["overview", "upload", "history"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveStep(tab)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${
                activeStep === tab ? "bg-background border border-border/50 shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab === "upload" ? "Submit Docs" : tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeStep === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {levels.map(lv => {
              const isCurrentOrLower = lv.level <= currentLevel;
              const isNext = lv.level === currentLevel + 1;
              return (
                <div
                  key={lv.level}
                  className={`rounded-2xl border-2 overflow-hidden transition-all ${
                    isCurrentOrLower ? `${lv.border} ${lv.bg}` : isNext ? "border-primary/40 bg-primary/5" : "border-border/40"
                  }`}
                >
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-2.5">
                        <div className={`h-9 w-9 rounded-xl border ${lv.border} ${lv.bg} flex items-center justify-center`}>
                          <lv.icon className={`h-5 w-5 ${lv.color}`} />
                        </div>
                        <div>
                          <h3 className="font-bold text-sm">{lv.title}</h3>
                          <p className="text-xs text-muted-foreground">{lv.desc}</p>
                        </div>
                      </div>
                      {isCurrentOrLower ? (
                        <Badge className="bg-green-500/15 text-green-400 border-green-500/30 border text-[10px]">
                          <CheckCircle2 className="h-3 w-3 mr-1" /> Done
                        </Badge>
                      ) : isNext ? (
                        <Badge className="bg-primary/15 text-primary border-primary/30 border text-[10px]">Next</Badge>
                      ) : (
                        <Badge className="bg-muted/50 text-muted-foreground border-border border text-[10px]">Locked</Badge>
                      )}
                    </div>

                    {/* Limits */}
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {Object.entries(lv.limits).map(([k, v]) => (
                        <div key={k} className="bg-background/40 rounded-lg p-2 text-center">
                          <p className="text-[9px] text-muted-foreground uppercase tracking-wide">{k}</p>
                          <p className="text-xs font-bold mt-0.5">{v}</p>
                        </div>
                      ))}
                    </div>

                    {/* Features */}
                    <ul className="space-y-1.5 mb-4">
                      {lv.features.map(f => (
                        <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                          <CheckCircle2 className={`h-3 w-3 shrink-0 ${isCurrentOrLower ? "text-green-400" : "text-muted-foreground/40"}`} />
                          {f}
                        </li>
                      ))}
                    </ul>

                    {isNext && (
                      <Button
                        className="w-full gap-2 h-9"
                        onClick={() => { setUploadTarget(lv.level); setActiveStep("upload"); }}
                      >
                        <Zap className="h-3.5 w-3.5" /> Start Verification
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {lv.level === 3 && currentLevel < 3 && (
                      <Button variant="outline" className="w-full gap-2 h-9 text-xs">
                        <Building2 className="h-3.5 w-3.5" /> Contact for Institutional Onboarding
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Upload Tab */}
        {activeStep === "upload" && (
          <div className="max-w-xl">
            {submitted ? (
              <div className="bg-card/50 border border-border/50 rounded-xl p-10 flex flex-col items-center text-center gap-4">
                <div className="h-16 w-16 rounded-full bg-yellow-500/15 border border-yellow-500/30 flex items-center justify-center">
                  <Clock className="h-8 w-8 text-yellow-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Documents Submitted!</h3>
                  <p className="text-sm text-muted-foreground mt-1">Your Level 2 verification is under review. This typically takes 1–3 business days. We'll email you once complete.</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => { setSubmitted(false); setActiveStep("overview"); }}>
                  Back to Overview
                </Button>
              </div>
            ) : (
              <div className="bg-card/50 border border-border/50 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-border/30 bg-muted/20 flex items-center gap-2">
                  <Upload className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-sm">Submit Documents — Level 2</span>
                </div>
                <div className="p-6 space-y-5">
                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 flex gap-2.5">
                    <Info className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-300 leading-relaxed">
                      Ensure all documents are clear, unobstructed, and match the name on your account. Blurry or cropped images will be rejected.
                    </p>
                  </div>

                  {/* Document type */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Document Type</label>
                    <div className="flex flex-wrap gap-2">
                      {docTypes.map(t => (
                        <button
                          key={t}
                          onClick={() => setDocType(t)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                            docType === t ? "bg-primary/15 text-primary border-primary/40" : "border-border/50 text-muted-foreground hover:border-border"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Upload zones */}
                  {[
                    { label: "Front of Document", state: frontFile, icon: CreditCard, key: "front" },
                    { label: "Back of Document", state: backFile, icon: FileText, key: "back" },
                    { label: "Selfie with Document", state: selfieFile, icon: Camera, key: "selfie" },
                  ].map(zone => (
                    <div key={zone.key} className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{zone.label}</label>
                      <label className={`flex flex-col items-center justify-center h-28 rounded-xl border-2 border-dashed cursor-pointer transition-all ${
                        zone.state ? "border-green-500/40 bg-green-500/10" : "border-border/50 bg-muted/20 hover:border-primary/40 hover:bg-primary/5"
                      }`}>
                        {zone.state ? (
                          <div className="flex flex-col items-center gap-1">
                            <CheckCircle2 className="h-6 w-6 text-green-400" />
                            <span className="text-xs text-green-400 font-medium">{zone.state.name}</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1.5">
                            <zone.icon className="h-6 w-6 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">Click to upload</span>
                            <span className="text-[10px] text-muted-foreground/60">PNG, JPG up to 10MB</span>
                          </div>
                        )}
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={e => {
                            const file = e.target.files?.[0] || null;
                            if (zone.key === "front") setFrontFile(file);
                            else if (zone.key === "back") setBackFile(file);
                            else setSelfieFile(file);
                          }}
                        />
                      </label>
                    </div>
                  ))}

                  <div className="flex gap-3 pt-2">
                    <Button
                      disabled={!frontFile || !backFile || !selfieFile}
                      onClick={() => setSubmitted(true)}
                      className="gap-2"
                    >
                      <Upload className="h-4 w-4" /> Submit for Review
                    </Button>
                    <Button variant="ghost" onClick={() => setActiveStep("overview")}>Cancel</Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* History Tab */}
        {activeStep === "history" && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{history.length} verification attempts</p>
            {history.map(item => (
              <div key={item.id} className="bg-card/50 border border-border/50 rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-mono text-xs text-muted-foreground">{item.id}</span>
                      <Badge className={`text-[10px] border ${statusBadge(item.status)}`}>
                        {item.status}
                      </Badge>
                      <Badge className="text-[10px] border bg-muted/50 text-muted-foreground border-border">{item.level}</Badge>
                    </div>
                    <p className="text-sm font-medium">{item.doc}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {item.date}
                    </p>
                    {item.reason && (
                      <div className="mt-2 flex gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5 text-red-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-red-400">{item.reason}</p>
                      </div>
                    )}
                  </div>
                  {item.status === "rejected" && (
                    <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs shrink-0" onClick={() => setActiveStep("upload")}>
                      <RefreshCw className="h-3 w-3" /> Resubmit
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
