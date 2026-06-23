import { db } from "@workspace/db";
import { ordersTable } from "@workspace/db/schema";
import { and, eq, inArray, lte } from "drizzle-orm";
import { orderBookRegistry } from "./order-book";
import { tradeEngine } from "./trade-engine";
import { marketRegistry } from "./market-registry";
import { eventBus } from "./event-bus";
import { logger } from "../lib/logger";

class GtdExpiryScheduler {
  private timer: ReturnType<typeof setInterval> | null = null;

  start(intervalMs = 30_000): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      this.expireGtdOrders().catch(err => logger.error({ err }, "GTD expiry scan failed"));
    }, intervalMs);
    logger.info({ intervalMs }, "GTD expiry scheduler started");
  }

  stop(): void {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }

  async expireGtdOrders(): Promise<number> {
    const now = new Date();

    const expired = await db.select({
      id: ordersTable.id,
      userId: ordersTable.userId,
      symbol: ordersTable.symbol,
      side: ordersTable.side,
      remainingQty: ordersTable.quantity,
      executedQty: ordersTable.executedQty,
      price: ordersTable.price,
    })
      .from(ordersTable)
      .where(and(
        eq(ordersTable.timeInForce, "GTD"),
        inArray(ordersTable.status, ["open", "partially_filled"]),
        lte(ordersTable.expiresAt, now),
      ));

    if (expired.length === 0) return 0;

    for (const o of expired) {
      const book = orderBookRegistry.get(o.symbol);
      if (book) book.removeOrder(o.id);

      const market = marketRegistry.get(o.symbol);
      if (market) {
        const remaining = parseFloat(o.remainingQty) - parseFloat(o.executedQty ?? "0");
        if (remaining > 0) {
          await tradeEngine.releaseBalanceById(o.id, o.userId, o.symbol, o.side as "buy" | "sell", remaining, o.price ?? "0", market).catch(() => {});
        }
      }

      await db.update(ordersTable)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(ordersTable.id, o.id));

      eventBus.emit("order:cancelled", {
        orderId: o.id, userId: o.userId, symbol: o.symbol, reason: "GTD: order expired",
      });
    }

    logger.info({ count: expired.length }, "GTD orders expired");
    return expired.length;
  }
}

export const gtdExpiryScheduler = new GtdExpiryScheduler();
