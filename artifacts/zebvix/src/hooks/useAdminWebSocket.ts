import { useEffect, useRef, useCallback, useState } from "react";

export interface AdminWsStats {
  wsConnections: number;
  tps: number;
  ops: number;
  latencyMs: number;
}

export interface AdminWsEvent {
  type: string;
  data: any;
  ts: number;
}

export function useAdminWebSocket() {
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [connected, setConnected] = useState(false);
  const [stats, setStats] = useState<AdminWsStats>({ wsConnections: 0, tps: 0, ops: 0, latencyMs: 0 });
  const [recentEvents, setRecentEvents] = useState<AdminWsEvent[]>([]);
  const [systemAlerts, setSystemAlerts] = useState<AdminWsEvent[]>([]);
  const pingRef = useRef<number>(0);

  const pushEvent = (event: AdminWsEvent) => {
    setRecentEvents(prev => [event, ...prev].slice(0, 50));
  };

  const connect = useCallback(() => {
    if (
      ws.current?.readyState === WebSocket.CONNECTING ||
      ws.current?.readyState === WebSocket.OPEN
    ) return;

    const token = localStorage.getItem("accessToken");
    if (!token) return;

    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const host = window.location.host;
    const url = `${protocol}://${host}/ws?token=${token}`;

    try {
      const socket = new WebSocket(url);
      ws.current = socket;

      socket.onopen = () => {
        setConnected(true);
        socket.send(JSON.stringify({ type: "subscribe", channels: ["admin", "market"] }));
        pingTimer.current = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            pingRef.current = Date.now();
            socket.send(JSON.stringify({ type: "ping" }));
          }
        }, 10_000);
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string);

          switch (msg.type) {
            case "pong":
              if (pingRef.current > 0) {
                setStats(prev => ({ ...prev, latencyMs: Date.now() - pingRef.current }));
                pingRef.current = 0;
              }
              break;

            case "heartbeat":
              if (msg.data?.connections !== undefined) {
                setStats(prev => ({ ...prev, wsConnections: msg.data.connections }));
              }
              break;

            case "engine_event":
              pushEvent({ type: msg.type, data: msg.data, ts: msg.ts ?? Date.now() });
              if (msg.data?.ordersPerSec !== undefined) {
                setStats(prev => ({ ...prev, ops: msg.data.ordersPerSec }));
              }
              if (msg.data?.tradesPerSec !== undefined) {
                setStats(prev => ({ ...prev, tps: msg.data.tradesPerSec }));
              }
              break;

            case "admin_trade":
              pushEvent({ type: "trade", data: msg.data, ts: msg.ts ?? Date.now() });
              break;

            case "admin_order":
              pushEvent({ type: "order", data: msg.data, ts: msg.ts ?? Date.now() });
              break;

            case "system_alert":
              setSystemAlerts(prev => [
                { type: "alert", data: msg.data, ts: msg.ts ?? Date.now() },
                ...prev,
              ].slice(0, 20));
              break;

            case "admin_broadcast":
              pushEvent({ type: "broadcast", data: msg.data, ts: msg.ts ?? Date.now() });
              break;

            case "market_status":
              pushEvent({ type: "market_status", data: msg.data, ts: msg.ts ?? Date.now() });
              break;
          }
        } catch {
          // ignore
        }
      };

      socket.onerror = () => setConnected(false);

      socket.onclose = () => {
        setConnected(false);
        if (pingTimer.current) clearInterval(pingTimer.current);
        reconnectTimer.current = setTimeout(connect, 5_000);
      };
    } catch {
      reconnectTimer.current = setTimeout(connect, 5_000);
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

  return { connected, stats, recentEvents, systemAlerts };
}
