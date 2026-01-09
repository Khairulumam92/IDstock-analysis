import { StockPrice, StockFundamental, StockPriceHistory } from '../types/stock.types.js';
import { stockDataService } from './stockData.service.js';
import { ScreenerFilters, ScreenerResult } from './screener.service.js';
import { mockStockDataService } from './mockStockData.service.js';

export interface AdvancedScreenerFilters extends ScreenerFilters {
  // Technical Indicators
  minRSI?: number;
  maxRSI?: number;
  sma20AboveSma50?: boolean;
  sma50AboveSma200?: boolean;
  priceAboveSma20?: boolean;
  priceAboveSma50?: boolean;
  minVolumeChange?: number; // percentage change
  maxVolumeChange?: number;
  
  // Custom Criteria
  customCriteria?: {
    field: string;
    operator: 'gt' | 'lt' | 'eq' | 'gte' | 'lte';
    value: number;
  }[];
}

export class AdvancedScreenerService {
  async screen(filters: AdvancedScreenerFilters): Promise<ScreenerResult[]> {
    const stockCodes = mockStockDataService.getAllStockCodes();
    const results: ScreenerResult[] = [];

    for (const code of stockCodes) {
      try {
        // Fetch price, fundamental, and history
        const [price, fundamental, history] = await Promise.all([
          stockDataService.getStockPrice(code),
          stockDataService.getStockFundamental(code),
          stockDataService.getStockHistory(code, '3m', '1d'),
        ]);

        if (!price || history.length < 20) continue;

        // Calculate technical indicators
        const indicators = await this.calculateTechnicalIndicators(code, history);

        // Apply price filters
        if (filters.minPrice !== undefined && price.price < filters.minPrice) continue;
        if (filters.maxPrice !== undefined && price.price > filters.maxPrice) continue;

        // Apply fundamental filters
        if (filters.minPE !== undefined && fundamental?.peRatio && fundamental.peRatio < filters.minPE) continue;
        if (filters.maxPE !== undefined && fundamental?.peRatio && fundamental.peRatio > filters.maxPE) continue;
        if (filters.minROE !== undefined && fundamental?.roe && fundamental.roe < filters.minROE) continue;

        // Apply technical filters
        if (filters.minRSI !== undefined && indicators.rsi < filters.minRSI) continue;
        if (filters.maxRSI !== undefined && indicators.rsi > filters.maxRSI) continue;
        if (filters.sma20AboveSma50 && indicators.sma20 <= indicators.sma50) continue;
        if (filters.priceAboveSma20 && price.price <= indicators.sma20) continue;

        // Apply custom criteria
        if (filters.customCriteria && filters.customCriteria.length > 0) {
          let matchesAll = true;
          for (const criterion of filters.customCriteria) {
            const value = this.getFieldValue(price, fundamental, indicators, criterion.field);
            if (value === null) {
              matchesAll = false;
              break;
            }
            if (!this.matchesCriterion(value, criterion.operator, criterion.value)) {
              matchesAll = false;
              break;
            }
          }
          if (!matchesAll) continue;
        }

        // Add to results
        results.push({
          ...price,
          fundamental: fundamental || undefined,
        });
      } catch (error) {
        console.error(`[Advanced Screener] Error processing ${code}:`, error);
        continue;
      }
    }

    // Sort by relevance
    results.sort((a, b) => (b.changePercent || 0) - (a.changePercent || 0));

    return results;
  }

  private getFieldValue(
    price: StockPrice,
    fundamental: StockFundamental | null,
    indicators: any,
    field: string
  ): number | null {
    switch (field) {
      case 'price':
        return price.price;
      case 'volume':
        return price.volume;
      case 'pe_ratio':
        return fundamental?.peRatio || null;
      case 'pb_ratio':
        return fundamental?.pbRatio || null;
      case 'roe':
        return fundamental?.roe || null;
      case 'roa':
        return fundamental?.roa || null;
      case 'debt_to_equity':
        return fundamental?.debtToEquity || null;
      case 'dividend_yield':
        return fundamental?.dividendYield || null;
      case 'rsi':
        return indicators.rsi;
      case 'market_cap':
        return fundamental?.marketCap || null;
      default:
        return null;
    }
  }

