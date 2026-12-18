'use client';

import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

function resolveEventsSocketUrl(): string {
  const rawBase =
    process.env.NEXT_PUBLIC_SOCKET_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, '') ||
    'http://localhost:3000';
  const normalized = rawBase.trim().replace(/\/+$/, '');
  return normalized.endsWith('/events') ? normalized : `${normalized}/events`;
}

export interface UseSocketOptions {
  enabled?: boolean;
}

export function useSocket(token?: string, options?: UseSocketOptions) {
  const enabled = options?.enabled ?? true;
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setSocket(null);
      setIsConnected(false);
      return;
    }

    const socketUrl = resolveEventsSocketUrl();
    const instance = io(socketUrl, {
      auth: token ? { token } : undefined,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 8000,
    });

    setSocket(instance);

    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);
    const handleConnectError = () => setIsConnected(false);

    instance.on('connect', handleConnect);
    instance.on('disconnect', handleDisconnect);
    instance.on('connect_error', handleConnectError);

    return () => {
      instance.off('connect', handleConnect);
      instance.off('disconnect', handleDisconnect);
      instance.off('connect_error', handleConnectError);
      instance.disconnect();
      setSocket(null);
      setIsConnected(false);
    };
  }, [token, enabled]);

  return { socket, isConnected };
}
