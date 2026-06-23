import { useState, useCallback } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useZebvixTheme } from "@/components/providers/ThemeProvider";
import { THEME_PRESETS, FONT_OPTIONS, ZebvixThemeConfig, DEFAULT_THEME } from "@/lib/theme";
import { Palette, RotateCcw, Save, Check, Monitor, Sun, Moon, Settings2 } from "lucide-react";

function ColorSwatch({ label, hsl, token, onChange }: {
  label: string; hsl: string; token: keyof ZebvixThemeConfig;
  onChange: (token: keyof ZebvixThemeConfig, value: string) => void;
}) {
  const parts = hsl.split(" ");
  const h = parts[0] ?? "221";
  const s = parts[1]?.replace("%", "") ?? "83";
  const l = parts[2]?.replace("%", "") ?? "53";

  return (
    <div className="flex flex-col gap-2">
      <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</label>
      <div className="flex items-center gap-2">
        <div
          className="h-9 w-9 rounded-lg border border-border/50 shrink-0 cursor-pointer shadow-sm"
          style={{ background: `hsl(${hsl})` }}
        />
        <div className="flex flex-col gap-1 flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] text-muted-foreground w-3">H</span>
            <input
              type="range" min="0" max="360" value={h}
              onChange={e => onChange(token, `${e.target.value} ${s}% ${l}%`)}
              className="flex-1 h-1.5 accent-primary"
            />
            <span className="text-[9px] font-mono text-muted-foreground w-7 text-right">{h}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] text-muted-foreground w-3">S</span>
            <input
              type="range" min="0" max="100" value={s}
              onChange={e => onChange(token, `${h} ${e.target.value}% ${l}%`)}
              className="flex-1 h-1.5 accent-primary"
            />
            <span className="text-[9px] font-mono text-muted-foreground w-7 text-right">{s}%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] text-muted-foreground w-3">L</span>
            <input
              type="range" min="0" max="100" value={l}
              onChange={e => onChange(token, `${h} ${s}% ${e.target.value}%`)}
              className="flex-1 h-1.5 accent-primary"
            />
            <span className="text-[9px] font-mono text-muted-foreground w-7 text-right">{l}%</span>
          </div>
        </div>
      </div>
      <div className="text-[9px] font-mono text-muted-foreground/60">hsl({hsl})</div>
    </div>
  );
}

