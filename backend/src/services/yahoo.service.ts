import axios, { AxiosInstance } from 'axios';
import { StockPrice, StockPriceHistory } from '../types/stock.types.js';
import { cacheService, CacheService } from './cache.service.js';

export class YahooFinanceService {
  private api: AxiosInstance;
  private apiKey: string;
  private apiUrl: string;
  private cache: CacheService;

  constructor() {
    this.apiKey = process.env.YAHOO_FINANCE_API_KEY || 'placeholder';
    this.apiUrl = process.env.YAHOO_FINANCE_API_URL || 'https://yahoo-finance-api.example.com';
    this.cache = cacheService;

    this.api = axios.create({
      baseURL: this.apiUrl,
      timeout: 10000,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  async getStockPrice(code: string): Promise<StockPrice | null> {
    // Check cache first
    const cacheKey = `yahoo:${CacheService.getStockPriceKey(code)}`;
    const cached = await this.cache.get<StockPrice>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      // TODO: Implement actual Yahoo Finance API call when API key is available
      console.log(`[Yahoo Finance Service] Fetching stock price for ${code} (placeholder)`);
      
      // Placeholder - Yahoo Finance typically uses different symbol format for Indonesian stocks
      // Example: BBCA.JK for Bank BCA
      const symbol = `${code}.JK`;
      
      // Placeholder data
      const price: StockPrice = {
        code: code.toUpperCase(),
        name: `Stock ${code}`,
        price: 1000,
        change: 10,
        changePercent: 1,
        volume: 1000000,
        value: 1000000000,
        high: 1050,
        low: 950,
        open: 990,
        prevClose: 990,
        timestamp: new Date(),
      };

      // Cache for 1 minute
      await this.cache.set(cacheKey, price, 60);
      return price;
    } catch (error: any) {
      console.error(`[Yahoo Finance Service] Error fetching stock price for ${code}:`, error.message);
      return null;
    }
  }

  async getStockHistory(
    code: string,
    period: string = '1m',
    interval: string = '1d'
  ): Promise<StockPriceHistory[]> {
    const cacheKey = `yahoo:${CacheService.getStockHistoryKey(code, `${period}-${interval}`)}`;
    const cached = await this.cache.get<StockPriceHistory[]>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      // TODO: Implement actual Yahoo Finance API call when API key is available
      console.log(`[Yahoo Finance Service] Fetching history for ${code} (placeholder)`);
      
      const history: StockPriceHistory[] = [];
      // Similar placeholder implementation as IDX service
      
      // Cache for 5 minutes
      await this.cache.set(cacheKey, history, 300);
      return history;
    } catch (error: any) {
      console.error(`[Yahoo Finance Service] Error fetching history for ${code}:`, error.message);
      return [];
    }
  }
}

export const yahooFinanceService = new YahooFinanceService();