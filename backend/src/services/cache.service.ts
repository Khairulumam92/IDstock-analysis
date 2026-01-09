import { getRedisClient } from '../config/redis.js';

export class CacheService {
  private client = null as any;

  private async getClient() {
    if (!this.client) {
      this.client = await getRedisClient();
    }
    return this.client;
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const client = await this.getClient();
      const value = await client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    try {
      const client = await this.getClient();
      const serialized = JSON.stringify(value);
      
      if (ttlSeconds) {
        await client.setEx(key, ttlSeconds, serialized);
      } else {
        await client.set(key, serialized);
      }
    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const client = await this.getClient();
      await client.del(key);
    } catch (error) {
      console.error('Cache delete error:', error);
    }
  }

  async deletePattern(pattern: string): Promise<void> {
    try {
      const client = await this.getClient();
      const keys = await client.keys(pattern);
      if (keys.length > 0) {
        await client.del(keys);
      }
    } catch (error) {
      console.error('Cache delete pattern error:', error);
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const client = await this.getClient();
      const result = await client.exists(key);
      return result === 1;
    } catch (error) {
      console.error('Cache exists error:', error);
      return false;
    }
  }

  // Cache keys
  static getStockPriceKey(code: string): string {
    return `stock:price:${code}`;
  }

  static getStockHistoryKey(code: string, period: string): string {
    return `stock:history:${code}:${period}`;
  }

  static getStockFundamentalKey(code: string): string {
    return `stock:fundamental:${code}`;
  }

  static getMarketSummaryKey(): string {
    return 'market:summary';
  }

  static getTopGainersKey(): string {
    return 'market:top_gainers';
  }

  static getTopLosersKey(): string {
    return 'market:top_losers';
  }

  static getAnalysisKey(stockCode: string, type: string): string {
    return `analysis:${stockCode}:${type}`;
  }
}

export const cacheService = new CacheService();