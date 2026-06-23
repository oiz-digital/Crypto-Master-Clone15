import { WebSocketServer, WebSocket } from "ws";
import { IncomingMessage, Server } from "http";
import { randomUUID } from "crypto";
import { verifyWsToken } from "./ws-auth";
import { WsClientSession, parseChannel } from "./ws-session";
import type { WsInbound } from "./ws-types";
import { eventBus } from "../engine/event-bus";
import { orderBookRegistry } from "../engine/order-book";
import { marketEngine } from "../engine/market-engine";
import { settingsCache } from "../lib/settings-cache";
import { logger } from "../lib/logger";

class WsGateway {
  private wss: WebSocketServer | null = null;
  private sessions: Map<string, WsClientSession> = new Map();
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private connectionCount = 0;
  private globalSeq = 0;

  attach(server: Server): void {
    this.wss = new WebSocketServer({ server, path: "/ws" });

    this.wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
      this.handleConnection(ws, req);
    });

    this.wss.on("error", (err) => {
      logger.error({ err }, "WebSocket server error");
    });

    this.startHeartbeat();
    this.wireEventBus();

    logger.info("WebSocket gateway attached at /ws");
  }

  // Max concurrent WS connections per user (prevents resource exhaustion)
  private static readonly MAX_CONNECTIONS_PER_USER = 10;
  private static readonly MAX_TOTAL_CONNECTIONS = 10_000;

  private handleConnection(ws: WebSocket, req: IncomingMessage): void {
    // Global connection cap
    if (this.connectionCount >= WsGateway.MAX_TOTAL_CONNECTIONS) {
      ws.close(1008, "Server capacity reached");
      logger.warn({ total: this.connectionCount }, "WS connection rejected: global cap reached");
      return;
    }

    const sessionId = randomUUID();
    const session = new WsClientSession(ws, sessionId);

    // Try authenticating via query param token
    const url = new URL(req.url ?? "/", "http://localhost");
    const token = url.searchParams.get("token");
    if (token) {
      const claims = verifyWsToken(token);
      if (claims) {
        // Per-user connection cap
        const userConnections = [...this.sessions.values()].filter(
          s => s.userId === claims.userId
        ).length;
        if (userConnections >= WsGateway.MAX_CONNECTIONS_PER_USER) {
          ws.close(1008, "Too many connections for this user");
          logger.warn({ userId: claims.userId, count: userConnections }, "WS rejected: per-user cap");
          return;
        }
        session.auth(claims);
      }
    }

    this.sessions.set(sessionId, session);
    this.connectionCount++;

    logger.info(
      { sessionId, userId: session.userId, ip: req.socket.remoteAddress },
      "WebSocket connected",
    );

    // Send welcome with sequence
    session.send({
      type: "heartbeat",
      data: {
        message: "Connected to Zebvix Exchange WebSocket",
        sessionId,
        authenticated: session.isAuthenticated,
        seq: ++this.globalSeq,
        ts: Date.now(),
      },
    });

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as WsInbound;
        this.handleMessage(session, msg);
      } catch {
        session.sendError("PARSE_ERROR", "Invalid JSON message");
      }
    });

    ws.on("pong", () => {
      session.lastPongAt = Date.now();
    });

    ws.on("close", () => {
      this.sessions.delete(sessionId);
      this.connectionCount--;
      logger.info({ sessionId, userId: session.userId }, "WebSocket disconnected");
    });

    ws.on("error", (err) => {
      logger.error({ err, sessionId }, "WebSocket client error");
      this.sessions.delete(sessionId);
      this.connectionCount--;
    });
  }

  private handleMessage(session: WsClientSession, msg: WsInbound): void {
    switch (msg.type) {
      case "ping":
        session.lastPongAt = Date.now();
        session.send({ type: "pong", id: msg.id, data: { ts: Date.now(), seq: this.globalSeq } });
        break;

      case "auth": {
        if (!msg.token) { session.sendError("INVALID_TOKEN", "token required", msg.id); return; }
        const claims = verifyWsToken(msg.token);
        if (!claims) { session.sendError("INVALID_TOKEN", "Invalid or expired token", msg.id); return; }
        session.auth(claims);
        session.send({ type: "auth_ok", id: msg.id, data: { userId: claims.userId, role: claims.role } });
        break;
      }

      case "subscribe": {
        if (!msg.channels?.length) { session.sendError("INVALID_PARAMS", "channels required", msg.id); return; }
        // Admin channel requires admin role
        const filteredChannels = msg.channels.filter(ch => {
          if (ch === "admin") return session.isAdmin;
          return true;
        });
        const added = session.subscribe(filteredChannels);
        session.send({ type: "subscribed", id: msg.id, channels: added });
        for (const ch of added) {
          this.sendSnapshot(session, ch);
        }
        break;
      }

      case "unsubscribe": {
        if (!msg.channels?.length) { session.sendError("INVALID_PARAMS", "channels required", msg.id); return; }
        const removed = session.unsubscribe(msg.channels);
        session.send({ type: "unsubscribed", id: msg.id, channels: removed });
        break;
      }

      case "request_snapshot": {
        if (!msg.symbol) { session.sendError("INVALID_PARAMS", "symbol required", msg.id); return; }
        const book = orderBookRegistry.get(msg.symbol);
        if (!book) { session.sendError("NOT_FOUND", `No order book for ${msg.symbol}`, msg.id); return; }
        const snapshot = book.getSnapshot(100, 100);
        session.send({ type: "snapshot", id: msg.id, data: snapshot });
        break;
      }

      default:
        session.sendError("UNKNOWN_TYPE", `Unknown message type: ${(msg as any).type}`, msg.id);
    }
  }

  private sendSnapshot(session: WsClientSession, channel: string): void {
    const parsed = parseChannel(channel);
    if (!parsed) return;

    switch (parsed.type) {
      case "ticker": {
        if (!parsed.symbol) return;
        const ticker = marketEngine.getTicker(parsed.symbol);
        if (ticker) session.send({ type: "ticker", data: ticker });
        break;
      }
      case "depth": {
        if (!parsed.symbol) return;
        const book = orderBookRegistry.get(parsed.symbol);
        if (!book) return;
        const snapshot = book.getSnapshot(parsed.levels ?? 20, parsed.levels ?? 20);
        session.send({ type: "snapshot", data: snapshot });
        break;
      }
      case "market": {
        const tickers = marketEngine.getAllTickers();
        session.send({ type: "snapshot", data: { tickers } });
        break;
      }
    }
  }

  private wireEventBus(): void {
    // Trade executed → broadcast trade + ticker + depth delta
    eventBus.on("trade:executed", (trade) => {
      const tradeMsg = {
        id: trade.tradeId,
        symbol: trade.symbol,
        price: trade.price,
        quantity: trade.quantity,
        takerSide: trade.takerSide,
        makerSide: trade.makerSide,
        executionId: trade.executionId,
        executedAt: trade.executedAt,
        seq: trade.sequenceId,
      };

      for (const session of this.sessions.values()) {
        if (session.isSubscribedTo("trade", trade.symbol)) {
          session.send({ type: "trade", data: tradeMsg });
        }
        // Private order updates for maker and taker
        if (session.isAuthenticated && session.subscriptions.has("orders")) {
          if (session.userId === trade.makerUserId || session.userId === trade.takerUserId) {
            session.send({ type: "order", data: tradeMsg });
          }
        }
        // Admin channel: all trades
        if (session.isAdmin && session.subscriptions.has("admin")) {
          session.send({ type: "admin_trade", data: tradeMsg });
        }
      }
    });

    // Ticker updated → broadcast
    eventBus.on("ticker:updated", (ticker) => {
      for (const session of this.sessions.values()) {
        if (session.isSubscribedTo("ticker", ticker.symbol)) {
          session.send({ type: "ticker", data: ticker });
        }
        if (session.isSubscribedTo("market")) {
          session.send({ type: "ticker", data: ticker });
        }
      }
    });

    // Order book delta → broadcast depth updates
    eventBus.on("orderbook:delta", (delta) => {
      for (const session of this.sessions.values()) {
        if (session.isSubscribedTo("depth", delta.symbol)) {
          const levels = session.getDepthLevels(delta.symbol);
          const book = orderBookRegistry.get(delta.symbol);
          if (book) {
            session.send({
              type: "delta",
              data: { ...delta, ...book.getDepth(levels) },
            });
          }
        }
      }
    });

    // Order cancelled/updated → notify owner
    eventBus.on("order:cancelled", (evt) => {
      for (const session of this.sessions.values()) {
        if (session.isAuthenticated && session.userId === evt.userId && session.subscriptions.has("orders")) {
          session.send({ type: "order", data: { ...evt, status: "cancelled" } });
        }
        if (session.isAdmin && session.subscriptions.has("admin")) {
          session.send({ type: "admin_order", data: { ...evt, status: "cancelled" } });
        }
      }
    });

    // Wallet updated → notify owner
    eventBus.on("wallet:updated", (evt) => {
      for (const session of this.sessions.values()) {
        if (session.isAuthenticated && session.userId === evt.userId) {
          if (session.subscriptions.has("portfolio") || session.isSubscribedTo("wallet", evt.coin)) {
            session.send({ type: "wallet", data: evt });
          }
        }
      }
    });

    // Futures position liquidated → notify user + admin
    eventBus.on("futures:liquidated", (evt) => {
      const pnlNum = parseFloat(evt.lossAmount);
      const pnlStr = pnlNum >= 0 ? `+${pnlNum.toFixed(4)}` : pnlNum.toFixed(4);
      // User alert
      this.broadcastToUser(evt.userId, {
        type: "liquidation",
        data: {
          positionId: evt.positionId,
          symbol: evt.symbol,
          side: evt.side,
          size: evt.size,
          entryPrice: evt.entryPrice,
          liquidationPrice: evt.liquidationPrice,
          markPrice: evt.markPrice,
          lossAmount: evt.lossAmount,
          pnlStr,
          ts: evt.ts,
        },
      });
      // Notification channel (bell icon in UI)
      this.broadcastToUser(evt.userId, {
        type: "notification",
        data: {
          id: `liq-${evt.positionId}`,
          title: "Position Liquidated",
          body: `Your ${evt.side.toUpperCase()} ${evt.symbol} position was liquidated at $${parseFloat(evt.markPrice).toFixed(2)}. PnL: ${pnlStr} USDT`,
          type: "liquidation",
          severity: "critical",
          ts: evt.ts,
        },
      });
      // Admin monitoring
      this.broadcastAdmin({
        type: "engine_event",
        data: {
          event: "futures_liquidated",
          positionId: evt.positionId,
          userId: evt.userId,
          symbol: evt.symbol,
          side: evt.side,
          markPrice: evt.markPrice,
          liquidationPrice: evt.liquidationPrice,
          lossAmount: evt.lossAmount,
          ts: evt.ts,
        },
      });
    });

    // Market halted → broadcast to all + admin channel
    eventBus.on("market:halted", (evt) => {
      const msg = { type: "market_status" as const, data: { symbol: evt.symbol, status: "halted", reason: evt.reason } };
      this.broadcast(msg);
      this.broadcastAdmin({ type: "engine_event", data: { event: "market_halted", ...evt, ts: Date.now() } });
    });

    eventBus.on("market:resumed", (evt) => {
      const msg = { type: "market_status" as const, data: { symbol: evt.symbol, status: "trading" } };
      this.broadcast(msg);
      this.broadcastAdmin({ type: "engine_event", data: { event: "market_resumed", ...evt, ts: Date.now() } });
    });
  }

  private async startHeartbeat(): Promise<void> {
    let intervalMs = 30_000;
    try {
      const settings = await settingsCache.get();
      const wsConfig = settings.wsConfig as any;
      if (wsConfig?.heartbeatIntervalMs && wsConfig.heartbeatIntervalMs > 5000) {
        intervalMs = wsConfig.heartbeatIntervalMs;
      }
    } catch { /* use default */ }

    this.heartbeatInterval = setInterval(() => {
      const now = Date.now();
      const seq = ++this.globalSeq;
      for (const [id, session] of this.sessions) {
        if (!session.isAlive()) {
          session.ws.terminate();
          this.sessions.delete(id);
          this.connectionCount--;
          continue;
        }
        if (session.ws.readyState === WebSocket.OPEN) {
          session.ws.ping();
          session.lastPingAt = now;
          session.send({ type: "heartbeat", data: { ts: now, seq, connections: this.connectionCount } });
        }
      }
    }, intervalMs);
  }

  broadcast(msg: Omit<import("./ws-types").WsOutbound, "seq" | "ts">): void {
    for (const session of this.sessions.values()) {
      session.send(msg);
    }
  }

  broadcastToUser(userId: string, msg: Omit<import("./ws-types").WsOutbound, "seq" | "ts">): void {
    for (const session of this.sessions.values()) {
      if (session.userId === userId) session.send(msg);
    }
  }

  broadcastAdmin(msg: Omit<import("./ws-types").WsOutbound, "seq" | "ts">): void {
    for (const session of this.sessions.values()) {
      if (session.isAdmin && session.subscriptions.has("admin")) {
        session.send(msg);
      }
    }
  }

  getStats() {
    let adminSessions = 0;
    let authenticatedSessions = 0;
    const channelCounts: Record<string, number> = {};

    for (const session of this.sessions.values()) {
      if (session.isAuthenticated) authenticatedSessions++;
      if (session.isAdmin) adminSessions++;
      for (const ch of session.subscriptions) {
        channelCounts[ch] = (channelCounts[ch] ?? 0) + 1;
      }
    }

    return {
      wsConnections: this.connectionCount,
      sessions: this.sessions.size,
      authenticatedSessions,
      adminSessions,
      channelCounts,
    };
  }

  stop(): void {
    if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
    this.wss?.close();
  }
}

export const wsGateway = new WsGateway();
