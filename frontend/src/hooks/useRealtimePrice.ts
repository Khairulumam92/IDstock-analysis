import { useEffect, useState } from 'react';
import { StockPrice } from '@/types';
import wsClient from '@/services/websocket';
import { useAuth } from '@/contexts/AuthContext';

export const useRealtimePrice = (stockCode: string) => {
  const { isAuthenticated } = useAuth();
  const [price, setPrice] = useState<Partial<StockPrice> | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!stockCode) return;

    // Connect WebSocket
    const socket = wsClient.connect(
      isAuthenticated ? localStorage.getItem('accessToken') || undefined : undefined
    );

    setConnected(socket.connected);

    // Subscribe to stock updates
    wsClient.subscribeToStock(stockCode, (data) => {
      setPrice((prev) => ({
        ...prev,
        ...data,
      }));
    });

    // Cleanup on unmount
    return () => {
      wsClient.unsubscribeFromStock(stockCode);
    };
  }, [stockCode, isAuthenticated]);

  return { price, connected };
};