  private matchesCriterion(value: number, operator: string, target: number): boolean {
    switch (operator) {
      case 'gt':
        return value > target;
      case 'gte':
        return value >= target;
      case 'eq':
        return Math.abs(value - target) < 0.01;
      case 'lte':
        return value <= target;
      case 'lt':
        return value < target;
      default:
        return false;
    }
  }

  async calculateTechnicalIndicators(
    stockCode: string,
    history: StockPriceHistory[]
  ): Promise<{
    rsi: number;
    sma20: number;
    sma50: number;
    sma200: number;
    macd: { value: number; signal: number; histogram: number };
    bollingerBands: { upper: number; middle: number; lower: number };
  }> {
    if (history.length < 200) {
      // Not enough data for all indicators
      return {
        rsi: 50,
        sma20: 0,
        sma50: 0,
        sma200: 0,
        macd: { value: 0, signal: 0, histogram: 0 },
        bollingerBands: { upper: 0, middle: 0, lower: 0 },
      };
    }

    const prices = history.map(h => h.close);
    const recent20 = prices.slice(-20);
    const recent50 = prices.slice(-50);
    const recent200 = prices.slice(-200);

    // Calculate SMAs
    const sma20 = recent20.reduce((a, b) => a + b, 0) / recent20.length;
    const sma50 = recent50.reduce((a, b) => a + b, 0) / recent50.length;
    const sma200 = recent200.reduce((a, b) => a + b, 0) / recent200.length;

    // Calculate RSI (14-period)
    const rsi = this.calculateRSI(prices.slice(-14));

    // Calculate MACD (12, 26, 9)
    const macd = this.calculateMACD(prices);

    // Calculate Bollinger Bands (20-period, 2 std dev)
    const bollingerBands = this.calculateBollingerBands(recent20, 2);

    return {
      rsi,
      sma20,
      sma50,
      sma200,
      macd,
      bollingerBands,
    };
  }

  private calculateRSI(prices: number[]): number {
    if (prices.length < 2) return 50;

    let gains = 0;
    let losses = 0;

    for (let i = 1; i < prices.length; i++) {
      const change = prices[i] - prices[i - 1];
      if (change > 0) {
        gains += change;
      } else {
        losses += Math.abs(change);
      }
    }

    const avgGain = gains / prices.length;
    const avgLoss = losses / prices.length;

    if (avgLoss === 0) return 100;

    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  }

  private calculateMACD(prices: number[]): { value: number; signal: number; histogram: number } {
    if (prices.length < 26) {
      return { value: 0, signal: 0, histogram: 0 };
    }

    // EMA 12
    const ema12 = this.calculateEMA(prices, 12);
    // EMA 26
    const ema26 = this.calculateEMA(prices, 26);

    // MACD Line
    const macdLine = ema12 - ema26;

    // Signal Line (EMA 9 of MACD Line)
    // Simplified - in production, calculate properly
    const signal = macdLine * 0.9; // Approximation

    return {
      value: macdLine,
      signal,
      histogram: macdLine - signal,
    };
  }

  private calculateEMA(prices: number[], period: number): number {
    if (prices.length < period) return prices[prices.length - 1];

    const multiplier = 2 / (period + 1);
    let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;

    for (let i = period; i < prices.length; i++) {
      ema = (prices[i] * multiplier) + (ema * (1 - multiplier));
    }

    return ema;
  }

  private calculateBollingerBands(prices: number[], stdDevMultiplier: number): {
    upper: number;
    middle: number;
    lower: number;
  } {
    const sma = prices.reduce((a, b) => a + b, 0) / prices.length;
    const variance = prices.reduce((sum, price) => sum + Math.pow(price - sma, 2), 0) / prices.length;
    const stdDev = Math.sqrt(variance);

    return {
      middle: sma,
      upper: sma + (stdDev * stdDevMultiplier),
      lower: sma - (stdDev * stdDevMultiplier),
    };
  }
}

export const advancedScreenerService = new AdvancedScreenerService();