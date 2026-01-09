import axios, { AxiosInstance } from 'axios';
import { StockPrice, StockPriceHistory, StockFundamental, MarketSummary, TopGainerLoser } from '../types/stock.types.js';
import { cacheService, CacheService } from './cache.service.js';
import { mockStockDataService } from './mockStockData.service.js';

export class IDXService {
  private api: AxiosInstance;
  private apiKey: string;
  private apiUrl: string;
  private cache: CacheService;

  constructor() {
    this.apiKey = process.env.IDX_API_KEY || 'placeholder';
    this.apiUrl = process.env.IDX_API_URL || 'https://api.idx.co.id';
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
    const cacheKey = CacheService.getStockPriceKey(code);
    const cached = await this.cache.get<StockPrice>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      // Use mock data if API key is placeholder
      if (this.apiKey === 'placeholder') {
        console.log(`[IDX Service] Using mock data for ${code}`);
        const price = mockStockDataService.generateStockPrice(code);
        await this.cache.set(cacheKey, price, 60);
        return price;
      }

      // TODO: Implement actual IDX API call when API key is available
      // const response = await this.api.get(`/stocks/${code}/price`);
      // return this.mapToStockPrice(response.data);
      
      // Fallback to mock data
      const price = mockStockDataService.generateStockPrice(code);
      await this.cache.set(cacheKey, price, 60);
      return price;
    } catch (error: any) {
      console.error(`[IDX Service] Error fetching stock price for ${code}:`, error.message);
      return null;
    }
  }

  async getStockHistory(
    code: string,
    period: string = '1m',
    interval: string = '1d'
  ): Promise<StockPriceHistory[]> {
    const cacheKey = CacheService.getStockHistoryKey(code, `${period}-${interval}`);
    const cached = await this.cache.get<StockPriceHistory[]>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      if (this.apiKey === 'placeholder') {
        console.log(`[IDX Service] Using mock history for ${code}`);
        const days = period === '1m' ? 30 : period === '3m' ? 90 : period === '6m' ? 180 : 365;
        const history = mockStockDataService.generateStockHistory(code, days);
        await this.cache.set(cacheKey, history, 300);
        return history;
      }

      // TODO: Implement actual IDX API call when API key is available
      // const response = await this.api.get(`/stocks/${code}/history`, { params: { period, interval } });
      // return this.mapToStockHistory(response.data);
      
      // Fallback to mock data
      const days = period === '1m' ? 30 : period === '3m' ? 90 : period === '6m' ? 180 : 365;
      const history = mockStockDataService.generateStockHistory(code, days);
      await this.cache.set(cacheKey, history, 300);
      return history;
    } catch (error: any) {
      console.error(`[IDX Service] Error fetching history for ${code}:`, error.message);
      return [];
    }
  }

  async getStockFundamental(code: string): Promise<StockFundamental | null> {
    const cacheKey = CacheService.getStockFundamentalKey(code);
    const cached = await this.cache.get<StockFundamental>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      if (this.apiKey === 'placeholder') {
        console.log(`[IDX Service] Using mock fundamental for ${code}`);
        const fundamental = mockStockDataService.generateStockFundamental(code);
        await this.cache.set(cacheKey, fundamental, 3600);
        return fundamental;
      }

      // TODO: Implement actual IDX API call when API key is available
      // const response = await this.api.get(`/stocks/${code}/fundamental`);
      // return this.mapToStockFundamental(response.data);
      
      // Fallback to mock data
      const fundamental = mockStockDataService.generateStockFundamental(code);
      await this.cache.set(cacheKey, fundamental, 3600);
      return fundamental;
    } catch (error: any) {
      console.error(`[IDX Service] Error fetching fundamental for ${code}:`, error.message);
      return null;
    }
  }

  async getMarketSummary(): Promise<MarketSummary | null> {
    const cacheKey = CacheService.getMarketSummaryKey();
    const cached = await this.cache.get<MarketSummary>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      if (this.apiKey === 'placeholder') {
        const summary = mockStockDataService.generateMarketSummary();
        await this.cache.set(cacheKey, summary, 60);
        return summary;
      }

      // TODO: Implement actual IDX API call when API key is available
      // const response = await this.api.get('/market/summary');
      // return this.mapToMarketSummary(response.data);
      
      // Fallback to mock data
      const summary = mockStockDataService.generateMarketSummary();
      await this.cache.set(cacheKey, summary, 60);
      return summary;
    } catch (error: any) {
      console.error('[IDX Service] Error fetching market summary:', error.message);
      return null;
    }
  }

  async getTopGainers(): Promise<TopGainerLoser[]> {
    const cacheKey = CacheService.getTopGainersKey();
    const cached = await this.cache.get<TopGainerLoser[]>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      if (this.apiKey === 'placeholder') {
        const gainers = mockStockDataService.generateTopGainers();
        await this.cache.set(cacheKey, gainers, 60);
        return gainers;
      }

      // TODO: Implement actual IDX API call when API key is available
      // const response = await this.api.get('/market/top-gainers');
      // return this.mapToTopGainersLosers(response.data);
      
      // Fallback to mock data
      const gainers = mockStockDataService.generateTopGainers();
      await this.cache.set(cacheKey, gainers, 60);
      return gainers;
    } catch (error: any) {
      console.error('[IDX Service] Error fetching top gainers:', error.message);
      return [];
    }
  }

  async getTopLosers(): Promise<TopGainerLoser[]> {
    const cacheKey = CacheService.getTopLosersKey();
    const cached = await this.cache.get<TopGainerLoser[]>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      if (this.apiKey === 'placeholder') {
        const losers = mockStockDataService.generateTopLosers();
        await this.cache.set(cacheKey, losers, 60);
        return losers;
      }

      // TODO: Implement actual IDX API call when API key is available
      // const response = await this.api.get('/market/top-losers');
      // return this.mapToTopGainersLosers(response.data);
      
      // Fallback to mock data
      const losers = mockStockDataService.generateTopLosers();
      await this.cache.set(cacheKey, losers, 60);
      return losers;
    } catch (error: any) {
      console.error('[IDX Service] Error fetching top losers:', error.message);
      return [];
    }
  }
}

export const idxService = new IDXService();