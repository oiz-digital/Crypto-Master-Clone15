import { useEffect, useRef, useCallback, useState } from "react";

interface WsTicker {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
  priceChange: string;
  highPrice: string;
  lowPrice: string;
  volume: string;
  quoteVolume: string;
  openPrice: string;
}

interface WsOrderBook {
  symbol: string;
  bids: [string, string][];
  asks: [string, string][];
  lastUpdateId: number;
}

interface WsTrade {
  id: string;
  symbol: string;
  price: string;
  quantity: string;
  side: "buy" | "sell";
  executedAt: string;
}

export interface LiquidationAlert {
  positionId: string;
  symbol: string;
  side: string;
  size: string;
  entryPrice: string;
  liquidationPrice: string;
  markPrice: string;
  lossAmount: string;
  pnlStr: string;
  ts: number;
}

export interface TradeWsData {
  ticker: WsTicker | null;
  orderBook: WsOrderBook | null;
  recentTrades: WsTrade[];
  connected: boolean;
  connecting: boolean;
  liquidationAlert: LiquidationAlert | null;
}

export function useTradeWebSocket(symbol: string): TradeWsData {
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [ticker, setTicker] = useState<WsTicker | null>(null);
  const [orderBook, setOrderBook] = useState<WsOrderBook | null>(null);
  const [recentTrades, setRecentTrades] = useState<WsTrade[]>([]);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [liquidationAlert, setLiquidationAlert] = useState<LiquidationAlert | null>(null);
  const symbolRef = useRef(symbol);
  symbolRef.current = symbol;

  const connect = useCallback(() => {
    if (ws.current?.readyState === WebSocket.CONNECTING || ws.current?.readyState === WebSocket.OPEN) return;

    setConnecting(true);
    const token = localStorage.getItem("accessToken");
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const host = window.location.host;
    const url = `${protocol}://${host}/ws${token ? `?token=${token}` : ""}`;

    try {
      const socket = new WebSocket(url);
      ws.current = socket;

      socket.onopen = () => {
        setConnected(true);
        setConnecting(false);
        const sym = symbolRef.current;
        socket.send(JSON.stringify({
          type: "subscribe",
          channels: [
            `ticker@${sym}`,
            `depth@${sym}@20`,
            `trade@${sym}`,
            "orders",
            "notification",
          ],
        }));
        heartbeatTimer.current = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: "ping" }));
          }
        }, 25_000);
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          switch (msg.type) {
            case "ticker":
              if (msg.data) setTicker(msg.data);
              break;
            case "orderbook":
              if (msg.data) setOrderBook(msg.data);
              break;
            case "delta":
              if (msg.data?.bids || msg.data?.asks) {
                setOrderBook((prev) => prev ? {
                  ...prev,
                  bids: msg.data.bids ?? prev.bids,
                  asks: msg.data.asks ?? prev.asks,
                  lastUpdateId: msg.data.lastUpdateId ?? prev.lastUpdateId,
                } : msg.data);
              }
              break;
            case "trade":
              if (msg.data) setRecentTrades((prev) => [msg.data, ...prev].slice(0, 50));
              break;
            case "trades":
              if (Array.isArray(msg.data)) setRecentTrades(msg.data.slice(0, 50));
              break;
            case "liquidation":
              if (msg.data) {
                setLiquidationAlert(msg.data as LiquidationAlert);
                // Auto-clear after 30s
                setTimeout(() => setLiquidationAlert(null), 30_000);
              }
              break;
            default:
              break;
          }
        } catch { /* ignore parse errors */ }
      };

      socket.onerror = () => { setConnected(false); setConnecting(false); };

      socket.onclose = () => {
        setConnected(false);
        setConnecting(false);
        if (heartbeatTimer.current) clearInterval(heartbeatTimer.current);
        reconnectTimer.current = setTimeout(connect, 3_000);
      };
    } catch {
      setConnecting(false);
      reconnectTimer.current = setTimeout(connect, 3_000);
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (heartbeatTimer.current) clearInterval(heartbeatTimer.current);
      ws.current?.close();
    };
  }, [connect]);

  useEffect(() => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      const prev = symbolRef.current;
      ws.current.send(JSON.stringify({
        type: "unsubscribe",
        channels: [`ticker@${prev}`, `depth@${prev}@20`, `trade@${prev}`],
      }));
      ws.current.send(JSON.stringify({
        type: "subscribe",
        channels: [`ticker@${symbol}`, `depth@${symbol}@20`, `trade@${symbol}`],
      }));
    }
    setTicker(null);
    setOrderBook(null);
    setRecentTrades([]);
  }, [symbol]);

  return { ticker, orderBook, recentTrades, connected, connecting, liquidationAlert };
}