function RangeToken({ label, token, value, min, max, unit, onChange }: {
  label: string; token: keyof ZebvixThemeConfig; value: number;
  min: number; max: number; unit: string;
  onChange: (token: keyof ZebvixThemeConfig, value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</label>
        <span className="text-xs font-mono font-semibold">{value}{unit}</span>
      </div>
      <input
        type="range" min={min} max={max} value={value}
        onChange={e => onChange(token, Number(e.target.value))}
        className="w-full h-1.5 accent-primary"
      />
    </div>
  );
}

const COLOR_TOKENS: { label: string; token: keyof ZebvixThemeConfig }[] = [
  { label: "Primary", token: "primaryHsl" },
  { label: "Secondary", token: "secondaryHsl" },
  { label: "Accent", token: "accentHsl" },
  { label: "Success", token: "successHsl" },
  { label: "Warning", token: "warningHsl" },
  { label: "Danger", token: "dangerHsl" },
  { label: "Info", token: "infoHsl" },
  { label: "Buy (Long)", token: "buyHsl" },
  { label: "Sell (Short)", token: "sellHsl" },
];

export default function AdminThemeCenter() {
  const { theme, setTheme, updateToken, resetToDefault } = useZebvixTheme();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<"presets" | "colors" | "shape" | "typography">("presets");

  const handleColorChange = useCallback((token: keyof ZebvixThemeConfig, value: string) => {
    updateToken(token, value);
  }, [updateToken]);

  const handleRangeChange = useCallback((token: keyof ZebvixThemeConfig, value: number) => {
    updateToken(token, value);
  }, [updateToken]);

  const handlePreset = (config: ZebvixThemeConfig) => {
    setTheme(config);
    toast({ title: `Theme applied: ${config.preset}`, description: "Design tokens updated" });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem("accessToken");
      const res = await fetch("/api/v1/admin/theme", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ themeConfig: theme }),
      });
      if (!res.ok) throw new Error("Save failed");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      toast({ title: "Theme saved to server", description: "All users will see this theme" });
    } catch {
      toast({ title: "Save failed", description: "Theme is applied locally only", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    resetToDefault();
    toast({ title: "Reset to default", description: "Zebvix Dark theme restored" });
  };

  const tabs = [
    { id: "presets", label: "Presets" },
    { id: "colors", label: "Colors" },
    { id: "shape", label: "Shape & Motion" },
    { id: "typography", label: "Typography" },
  ] as const;

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight flex items-center gap-2">
              <Palette className="h-5 w-5 text-primary" />
              Design System Center
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Enterprise theme engine — configure the entire Zebvix visual identity
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleReset} className="gap-2 text-xs h-8">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving || saved} className="gap-2 text-xs h-8">
              {saved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              {saved ? "Saved!" : saving ? "Saving..." : "Save to Server"}
            </Button>
          </div>
        </div>

        {/* Live Preview Bar */}
        <Card className="glass-card border-primary/20">
          <CardContent className="py-3 px-5">
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Active Preset</span>
                <span className="text-xs font-bold text-primary">{theme.preset}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Mode</span>
                <span className="flex items-center gap-1 text-xs font-semibold">
                  {theme.mode === "dark" ? <Moon className="h-3 w-3" /> : theme.mode === "light" ? <Sun className="h-3 w-3" /> : <Monitor className="h-3 w-3" />}
                  {theme.mode}
                </span>
              </div>
              <div className="flex items-center gap-3">
                {COLOR_TOKENS.slice(0, 6).map(ct => (
                  <div
                    key={ct.token}
                    className="h-4 w-4 rounded-full border border-border/50 shadow-sm"
                    style={{ background: `hsl(${theme[ct.token]})` }}
                    title={ct.label}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Radius</span>
                <span className="text-xs font-mono font-semibold">{theme.radius}px</span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 ml-2">Speed</span>
                <span className="text-xs font-mono font-semibold">{theme.animationSpeed}ms</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-border/50">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-xs font-semibold transition-colors border-b-2 -mb-px ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── PRESETS TAB ── */}
        {activeTab === "presets" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(THEME_PRESETS).map(([name, config]) => {
              const isActive = theme.preset === name;
              return (
                <button
                  key={name}
                  onClick={() => handlePreset(config)}
                  className={`relative text-left p-4 rounded-xl border transition-all ${
                    isActive
                      ? "border-primary/60 bg-primary/5 shadow-lg"
                      : "border-border/50 hover:border-border hover:bg-muted/30"
                  }`}
                >
                  {isActive && (
                    <span className="absolute top-3 right-3 h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                      <Check className="h-3 w-3 text-white" />
                    </span>
                  )}
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex gap-1">
                      {[config.primaryHsl, config.buyHsl, config.sellHsl, config.accentHsl, config.warningHsl].map((hsl, i) => (
                        <div
                          key={i}
                          className="h-4 w-4 rounded-full border border-black/10"
                          style={{ background: `hsl(${hsl})` }}
                        />
                      ))}
                    </div>
                    <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground font-semibold uppercase tracking-wider">
                      {config.mode}
                    </span>
                  </div>
                  <div className="font-bold text-sm">{name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Radius {config.radius}px · {config.sidebarStyle} sidebar · {config.cardStyle} cards
                  </div>
                  <div
                    className="mt-3 h-1.5 rounded-full"
                    style={{ background: `linear-gradient(90deg, hsl(${config.primaryHsl}), hsl(${config.accentHsl}), hsl(${config.buyHsl}))` }}
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* ── COLORS TAB ── */}
        {activeTab === "colors" && (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {/* Mode */}
            <Card className="glass-card md:col-span-2 xl:col-span-3">
              <CardHeader className="py-3 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Theme Mode</CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                <div className="flex gap-3">
                  {(["dark", "light", "system"] as const).map(mode => (
                    <button
                      key={mode}
                      onClick={() => updateToken("mode", mode)}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-all ${
                        theme.mode === mode
                          ? "bg-primary text-primary-foreground border-primary"
                          : "border-border/50 text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {mode === "dark" ? <Moon className="h-4 w-4" /> : mode === "light" ? <Sun className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
                      <span className="capitalize">{mode}</span>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {COLOR_TOKENS.map(ct => (
              <Card key={ct.token} className="glass-card">
                <CardContent className="p-5">
                  <ColorSwatch
                    label={ct.label}
                    hsl={String(theme[ct.token])}
                    token={ct.token}
                    onChange={handleColorChange}
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* ── SHAPE & MOTION TAB ── */}
        {activeTab === "shape" && (
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="glass-card">
              <CardHeader className="py-3 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Border Radius</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-6">
                <RangeToken label="Border Radius" token="radius" value={theme.radius} min={0} max={24} unit="px" onChange={handleRangeChange} />
                <div className="grid grid-cols-4 gap-3 mt-4">
                  {[0, 4, 8, 12, 16, 20, 24].map(r => (
                    <button
                      key={r}
                      onClick={() => updateToken("radius", r)}
                      className={`h-10 border text-xs font-semibold transition-all ${theme.radius === r ? "border-primary bg-primary/10 text-primary" : "border-border/50 text-muted-foreground hover:border-border"}`}
                      style={{ borderRadius: `${r}px` }}
                    >
                      {r}px
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="py-3 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Glass & Blur</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-6">
                <RangeToken label="Glass Opacity" token="glassOpacity" value={theme.glassOpacity} min={20} max={100} unit="%" onChange={handleRangeChange} />
                <RangeToken label="Blur Strength" token="blurStrength" value={theme.blurStrength} min={0} max={32} unit="px" onChange={handleRangeChange} />
                <div
                  className="mt-3 h-16 rounded-lg border border-border/50 flex items-center justify-center text-sm font-semibold text-muted-foreground"
                  style={{
                    background: `hsl(var(--card) / ${theme.glassOpacity}%)`,
                    backdropFilter: `blur(${theme.blurStrength}px)`,
                  }}
                >
                  Glass Preview
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="py-3 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Animation Speed</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <RangeToken label="Transition Speed" token="animationSpeed" value={theme.animationSpeed} min={50} max={600} unit="ms" onChange={handleRangeChange} />
                <div className="flex gap-2 flex-wrap">
                  {[{ label: "Instant", v: 0 }, { label: "Fast", v: 100 }, { label: "Default", v: 200 }, { label: "Smooth", v: 350 }, { label: "Slow", v: 500 }].map(({ label, v }) => (
                    <button
                      key={v}
                      onClick={() => updateToken("animationSpeed", v)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${theme.animationSpeed === v ? "border-primary bg-primary/10 text-primary" : "border-border/50 text-muted-foreground hover:border-border"}`}
                    >
                      {label} {v > 0 && `(${v}ms)`}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="py-3 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Component Styles</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-5">
                {[
                  { label: "Sidebar Style", token: "sidebarStyle", options: ["glass", "solid", "flat"] },
                  { label: "Card Style", token: "cardStyle", options: ["glass", "solid", "flat"] },
                  { label: "Table Style", token: "tableStyle", options: ["default", "striped", "bordered"] },
                ].map(({ label, token, options }) => (
                  <div key={token}>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2 block">{label}</label>
                    <div className="flex gap-2">
                      {options.map(opt => (
                        <button
                          key={opt}
                          onClick={() => updateToken(token as keyof ZebvixThemeConfig, opt)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold capitalize transition-all ${(theme as any)[token] === opt ? "border-primary bg-primary/10 text-primary" : "border-border/50 text-muted-foreground hover:border-border"}`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {/* ── TYPOGRAPHY TAB ── */}
        {activeTab === "typography" && (
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="glass-card">
              <CardHeader className="py-3 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Font Family</CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                <div className="grid gap-2">
                  {FONT_OPTIONS.map(font => (
                    <button
                      key={font.value}
                      onClick={() => updateToken("fontFamily", font.value)}
                      className={`flex items-center justify-between px-4 py-3 rounded-lg border text-left transition-all ${theme.fontFamily === font.value ? "border-primary bg-primary/5 text-primary" : "border-border/50 hover:bg-muted/30"}`}
                      style={{ fontFamily: font.value + ", sans-serif" }}
                    >
                      <div>
                        <div className="font-semibold text-sm">{font.label}</div>
                        <div className="text-xs text-muted-foreground mt-0.5" style={{ fontFamily: font.value + ", sans-serif" }}>
                          ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789
                        </div>
                      </div>
                      {theme.fontFamily === font.value && <Check className="h-4 w-4 text-primary shrink-0" />}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="py-3 px-5 border-b border-border/50">
                <CardTitle className="text-sm font-bold">Typography Scale Preview</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4" style={{ fontFamily: theme.fontFamily + ", sans-serif" }}>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Display (32px/800)</div>
                  <div className="text-3xl font-black tracking-tight">Zebvix Exchange</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Heading (24px/700)</div>
                  <div className="text-2xl font-bold">Enterprise Trading Platform</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Title (18px/600)</div>
                  <div className="text-lg font-semibold">Advanced Order Management</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Body (14px/400)</div>
                  <div className="text-sm text-muted-foreground">Professional-grade execution with institutional-level security and reliability.</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Financial (Tabular Nums)</div>
                  <div className="font-mono font-financial text-sm">
                    BTC/USDT &nbsp;
                    <span className="text-buy">$67,842.50</span> &nbsp;
                    <span className="text-sell">-2.34%</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Label (10px/700)</div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">System Status · Online · 0ms</div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Live Component Preview */}
        <Card className="glass-card">
          <CardHeader className="py-3 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Settings2 className="h-4 w-4" />
              Live Component Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {/* Buttons */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Buttons</p>
                <div className="space-y-2">
                  <button className="w-full px-4 py-2 rounded text-sm font-semibold text-white transition-all" style={{ background: `hsl(${theme.primaryHsl})`, borderRadius: `${theme.radius}px` }}>
                    Primary Action
                  </button>
                  <button className="w-full px-4 py-2 rounded border text-sm font-semibold transition-all hover:bg-muted" style={{ borderRadius: `${theme.radius}px`, borderColor: `hsl(${theme.primaryHsl})`, color: `hsl(${theme.primaryHsl})` }}>
                    Outline Action
                  </button>
                  <div className="flex gap-2">
                    <button className="flex-1 px-3 py-2 rounded text-sm font-semibold text-white" style={{ background: `hsl(${theme.buyHsl})`, borderRadius: `${theme.radius}px` }}>
                      Buy
                    </button>
                    <button className="flex-1 px-3 py-2 rounded text-sm font-semibold text-white" style={{ background: `hsl(${theme.sellHsl})`, borderRadius: `${theme.radius}px` }}>
                      Sell
                    </button>
                  </div>
                </div>
              </div>

              {/* Badges */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Status Badges</p>
                <div className="space-y-2">
                  {[
                    { label: "Active", hsl: theme.successHsl },
                    { label: "Pending", hsl: theme.warningHsl },
                    { label: "Error", hsl: theme.dangerHsl },
                    { label: "Info", hsl: theme.infoHsl },
                  ].map(({ label, hsl }) => (
                    <div key={label} className="flex items-center gap-2">
                      <span
                        className="px-2.5 py-0.5 text-xs font-bold rounded-full"
                        style={{ background: `hsl(${hsl} / 0.15)`, color: `hsl(${hsl})`, borderRadius: `${theme.radius * 0.8}px` }}
                      >
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cards */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Stat Card</p>
                <div
                  className="p-4 border"
                  style={{
                    borderRadius: `${theme.radius}px`,
                    background: `hsl(var(--card) / ${theme.glassOpacity}%)`,
                    backdropFilter: `blur(${theme.blurStrength}px)`,
                    borderColor: `hsl(var(--border) / 0.5)`,
                  }}
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">24H Volume</p>
                  <p className="text-xl font-black mt-1" style={{ color: `hsl(${theme.primaryHsl})` }}>$4.2M</p>
                  <p className="text-xs mt-1" style={{ color: `hsl(${theme.buyHsl})` }}>+12.4% ↑</p>
                </div>
              </div>

              {/* Color Palette */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Color Palette</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {COLOR_TOKENS.map(ct => (
                    <div
                      key={ct.token}
                      className="aspect-square rounded flex items-end p-1"
                      style={{ background: `hsl(${theme[ct.token]})`, borderRadius: `${theme.radius * 0.5}px` }}
                      title={ct.label}
                    >
                      <span className="text-[7px] font-bold text-white/70">{ct.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
