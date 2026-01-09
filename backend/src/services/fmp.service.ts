import axios, { AxiosInstance } from 'axios';
import { StockFundamental } from '../types/stock.types.js';
import { cacheService, CacheService } from './cache.service.js';

export class FinancialModelingPrepService {
  private api: AxiosInstance;
  private apiKey: string;
  private apiUrl: string;
  private cache: CacheService;

  constructor() {
    this.apiKey = process.env.FMP_API_KEY || 'placeholder';
    this.apiUrl = process.env.FMP_API_URL || 'https://financialmodelingprep.com/api/v3';
    this.cache = cacheService;

    this.api = axios.create({
      baseURL: this.apiUrl,
      timeout: 10000,
      params: {
        apikey: this.apiKey,
      },
    });
  }

  async getStockFundamental(code: string): Promise<StockFundamental | null> {
    const cacheKey = `fmp:${CacheService.getStockFundamentalKey(code)}`;
    const cached = await this.cache.get<StockFundamental>(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      // TODO: Implement actual FMP API call when API key is available
      console.log(`[FMP Service] Fetching fundamental for ${code} (placeholder)`);
      
      // FMP API endpoints for Indonesian stocks might need special handling
      // Example: /profile/${code} or /key-metrics-ttm/${code}
      
      const fundamental: StockFundamental = {
        code: code.toUpperCase(),
        name: `Stock ${code}`,
        sector: 'Financial Services',
        marketCap: 50000000000,
        peRatio: 18.5,
        pbRatio: 2.8,
        roe: 15.2,
        roa: 9.5,
        debtToEquity: 0.4,
        dividendYield: 4.2,
        eps: 120,
        bookValue: 600,
        currentRatio: 1.5,
        quickRatio: 1.2,
        revenue: 5000000000,
        netIncome: 500000000,
        updatedAt: new Date(),
      };

      // Cache for 1 hour (fundamentals change less frequently)
      await this.cache.set(cacheKey, fundamental, 3600);
      return fundamental;
    } catch (error: any) {
      console.error(`[FMP Service] Error fetching fundamental for ${code}:`, error.message);
      return null;
    }
  }

  async getFinancialStatements(code: string): Promise<any> {
    try {
      // TODO: Implement actual FMP API call for financial statements
      console.log(`[FMP Service] Fetching financial statements for ${code} (placeholder)`);
      return null;
    } catch (error: any) {
      console.error(`[FMP Service] Error fetching financial statements for ${code}:`, error.message);
      return null;
    }
  }
}

export const fmpService = new FinancialModelingPrepService();