import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Smartphone, Monitor, Apple, Chrome, Terminal, Code2,
  Download, Shield, Zap, Star, CheckCircle2, ArrowRight,
  QrCode, Globe, BookOpen, Key, Wifi, Lock, RefreshCw
} from "lucide-react";

const platforms = [
  {
    category: "Mobile",
    icon: Smartphone,
    items: [
      {
        name: "iOS App",
        icon: Apple,
        version: "v4.2.1",
        size: "48 MB",
        rating: 4.8,
        reviews: "124K",
        badge: "App Store",
        badgeColor: "bg-blue-500/15 text-blue-400 border-blue-500/30",
        requirements: "iOS 15.0 or later",
        features: ["Face ID / Touch ID", "Widget support", "Push notifications", "Watch app"],
        cta: "Download on App Store",
        href: "#",
        accent: "from-blue-500/20 to-transparent",
      },
      {
        name: "Android App",
        icon: Smartphone,
        version: "v4.2.1",
        size: "36 MB",
        rating: 4.7,
        reviews: "98K",
        badge: "Google Play",
        badgeColor: "bg-green-500/15 text-green-400 border-green-500/30",
        requirements: "Android 8.0 or later",
        features: ["Fingerprint unlock", "Home screen widget", "Background alerts", "APK available"],
        cta: "Get it on Google Play",
        href: "#",
        accent: "from-green-500/20 to-transparent",
      },
    ],
  },
  {
    category: "Desktop",
    icon: Monitor,
    items: [
      {
        name: "Windows",
        icon: Monitor,
        version: "v3.8.0",
        size: "92 MB",
        rating: 4.6,
        reviews: "22K",
        badge: "Windows 10/11",
        badgeColor: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
        requirements: "Windows 10 64-bit or later",
        features: ["System tray integration", "Hardware key support", "Auto-start", "Multiple windows"],
        cta: "Download for Windows",
        href: "#",
        accent: "from-cyan-500/20 to-transparent",
      },
      {
        name: "macOS",
        icon: Apple,
        version: "v3.8.0",
        size: "78 MB",
        rating: 4.9,
        reviews: "18K",
        badge: "macOS 12+",
        badgeColor: "bg-purple-500/15 text-purple-400 border-purple-500/30",
        requirements: "macOS 12 Monterey or later",
        features: ["Apple Silicon native", "Touch Bar support", "Keychain integration", "Universal binary"],
        cta: "Download for macOS",
        href: "#",
        accent: "from-purple-500/20 to-transparent",
      },
      {
        name: "Linux",
        icon: Terminal,
        version: "v3.8.0",
        size: "82 MB",
        rating: 4.5,
        reviews: "8K",
        badge: "Ubuntu/Debian",
        badgeColor: "bg-orange-500/15 text-orange-400 border-orange-500/30",
        requirements: "Ubuntu 20.04 / Debian 11+",
        features: [".deb and .rpm packages", "AppImage available", "CLI mode", "Wayland support"],
        cta: "Download for Linux",
        href: "#",
        accent: "from-orange-500/20 to-transparent",
      },
    ],
  },
  {
    category: "Browser",
    icon: Globe,
    items: [
      {
        name: "Chrome Extension",
        icon: Chrome,
        version: "v2.1.0",
        size: "2 MB",
        rating: 4.7,
        reviews: "31K",
        badge: "Chrome Web Store",
        badgeColor: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
        requirements: "Google Chrome 100+",
        features: ["Price alerts", "Quick trade", "Portfolio overview", "Auto-fill 2FA"],
        cta: "Add to Chrome",
        href: "#",
        accent: "from-yellow-500/20 to-transparent",
      },
    ],
  },
];

const apiFeatures = [
  { icon: Zap, label: "REST API", desc: "Full trading and account management API" },
  { icon: Wifi, label: "WebSocket", desc: "Real-time market data and order updates" },
  { icon: Key, label: "API Keys", desc: "Fine-grained permission control per key" },
  { icon: Shield, label: "Signed Requests", desc: "HMAC-SHA256 request signing" },
  { icon: Lock, label: "IP Whitelisting", desc: "Restrict API access by IP address" },
  { icon: RefreshCw, label: "Rate Limits", desc: "1200 req/min, burst up to 2000" },
];

const securityFeatures = [
  "All apps are code-signed and verified",
  "Automatic security updates",
  "Certificate pinning to prevent MITM",
  "Biometric authentication support",
  "Encrypted local storage",
  "No private keys stored on device",
];

