export interface ZebvixThemeConfig {
  mode: "dark" | "light" | "system";
  preset: string;
  primaryHsl: string;
  secondaryHsl: string;
  accentHsl: string;
  successHsl: string;
  warningHsl: string;
  dangerHsl: string;
  infoHsl: string;
  buyHsl: string;
  sellHsl: string;
  radius: number;
  glassOpacity: number;
  blurStrength: number;
  animationSpeed: number;
  fontFamily: string;
  sidebarStyle: "glass" | "solid" | "flat";
  cardStyle: "glass" | "solid" | "flat";
  tableStyle: "default" | "striped" | "bordered";
}

export const THEME_PRESETS: Record<string, ZebvixThemeConfig> = {
  "Zebvix Dark": {
    mode: "dark",
    preset: "Zebvix Dark",
    primaryHsl: "221 83% 53%",
    secondaryHsl: "222 47% 18%",
    accentHsl: "262 80% 60%",
    successHsl: "142 71% 45%",
    warningHsl: "42 95% 58%",
    dangerHsl: "348 83% 47%",
    infoHsl: "200 95% 50%",
    buyHsl: "142 71% 45%",
    sellHsl: "348 83% 47%",
    radius: 8,
    glassOpacity: 80,
    blurStrength: 8,
    animationSpeed: 200,
    fontFamily: "Inter",
    sidebarStyle: "glass",
    cardStyle: "glass",
    tableStyle: "default",
  },
  "Zebvix Light": {
    mode: "light",
    preset: "Zebvix Light",
    primaryHsl: "221 83% 53%",
    secondaryHsl: "210 40% 90%",
    accentHsl: "262 80% 60%",
    successHsl: "160 84% 39%",
    warningHsl: "38 92% 50%",
    dangerHsl: "0 84% 60%",
    infoHsl: "200 95% 45%",
    buyHsl: "160 84% 39%",
    sellHsl: "0 84% 60%",
    radius: 8,
    glassOpacity: 60,
    blurStrength: 12,
    animationSpeed: 200,
    fontFamily: "Inter",
    sidebarStyle: "solid",
    cardStyle: "solid",
    tableStyle: "default",
  },
  "Midnight": {
    mode: "dark",
    preset: "Midnight",
    primaryHsl: "262 80% 60%",
    secondaryHsl: "255 30% 12%",
    accentHsl: "195 100% 50%",
    successHsl: "142 71% 45%",
    warningHsl: "42 95% 58%",
    dangerHsl: "348 83% 47%",
    infoHsl: "195 100% 50%",
    buyHsl: "142 71% 45%",
    sellHsl: "348 83% 47%",
    radius: 12,
    glassOpacity: 70,
    blurStrength: 16,
    animationSpeed: 250,
    fontFamily: "Inter",
    sidebarStyle: "glass",
    cardStyle: "glass",
    tableStyle: "default",
  },
  "Ocean": {
    mode: "dark",
    preset: "Ocean",
    primaryHsl: "195 100% 42%",
    secondaryHsl: "210 50% 10%",
    accentHsl: "175 80% 45%",
    successHsl: "175 80% 45%",
    warningHsl: "45 93% 55%",
    dangerHsl: "10 90% 55%",
    infoHsl: "195 100% 42%",
    buyHsl: "175 80% 45%",
    sellHsl: "10 90% 55%",
    radius: 10,
    glassOpacity: 75,
    blurStrength: 12,
    animationSpeed: 200,
    fontFamily: "Inter",
    sidebarStyle: "glass",
    cardStyle: "glass",
    tableStyle: "default",
  },
  "Ember": {
    mode: "dark",
    preset: "Ember",
    primaryHsl: "25 95% 53%",
    secondaryHsl: "20 30% 10%",
    accentHsl: "45 95% 55%",
    successHsl: "142 71% 45%",
    warningHsl: "45 95% 55%",
    dangerHsl: "0 90% 55%",
    infoHsl: "200 90% 50%",
    buyHsl: "142 71% 45%",
    sellHsl: "0 90% 55%",
    radius: 6,
    glassOpacity: 85,
    blurStrength: 8,
    animationSpeed: 150,
    fontFamily: "Inter",
    sidebarStyle: "solid",
    cardStyle: "glass",
    tableStyle: "striped",
  },
  "Jade": {
    mode: "dark",
    preset: "Jade",
    primaryHsl: "158 64% 42%",
    secondaryHsl: "155 30% 8%",
    accentHsl: "88 65% 50%",
    successHsl: "158 64% 42%",
    warningHsl: "48 95% 55%",
    dangerHsl: "348 83% 50%",
    infoHsl: "200 90% 48%",
    buyHsl: "158 64% 42%",
    sellHsl: "348 83% 50%",
    radius: 8,
    glassOpacity: 80,
    blurStrength: 10,
    animationSpeed: 200,
    fontFamily: "Inter",
    sidebarStyle: "glass",
    cardStyle: "glass",
    tableStyle: "default",
  },
};

