import { create } from "zustand";
import { persist } from "zustand/middleware";

export type OrderType = "limit" | "market" | "stop" | "stop_limit";
export type TimeInForce = "GTC" | "IOC" | "FOK";
export type Timeframe = "1m" | "5m" | "15m" | "30m" | "1h" | "4h" | "1d" | "1w";
export type ChartType = "line" | "candle" | "area";
export type PanelLayout = "standard" | "compact" | "wide";

export interface PriceAlert {
  id: string;
  symbol: string;
  price: number;
  condition: "above" | "below";
  label?: string;
  notifyEmail: boolean;
  notifyPopup: boolean;
  createdAt: number;
  triggered?: boolean;
}

interface TradeStore {
  favorites: string[];
  recentlyViewed: string[];
  watchlist: string[];
  priceAlerts: PriceAlert[];
  timeframe: Timeframe;
  chartType: ChartType;
  obPrecision: number;
  obAggregation: number;
  showDepthChart: boolean;
  showMarketSelector: boolean;
  panelLayout: PanelLayout;
  activeBottomTab: "open" | "history" | "trades" | "wallet";
  activeRightTab: "book" | "trades" | "depth" | "portfolio" | "info";

  toggleFavorite: (symbol: string) => void;
  addRecentlyViewed: (symbol: string) => void;
  addAlert: (alert: Omit<PriceAlert, "id" | "createdAt">) => void;
  removeAlert: (id: string) => void;
  updateAlert: (id: string, partial: Partial<PriceAlert>) => void;
  setTimeframe: (tf: Timeframe) => void;
  setChartType: (ct: ChartType) => void;
  setObPrecision: (p: number) => void;
  setObAggregation: (a: number) => void;
  setShowDepthChart: (v: boolean) => void;
  setShowMarketSelector: (v: boolean) => void;
  setActiveBottomTab: (tab: TradeStore["activeBottomTab"]) => void;
  setActiveRightTab: (tab: TradeStore["activeRightTab"]) => void;
}

export const useTradeStore = create<TradeStore>()(
  persist(
    (set) => ({
      favorites: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT"],
      recentlyViewed: ["BTCUSDT"],
      watchlist: [],
      priceAlerts: [],
      timeframe: "1h",
      chartType: "candle",
      obPrecision: 2,
      obAggregation: 0,
      showDepthChart: false,
      showMarketSelector: true,
      panelLayout: "standard",
      activeBottomTab: "open",
      activeRightTab: "book",

      toggleFavorite: (symbol) =>
        set((s) => ({
          favorites: s.favorites.includes(symbol)
            ? s.favorites.filter((f) => f !== symbol)
            : [...s.favorites, symbol],
        })),

      addRecentlyViewed: (symbol) =>
        set((s) => ({
          recentlyViewed: [
            symbol,
            ...s.recentlyViewed.filter((r) => r !== symbol),
          ].slice(0, 10),
        })),

      addAlert: (alert) =>
        set((s) => ({
          priceAlerts: [
            ...s.priceAlerts,
            { ...alert, id: Date.now().toString(), createdAt: Date.now() },
          ],
        })),

      removeAlert: (id) =>
        set((s) => ({
          priceAlerts: s.priceAlerts.filter((a) => a.id !== id),
        })),

      updateAlert: (id, partial) =>
        set((s) => ({
          priceAlerts: s.priceAlerts.map((a) =>
            a.id === id ? { ...a, ...partial } : a
          ),
        })),

      setTimeframe: (timeframe) => set({ timeframe }),
      setChartType: (chartType) => set({ chartType }),
      setObPrecision: (obPrecision) => set({ obPrecision }),
      setObAggregation: (obAggregation) => set({ obAggregation }),
      setShowDepthChart: (showDepthChart) => set({ showDepthChart }),
      setShowMarketSelector: (showMarketSelector) => set({ showMarketSelector }),
      setActiveBottomTab: (activeBottomTab) => set({ activeBottomTab }),
      setActiveRightTab: (activeRightTab) => set({ activeRightTab }),
    }),
    { name: "zebvix-trade-store" }
  )
);
