import { StockPrice, StockFundamental } from '../types/stock.types.js';
import { stockDataService } from './stockData.service.js';
import { cacheService } from './cache.service.js';
import { mockStockDataService } from './mockStockData.service.js';

export interface ScreenerFilters {
  minPrice?: number;
  maxPrice?: number;
  minPE?: number;
  maxPE?: number;
  minROE?: number;
  maxROE?: number;
  minVolume?: number;
  sector?: string;
  stockCodes?: string[];
}

export interface ScreenerResult extends StockPrice {
  fundamental?: StockFundamental;
}

export class ScreenerService {
  async screen(filters: ScreenerFilters): Promise<ScreenerResult[]> {
    // Get list of all stocks from mock data
    const stockCodes = mockStockDataService.getAllStockCodes();
    const results: ScreenerResult[] = [];

    // Fetch price and fundamental data for each stock
    for (const code of stockCodes) {
      try {
        const [price, fundamental] = await Promise.all([
          stockDataService.getStockPrice(code),
          stockDataService.getStockFundamental(code),
        ]);

        if (!price) continue;

        // Apply price filters
        if (!this.matchesPriceFilter(price.price, filters)) {
          continue;
        }

        // Apply fundamental filters
        if (!this.matchesFundamentalFilter(fundamental, filters)) {
          continue;
        }

        // Add to results
        results.push({
          ...price,
          fundamental: fundamental || undefined,
        });
      } catch (error) {
        console.error(`[Screener] Error processing ${code}:`, error);
        continue;
      }
    }

    // Sort by relevance (change percent descending)
    results.sort((a, b) => (b.changePercent || 0) - (a.changePercent || 0));

    return results;
  }

  private matchesPriceFilter(price: number, filters: ScreenerFilters): boolean {
    if (filters.minPrice !== undefined && price < filters.minPrice) {
      return false;
    }
    if (filters.maxPrice !== undefined && price > filters.maxPrice) {
      return false;
    }
    return true;
  }

  private matchesFundamentalFilter(
    fundamental: StockFundamental | null,
    filters: ScreenerFilters
  ): boolean {
    if (!fundamental) return true; // Skip fundamental filter if data not available

    if (filters.minPE !== undefined && fundamental.peRatio !== undefined) {
      if (fundamental.peRatio < filters.minPE) return false;
    }
    if (filters.maxPE !== undefined && fundamental.peRatio !== undefined) {
      if (fundamental.peRatio > filters.maxPE) return false;
    }
    if (filters.minROE !== undefined && fundamental.roe !== undefined) {
      if (fundamental.roe < filters.minROE) return false;
    }
    if (filters.maxROE !== undefined && fundamental.roe !== undefined) {
      if (fundamental.roe > filters.maxROE) return false;
    }
    if (filters.sector && fundamental.sector) {
      if (fundamental.sector.toLowerCase() !== filters.sector.toLowerCase()) {
        return false;
      }
    }

    return true;
  }
}

export const screenerService = new ScreenerService();