'use client';

import { useEffect } from 'react';
import { useStore } from '@/lib/store';

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { setWsConnected, setDeviceOnline, updateTelemetry } = useStore();

  useEffect(() => {
    let ws: WebSocket;
    let reconnectTimer: NodeJS.Timeout;

    const connect = () => {
      ws = new WebSocket('ws://localhost:3003/?role=dashboard');

      ws.onopen = () => {
        console.log('[SocketProvider] Connected to WS Server');
        setWsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'device_status') {
            setDeviceOnline(data.online);
          } else if (data.type === 'telemetry') {
            updateTelemetry(data);
          }
        } catch (e) {
          console.error('[SocketProvider] Parse error:', e);
        }
      };

      ws.onclose = () => {
        console.log('[SocketProvider] Disconnected from WS Server');
        setWsConnected(false);
        setDeviceOnline(false);
        // Auto-reconnect
        reconnectTimer = setTimeout(connect, 3000);
      };
      
      ws.onerror = (err) => {
        ws.close();
      };
    };

    connect();

    return () => {
      clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [setWsConnected, setDeviceOnline, updateTelemetry]);

  return <>{children}</>;
}
