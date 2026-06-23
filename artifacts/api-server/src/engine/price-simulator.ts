import { marketEngine } from "./market-engine";
import { eventBus } from "./event-bus";
import { logger } from "../lib/logger";

const BASE_VOLATILITY = 0.0015;

let handle: ReturnType<typeof setInterval> | null = null;

export function startPriceSimulator(intervalMs = 3000): void {
  if (handle) return;
  handle = setInterval(() => {
    try {
      const tickers = marketEngine.getAllTickers();
      for (const ticker of tickers) {
        if (parseFloat(ticker.lastPrice) === 0) continue;
        const u = (Math.random() + Math.random() + Math.random() - 1.5) / 3;
        const delta = u * BASE_VOLATILITY;
        const updated = marketEngine.simulateTick(ticker.symbol, delta);
        if (updated) {
          eventBus.emit("ticker:updated", updated);
        }
      }
    } catch (err) {
      logger.error({ err }, "Price simulator tick failed");
    }
  }, intervalMs);
  logger.info({ intervalMs }, "Price simulator started");
}

export function stopPriceSimulator(): void {
  if (handle) {
    clearInterval(handle);
    handle = null;
    logger.info("Price simulator stopped");
  }
}