export const DEFAULT_THEME = THEME_PRESETS["Zebvix Dark"];

export const FONT_OPTIONS = [
  { label: "Inter", value: "Inter" },
  { label: "Geist", value: "Geist" },
  { label: "DM Sans", value: "DM Sans" },
  { label: "Manrope", value: "Manrope" },
  { label: "Space Grotesk", value: "Space Grotesk" },
  { label: "Syne", value: "Syne" },
];

export const THEME_STORAGE_KEY = "zbx_theme_config";

export function applyThemeToDOM(config: ZebvixThemeConfig) {
  const root = document.documentElement;

  root.style.setProperty("--primary", config.primaryHsl);
  root.style.setProperty("--primary-foreground", "0 0% 100%");
  root.style.setProperty("--secondary", config.secondaryHsl);
  root.style.setProperty("--accent", config.accentHsl);
  root.style.setProperty("--ring", config.primaryHsl);
  root.style.setProperty("--sidebar-primary", config.primaryHsl);
  root.style.setProperty("--sidebar-ring", config.primaryHsl);

  root.style.setProperty("--zbx-buy", config.buyHsl);
  root.style.setProperty("--zbx-sell", config.sellHsl);
  root.style.setProperty("--zbx-success", config.successHsl);
  root.style.setProperty("--zbx-warning", config.warningHsl);
  root.style.setProperty("--zbx-danger", config.dangerHsl);
  root.style.setProperty("--zbx-info", config.infoHsl);

  root.style.setProperty("--radius", `${config.radius}px`);
  root.style.setProperty("--zbx-radius", `${config.radius}px`);
  root.style.setProperty("--zbx-glass-opacity", `${config.glassOpacity}`);
  root.style.setProperty("--zbx-blur", `${config.blurStrength}px`);
  root.style.setProperty("--zbx-animation-speed", `${config.animationSpeed}ms`);
  root.style.setProperty("--zbx-font", config.fontFamily);

  const modeClass = config.mode === "dark" ? "dark" : config.mode === "light" ? "" : "dark";
  if (config.mode === "dark") {
    root.classList.add("dark");
    root.classList.remove("light");
  } else if (config.mode === "light") {
    root.classList.remove("dark");
    root.classList.add("light");
  }

  root.setAttribute("data-preset", config.preset);
  root.setAttribute("data-sidebar-style", config.sidebarStyle);
  root.setAttribute("data-card-style", config.cardStyle);
  root.setAttribute("data-table-style", config.tableStyle);
}

export function loadThemeFromStorage(): ZebvixThemeConfig {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored) return { ...DEFAULT_THEME, ...JSON.parse(stored) };
  } catch { /* ignore */ }
  return DEFAULT_THEME;
}

export function saveThemeToStorage(config: ZebvixThemeConfig) {
  try { localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(config)); } catch { /* ignore */ }
}
