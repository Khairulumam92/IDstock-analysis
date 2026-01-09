import { io, Socket } from 'socket.io-client';
import { StockPrice } from '@/types';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3000';

class WebSocketClient {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect(token?: string): Socket {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io(WS_URL, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      auth: {
        token: token || localStorage.getItem('accessToken') || undefined,
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: this.maxReconnectAttempts,
    });

    this.socket.on('connect', () => {
      console.log('[WebSocket] Connected');
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[WebSocket] Disconnected:', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.error('[WebSocket] Connection error:', error);
      this.reconnectAttempts++;
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('[WebSocket] Max reconnection attempts reached');
      }
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  subscribeToStock(stockCode: string, callback: (data: Partial<StockPrice>) => void) {
    if (!this.socket) {
      this.connect();
    }

    if (this.socket) {
      this.socket.emit('subscribe:stock', stockCode.toUpperCase());
      this.socket.on('stock:update', (data) => {
        if (data.code === stockCode.toUpperCase()) {
          callback(data);
        }
      });
    }
  }

  unsubscribeFromStock(stockCode: string) {
    if (this.socket) {
      this.socket.emit('unsubscribe:stock', stockCode.toUpperCase());
      this.socket.off('stock:update');
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export const wsClient = new WebSocketClient();
export default wsClient;