export default function DownloadPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero */}
      <section className="relative py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none" />
        <div className="container mx-auto text-center max-w-3xl relative z-10">
          <Badge className="bg-primary/15 text-primary border-primary/30 border mb-4">v4.2.1 — Latest Release</Badge>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-4">
            Trade anywhere,<br />
            <span className="text-primary">anytime</span>
          </h1>
          <p className="text-muted-foreground text-lg mb-8 leading-relaxed">
            Download the Zebvix app for iOS, Android, Windows, macOS, or Linux.
            Full exchange power in your pocket.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Button size="lg" className="gap-2 font-bold shadow-lg shadow-primary/20">
              <Smartphone className="h-4 w-4" /> iOS & Android
            </Button>
            <Button size="lg" variant="outline" className="gap-2">
              <Monitor className="h-4 w-4" /> Desktop Apps
            </Button>
          </div>
        </div>
      </section>

      {/* Platform sections */}
      <section className="px-4 pb-16">
        <div className="container mx-auto max-w-6xl space-y-12">
          {platforms.map(platform => (
            <div key={platform.category}>
              <div className="flex items-center gap-2 mb-5">
                <platform.icon className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-bold">{platform.category}</h2>
                <div className="flex-1 h-px bg-border/40 ml-2" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {platform.items.map(app => (
                  <div
                    key={app.name}
                    className="group bg-card/50 border border-border/50 rounded-2xl overflow-hidden hover:border-primary/30 transition-all hover:shadow-lg hover:shadow-primary/5"
                  >
                    <div className={`h-1.5 bg-gradient-to-r ${app.accent}`} />
                    <div className="p-5">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-xl bg-muted/50 border border-border/40 flex items-center justify-center">
                            <app.icon className="h-5 w-5 text-foreground" />
                          </div>
                          <div>
                            <h3 className="font-bold text-sm">{app.name}</h3>
                            <p className="text-xs text-muted-foreground">{app.version} · {app.size}</p>
                          </div>
                        </div>
                        <Badge className={`text-[10px] border ${app.badgeColor}`}>{app.badge}</Badge>
                      </div>

                      {/* Rating */}
                      <div className="flex items-center gap-1.5 mb-4">
                        <div className="flex gap-0.5">
                          {[1,2,3,4,5].map(i => (
                            <Star key={i} className={`h-3 w-3 ${i <= Math.round(app.rating) ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground"}`} />
                          ))}
                        </div>
                        <span className="text-xs font-semibold">{app.rating}</span>
                        <span className="text-xs text-muted-foreground">({app.reviews} reviews)</span>
                      </div>

                      {/* Features */}
                      <ul className="space-y-1.5 mb-5">
                        {app.features.map(f => (
                          <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                            <CheckCircle2 className="h-3 w-3 text-primary shrink-0" />
                            {f}
                          </li>
                        ))}
                      </ul>

                      <p className="text-[10px] text-muted-foreground mb-3">Requires: {app.requirements}</p>

                      <Button className="w-full gap-2 h-9 text-sm font-semibold group-hover:shadow-md transition-shadow" asChild>
                        <a href={app.href}>
                          <Download className="h-3.5 w-3.5" /> {app.cta}
                        </a>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* API section */}
      <section className="py-16 px-4 bg-muted/20 border-y border-border/30">
        <div className="container mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row items-start gap-10">
            <div className="md:w-96 shrink-0">
              <Badge className="bg-primary/15 text-primary border-primary/30 border mb-3">For Developers</Badge>
              <h2 className="text-2xl font-black mb-3">Zebvix API & WebSocket</h2>
              <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                Build custom trading bots, algorithmic strategies, and third-party integrations with the full Zebvix API. REST + WebSocket, fully documented.
              </p>
              <div className="flex gap-2">
                <Button className="gap-2 h-9" size="sm">
                  <BookOpen className="h-3.5 w-3.5" /> API Docs
                </Button>
                <Button variant="outline" size="sm" className="gap-2 h-9">
                  <Code2 className="h-3.5 w-3.5" /> GitHub SDKs
                </Button>
              </div>
            </div>
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {apiFeatures.map(f => (
                <div key={f.label} className="bg-card/50 border border-border/50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="h-7 w-7 rounded-lg bg-primary/10 flex items-center justify-center">
                      <f.icon className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <span className="text-sm font-semibold">{f.label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Security */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-10">
            <Shield className="h-8 w-8 text-primary mx-auto mb-3" />
            <h2 className="text-2xl font-black mb-2">Verified & Secure</h2>
            <p className="text-muted-foreground text-sm">All Zebvix apps are rigorously security-tested before release</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-3xl mx-auto">
            {securityFeatures.map(f => (
              <div key={f} className="flex items-start gap-2.5 bg-card/50 border border-border/50 rounded-xl p-4">
                <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0 mt-0.5" />
                <span className="text-sm">{f}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* QR code CTA */}
      <section className="pb-20 px-4">
        <div className="container mx-auto max-w-lg text-center">
          <div className="bg-card/50 border border-border/50 rounded-2xl p-8">
            <div className="h-24 w-24 bg-muted/50 border border-border rounded-xl mx-auto mb-4 flex items-center justify-center">
              <QrCode className="h-12 w-12 text-muted-foreground" />
            </div>
            <h3 className="font-bold mb-1">Scan to Download</h3>
            <p className="text-sm text-muted-foreground mb-4">Point your phone camera at this QR code to download the mobile app instantly</p>
            <p className="text-xs text-muted-foreground">Available on App Store & Google Play</p>
          </div>
        </div>
      </section>
    </div>
  );
}
