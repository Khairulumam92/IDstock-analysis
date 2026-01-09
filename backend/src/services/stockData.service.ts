import { StockPrice, StockPriceHistory, StockFundamental, MarketSummary, TopGainerLoser } from '../types/stock.types.js';
import { idxService } from './idx.service.js';
import { yahooFinanceService } from './yahoo.service.js';
import { fmpService } from './fmp.service.js';
import { cacheService, CacheService } from './cache.service.js';

export interface StockDataProvider {
  getStockPrice(code: string): Promise<StockPrice | null>;
  getStockHistory?(code: string, period?: string, interval?: string): Promise<StockPriceHistory[]>;
  getStockFundamental?(code: string): Promise<StockFundamental | null>;
}

export class StockDataService {
  private providers: StockDataProvider[];
  private cache: CacheService;

  constructor() {
    // Primary provider: IDX (Indonesian Stock Exchange)
    // Fallback providers: Yahoo Finance, Financial Modeling Prep
    this.providers = [idxService, yahooFinanceService];
    this.cache = cacheService;
  }

  async getStockPrice(code: string, useCache: boolean = true): Promise<StockPrice | null> {
    const normalizedCode = code.toUpperCase();
    
    if (useCache) {
      const cacheKey = CacheService.getStockPriceKey(normalizedCode);
      const cached = await this.cache.get<StockPrice>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    // Try each provider until one succeeds
    for (const provider of this.providers) {
      try {
        const price = await provider.getStockPrice(normalizedCode);
        if (price) {
          // Cache the result
          await this.cache.set(CacheService.getStockPriceKey(normalizedCode), price, 60);
          return price;
        }
      } catch (error: any) {
        console.error(`[Stock Data Service] Provider error for ${normalizedCode}:`, error.message);
        continue;
      }
    }

    return null;
  }

  async getStockHistory(
    code: string,
    period: string = '1m',
    interval: string = '1d',
    useCache: boolean = true
  ): Promise<StockPriceHistory[]> {
    const normalizedCode = code.toUpperCase();
    
    if (useCache) {
      const cacheKey = CacheService.getStockHistoryKey(normalizedCode, `${period}-${interval}`);
      const cached = await this.cache.get<StockPriceHistory[]>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    // Try IDX service first (primary for Indonesian stocks)
    try {
      const history = await idxService.getStockHistory(normalizedCode, period, interval);
      if (history && history.length > 0) {
        await this.cache.set(
          CacheService.getStockHistoryKey(normalizedCode, `${period}-${interval}`),
          history,
          300
        );
        return history;
      }
    } catch (error: any) {
      console.error(`[Stock Data Service] Error fetching history for ${normalizedCode}:`, error.message);
    }

    // Try Yahoo Finance as fallback
    if (yahooFinanceService.getStockHistory) {
      try {
        const history = await yahooFinanceService.getStockHistory(normalizedCode, period, interval);
        if (history && history.length > 0) {
          return history;
        }
      } catch (error: any) {
        console.error(`[Stock Data Service] Yahoo Finance fallback error:`, error.message);
      }
    }

    return [];
  }

  async getStockFundamental(code: string, useCache: boolean = true): Promise<StockFundamental | null> {
    const normalizedCode = code.toUpperCase();
    
    if (useCache) {
      const cacheKey = CacheService.getStockFundamentalKey(normalizedCode);
      const cached = await this.cache.get<StockFundamental>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    // Try FMP service first (better for fundamentals)
    if (fmpService.getStockFundamental) {
      try {
        const fundamental = await fmpService.getStockFundamental(normalizedCode);
        if (fundamental) {
          await this.cache.set(
            CacheService.getStockFundamentalKey(normalizedCode),
            fundamental,
            3600
          );
          return fundamental;
        }
      } catch (error: any) {
        console.error(`[Stock Data Service] FMP error for ${normalizedCode}:`, error.message);
      }
    }

    // Fallback to IDX service
    try {
      const fundamental = await idxService.getStockFundamental(normalizedCode);
      if (fundamental) {
        return fundamental;
      }
    } catch (error: any) {
      console.error(`[Stock Data Service] IDX fundamental error:`, error.message);
    }

    return null;
  }

  async getMarketSummary(): Promise<MarketSummary | null> {
    try {
      return await idxService.getMarketSummary();
    } catch (error: any) {
      console.error('[Stock Data Service] Error fetching market summary:', error.message);
      return null;
    }
  }

  async getTopGainers(): Promise<TopGainerLoser[]> {
    try {
      return await idxService.getTopGainers();
    } catch (error: any) {
      console.error('[Stock Data Service] Error fetching top gainers:', error.message);
      return [];
    }
  }

  async getTopLosers(): Promise<TopGainerLoser[]> {
    try {
      return await idxService.getTopLosers();
    } catch (error: any) {
      console.error('[Stock Data Service] Error fetching top losers:', error.message);
      return [];
    }
  }

  async getMultipleStockPrices(codes: string[]): Promise<StockPrice[]> {
    const prices: StockPrice[] = [];
    
    // Fetch prices concurrently but with rate limiting consideration
    const promises = codes.map(code => this.getStockPrice(code));
    const results = await Promise.allSettled(promises);
    
    results.forEach((result, index) => {
      if (result.status === 'fulfilled' && result.value) {
        prices.push(result.value);
      }
    });
    
    return prices;
  }

  // Utility method to refresh cache for a stock
  async refreshStockData(code: string): Promise<void> {
    const normalizedCode = code.toUpperCase();
    
    // Clear cache
    await this.cache.delete(CacheService.getStockPriceKey(normalizedCode));
    await this.cache.deletePattern(`stock:history:${normalizedCode}:*`);
    await this.cache.delete(CacheService.getStockFundamentalKey(normalizedCode));
    
    // Fetch fresh data
    await Promise.all([
      this.getStockPrice(normalizedCode, false),
      this.getStockFundamental(normalizedCode, false),
    ]);
  }
}

export const stockDataService = new StockDataService();