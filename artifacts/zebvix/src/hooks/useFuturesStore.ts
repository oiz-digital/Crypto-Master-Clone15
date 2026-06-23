import { create } from "zustand";
import { persist } from "zustand/middleware";

export type FuturesOrderType = "limit" | "market" | "stop_market" | "stop_limit";
export type MarginMode = "cross" | "isolated";
export type PositionMode = "one_way" | "hedge";
export type FuturesSide = "long" | "short";

export interface FuturesPriceAlert {
  id: string;
  symbol: string;
  price: number;
  condition: "above" | "below";
  label?: string;
  createdAt: number;
}

interface SymbolPrefs {
  leverage: number;
  marginMode: MarginMode;
}

interface FuturesStore {
  activeSymbol: string;
  positionMode: PositionMode;
  symbolPrefs: Record<string, SymbolPrefs>;
  favorites: string[];
  recentlyViewed: string[];
  priceAlerts: FuturesPriceAlert[];
  activeBottomTab: "positions" | "orders" | "history" | "funding";
  activeRightTab: "book" | "trades" | "depth";
  showMarketSelector: boolean;

  setActiveSymbol: (symbol: string) => void;
  setPositionMode: (mode: PositionMode) => void;
  setLeverage: (symbol: string, lev: number) => void;
  setMarginMode: (symbol: string, mode: MarginMode) => void;
  toggleFavorite: (symbol: string) => void;
  addRecentlyViewed: (symbol: string) => void;
  addAlert: (alert: Omit<FuturesPriceAlert, "id" | "createdAt">) => void;
  removeAlert: (id: string) => void;
  setActiveBottomTab: (t: FuturesStore["activeBottomTab"]) => void;
  setActiveRightTab: (t: FuturesStore["activeRightTab"]) => void;
  setShowMarketSelector: (v: boolean) => void;

  getLeverage: (symbol: string) => number;
  getMarginMode: (symbol: string) => MarginMode;
}

const DEFAULT_LEVERAGE = 10;

export const useFuturesStore = create<FuturesStore>()(
  persist(
    (set, get) => ({
      activeSymbol: "BTCUSDT",
      positionMode: "one_way",
      symbolPrefs: {},
      favorites: ["BTCUSDT", "ETHUSDT", "SOLUSDT"],
      recentlyViewed: ["BTCUSDT"],
      priceAlerts: [],
      activeBottomTab: "positions",
      activeRightTab: "book",
      showMarketSelector: true,

      setActiveSymbol: (symbol) => set({ activeSymbol: symbol }),
      setPositionMode: (mode) => set({ positionMode: mode }),

      setLeverage: (symbol, leverage) =>
        set((s) => ({
          symbolPrefs: { ...s.symbolPrefs, [symbol]: { ...s.symbolPrefs[symbol], leverage } },
        })),

      setMarginMode: (symbol, marginMode) =>
        set((s) => ({
          symbolPrefs: { ...s.symbolPrefs, [symbol]: { ...s.symbolPrefs[symbol], marginMode } },
        })),

      toggleFavorite: (symbol) =>
        set((s) => ({
          favorites: s.favorites.includes(symbol)
            ? s.favorites.filter((f) => f !== symbol)
            : [...s.favorites, symbol],
        })),

      addRecentlyViewed: (symbol) =>
        set((s) => ({
          recentlyViewed: [symbol, ...s.recentlyViewed.filter((r) => r !== symbol)].slice(0, 10),
        })),

      addAlert: (alert) =>
        set((s) => ({
          priceAlerts: [...s.priceAlerts, { ...alert, id: Date.now().toString(), createdAt: Date.now() }],
        })),

      removeAlert: (id) => set((s) => ({ priceAlerts: s.priceAlerts.filter((a) => a.id !== id) })),

      setActiveBottomTab: (activeBottomTab) => set({ activeBottomTab }),
      setActiveRightTab: (activeRightTab) => set({ activeRightTab }),
      setShowMarketSelector: (showMarketSelector) => set({ showMarketSelector }),

      getLeverage: (symbol) => get().symbolPrefs[symbol]?.leverage ?? DEFAULT_LEVERAGE,
      getMarginMode: (symbol) => get().symbolPrefs[symbol]?.marginMode ?? "cross",
    }),
    { name: "zebvix-futures-store" }
  )
);
