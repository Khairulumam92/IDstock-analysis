import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { authenticateSocket } from '../middleware/socketAuth.middleware.js';
import { stockDataService } from './stockData.service.js';
import { logger } from '../middleware/requestLogger.js';

export class WebSocketService {
  private io: SocketIOServer | null = null;
  private subscribedStocks: Map<string, Set<string>> = new Map(); // stockCode -> Set of socketIds
  private socketUsers: Map<string, string> = new Map(); // socketId -> userId

  initialize(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        methods: ['GET', 'POST'],
        credentials: true,
      },
      path: '/socket.io',
    });

    this.io.use(authenticateSocket);

    this.io.on('connection', (socket: Socket) => {
      const userId = (socket as any).userId;
      this.socketUsers.set(socket.id, userId || 'anonymous');
      
      logger.info(`[WebSocket] Client connected: ${socket.id} (User: ${userId || 'anonymous'})`);

      // Subscribe to stock updates
      socket.on('subscribe:stock', async (stockCode: string) => {
        const normalizedCode = stockCode.toUpperCase();
        
        if (!this.subscribedStocks.has(normalizedCode)) {
          this.subscribedStocks.set(normalizedCode, new Set());
        }
        
        this.subscribedStocks.get(normalizedCode)!.add(socket.id);
        socket.join(`stock:${normalizedCode}`);
        
        logger.info(`[WebSocket] Socket ${socket.id} subscribed to ${normalizedCode}`);
        
        // Send initial price
        const price = await stockDataService.getStockPrice(normalizedCode);
        if (price) {
          socket.emit('stock:update', {
            code: normalizedCode,
            price: price.price,
            change: price.change,
            changePercent: price.changePercent,
            volume: price.volume,
            timestamp: price.timestamp,
          });
        }
      });

      // Unsubscribe from stock updates
      socket.on('unsubscribe:stock', (stockCode: string) => {
        const normalizedCode = stockCode.toUpperCase();
        const subscribers = this.subscribedStocks.get(normalizedCode);
        
        if (subscribers) {
          subscribers.delete(socket.id);
          if (subscribers.size === 0) {
            this.subscribedStocks.delete(normalizedCode);
          }
        }
        
        socket.leave(`stock:${normalizedCode}`);
        logger.info(`[WebSocket] Socket ${socket.id} unsubscribed from ${normalizedCode}`);
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        logger.info(`[WebSocket] Client disconnected: ${socket.id}`);
        
        // Remove from all subscriptions
        this.subscribedStocks.forEach((subscribers, stockCode) => {
          subscribers.delete(socket.id);
          if (subscribers.size === 0) {
            this.subscribedStocks.delete(stockCode);
          }
        });
        
        this.socketUsers.delete(socket.id);
      });
    });

    // Start price update interval
    this.startPriceUpdateInterval();

    logger.info('[WebSocket] WebSocket service initialized');
  }

  private startPriceUpdateInterval() {
    // Update prices every 5 seconds for subscribed stocks
    setInterval(async () => {
      if (!this.io) return;

      const stocksToUpdate = Array.from(this.subscribedStocks.keys());
      
      if (stocksToUpdate.length === 0) return;

      // Fetch prices for all subscribed stocks
      const prices = await stockDataService.getMultipleStockPrices(stocksToUpdate);

      // Broadcast updates to subscribed clients
      prices.forEach((price) => {
        this.io!.to(`stock:${price.code}`).emit('stock:update', {
          code: price.code,
          price: price.price,
          change: price.change,
          changePercent: price.changePercent,
          volume: price.volume,
          high: price.high,
          low: price.low,
          open: price.open,
          timestamp: price.timestamp,
        });
      });
    }, 5000); // Update every 5 seconds
  }

  // Broadcast custom event to specific room
  broadcastToStock(stockCode: string, event: string, data: any) {
    if (!this.io) return;
    this.io.to(`stock:${stockCode.toUpperCase()}`).emit(event, data);
  }

  // Broadcast to all connected clients
  broadcast(event: string, data: any) {
    if (!this.io) return;
    this.io.emit(event, data);
  }

  // Get connected clients count
  getConnectedCount(): number {
    if (!this.io) return 0;
    return this.io.sockets.sockets.size;
  }
}

export const webSocketService = new WebSocketService();