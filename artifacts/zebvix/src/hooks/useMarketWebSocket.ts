import { useEffect, useRef, useCallback, useState } from "react";

export interface LiveTicker {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
  priceChange: string;
  highPrice: string;
  lowPrice: string;
  volume: string;
  quoteVolume: string;
  openPrice: string;
  bidPrice?: string;
  askPrice?: string;
  vwap?: string;
  tradeCount?: number;
}

export function useMarketWebSocket() {
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [tickers, setTickers] = useState<Map<string, LiveTicker>>(new Map());
  const [connected, setConnected] = useState(false);

  const connect = useCallback(() => {
    if (
      ws.current?.readyState === WebSocket.CONNECTING ||
      ws.current?.readyState === WebSocket.OPEN
    ) return;

    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const host = window.location.host;
    const url = `${protocol}://${host}/ws`;

    try {
      const socket = new WebSocket(url);
      ws.current = socket;

      socket.onopen = () => {
        setConnected(true);
        socket.send(JSON.stringify({ type: "subscribe", channels: ["market"] }));
        pingTimer.current = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: "ping" }));
          }
        }, 25_000);
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string);

          if (msg.type === "ticker" && msg.data?.symbol) {
            setTickers((prev) => {
              const next = new Map(prev);
              next.set(msg.data.symbol, msg.data as LiveTicker);
              return next;
            });
          } else if (msg.type === "snapshot" && Array.isArray(msg.data?.tickers)) {
            const map = new Map<string, LiveTicker>();
            for (const t of msg.data.tickers as LiveTicker[]) {
              map.set(t.symbol, t);
            }
            setTickers(map);
          }
        } catch {
          // ignore parse errors
        }
      };

      socket.onerror = () => {
        setConnected(false);
      };

      socket.onclose = () => {
        setConnected(false);
        if (pingTimer.current) clearInterval(pingTimer.current);
        reconnectTimer.current = setTimeout(connect, 3_000);
      };
    } catch {
      reconnectTimer.current = setTimeout(connect, 3_000);
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (pingTimer.current) clearInterval(pingTimer.current);
      ws.current?.close();
    };
  }, [connect]);

  const tickerArray = Array.from(tickers.values());

  return { tickers, tickerArray, connected };
}
