/**
 * Liquidation Engine
 *
 * Runs every 3 seconds. Scans all open futures positions and liquidates any
 * where the current mark price has crossed the liquidation price.
 *
 * Long  → liquidated when markPrice <= liquidationPrice
 * Short → liquidated when markPrice >= liquidationPrice
 *
 * On liquidation:
 *   - Updates DB record (status = "liquidated", realizedPnl, closedAt)
 *   - Emits "futures:liquidated" on the event bus
 *   - wsGateway.broadcastToUser delivers real-time alert to the affected user
 *   - wsGateway.broadcastAdmin sends a monitoring event to admin channel
 */
import { db } from "@workspace/db";
import { futuresPositionsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { marketEngine } from "./market-engine";
import { eventBus } from "./event-bus";
import { logger } from "../lib/logger";

class LiquidationEngine {
  private running = false;
  private handle: ReturnType<typeof setInterval> | null = null;
  private processing = false;
  private totalLiquidated = 0;

  start(intervalMs = 3_000): void {
    if (this.running) return;
    this.running = true;
    // Stagger the first run by 5s to let the rest of the engine warm up
    setTimeout(() => {
      if (!this.running) return;
      this.sweep();
      this.handle = setInterval(() => this.sweep(), intervalMs);
    }, 5_000);
    logger.info({ intervalMs }, "Liquidation engine started");
  }

  stop(): void {
    this.running = false;
    if (this.handle) {
      clearInterval(this.handle);
      this.handle = null;
    }
    logger.info({ totalLiquidated: this.totalLiquidated }, "Liquidation engine stopped");
  }

  private async sweep(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    try {
      // Load all open positions in one query
      const openPositions = await db
        .select()
        .from(futuresPositionsTable)
        .where(eq(futuresPositionsTable.status, "open"));

      if (!openPositions.length) return;

      // Group by symbol to minimise getTicker() calls
      const bySymbol = new Map<string, typeof openPositions>();
      for (const pos of openPositions) {
        const arr = bySymbol.get(pos.symbol) ?? [];
        arr.push(pos);
        bySymbol.set(pos.symbol, arr);
      }

      let sweptCount = 0;

      for (const [symbol, positions] of bySymbol) {
        const ticker = marketEngine.getTicker(symbol);
        if (!ticker || !ticker.lastPrice || parseFloat(String(ticker.lastPrice)) === 0) continue;

        const markPrice = parseFloat(String(ticker.lastPrice)); // ensure number

        for (const pos of positions) {
          const liqPrice = parseFloat(pos.liquidationPrice ?? "0");
          if (liqPrice === 0) continue;

          const isLong = pos.side === "long";
          const triggered = isLong ? markPrice <= liqPrice : markPrice >= liqPrice;
          if (!triggered) continue;

          // ── Compute realised PnL (capped at -margin so user can't go negative) ──
          const entryPrice = parseFloat(pos.entryPrice);
          const size = parseFloat(pos.size);
          const rawPnl = isLong
            ? (markPrice - entryPrice) * size
            : (entryPrice - markPrice) * size;
          const margin = parseFloat(pos.initialMargin ?? pos.margin);
          const realizedPnl = Math.max(-margin, rawPnl); // -margin at worst

          // ── Write to DB ──────────────────────────────────────────────────────
          await db
            .update(futuresPositionsTable)
            .set({
              status: "liquidated",
              markPrice: String(markPrice),
              realizedPnl: realizedPnl.toFixed(8),
              unrealizedPnl: "0",
              closedAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(futuresPositionsTable.id, pos.id));

          sweptCount++;
          this.totalLiquidated++;

          logger.warn(
            {
              positionId: pos.id,
              userId: pos.userId,
              symbol,
              side: pos.side,
              markPrice,
              liqPrice,
              realizedPnl: realizedPnl.toFixed(4),
            },
            "Position liquidated",
          );

          // ── Fire event bus ────────────────────────────────────────────────────
          eventBus.emit("futures:liquidated", {
            positionId: pos.id,
            userId: pos.userId,
            symbol,
            side: pos.side,
            size: pos.size,
            entryPrice: pos.entryPrice,
            liquidationPrice: pos.liquidationPrice ?? "0",
            markPrice: String(markPrice),
            lossAmount: realizedPnl.toFixed(8),
            ts: Date.now(),
          });
        }
      }

      if (sweptCount > 0) {
        logger.info({ sweptCount, totalLiquidated: this.totalLiquidated }, "Liquidation sweep complete");
      }
    } catch (err) {
      logger.error({ err }, "Liquidation engine sweep failed");
    } finally {
      this.processing = false;
    }
  }

  getStats() {
    return {
      running: this.running,
      processing: this.processing,
      totalLiquidated: this.totalLiquidated,
    };
  }
}

export const liquidationEngine = new LiquidationEngine();
