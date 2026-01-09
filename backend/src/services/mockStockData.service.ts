import { StockPrice, StockPriceHistory, StockFundamental, MarketSummary, TopGainerLoser } from '../types/stock.types.js';

/**
 * Mock Stock Data Service
 * Provides realistic mock data for development when real API keys are not available
 */
export class MockStockDataService {
  private stockList: string[] = [
    'BBCA', 'BBRI', 'BMRI', 'BNGA', 'BBNI', 'BSDE', 'TLKM', 'ASII', 'UNVR', 'ICBP',
    'INDF', 'KLBF', 'PGAS', 'SMGR', 'ADRO', 'ANTM', 'CPIN', 'INCO', 'ITMG', 'PTBA',
    'UNTR', 'WIKA', 'WSKT', 'EXCL', 'FREN', 'ISAT', 'TLKM', 'GGRM', 'HMSP', 'INTP',
  ];

  private sectorMap: Record<string, string> = {
    'BBCA': 'Financial',
    'BBRI': 'Financial',
    'BMRI': 'Financial',
    'BNGA': 'Financial',
    'BBNI': 'Financial',
    'BSDE': 'Property',
    'TLKM': 'Telecommunication',
    'ASII': 'Automotive',
    'UNVR': 'Consumer',
    'ICBP': 'Consumer',
    'INDF': 'Consumer',
    'KLBF': 'Healthcare',
    'PGAS': 'Energy',
    'SMGR': 'Industrial',
    'ADRO': 'Energy',
    'ANTM': 'Mining',
    'CPIN': 'Consumer',
    'INCO': 'Mining',
    'ITMG': 'Mining',
    'PTBA': 'Mining',
    'UNTR': 'Industrial',
    'WIKA': 'Construction',
    'WSKT': 'Construction',
    'EXCL': 'Telecommunication',
    'FREN': 'Telecommunication',
    'ISAT': 'Telecommunication',
    'GGRM': 'Consumer',
    'HMSP': 'Consumer',
    'INTP': 'Industrial',
  };

  generateStockPrice(code: string): StockPrice {
    const basePrice = 1000 + Math.random() * 9000;
    const change = (Math.random() - 0.5) * 200;
    const changePercent = (change / basePrice) * 100;

    return {
      code: code.toUpperCase(),
      name: this.getStockName(code),
      price: Math.round(basePrice * 100) / 100,
      change: Math.round(change * 100) / 100,
      changePercent: Math.round(changePercent * 100) / 100,
      volume: Math.floor(Math.random() * 100000000) + 1000000,
      value: Math.floor(Math.random() * 100000000000) + 1000000000,
      high: Math.round((basePrice + Math.abs(change) + 50) * 100) / 100,
      low: Math.round((basePrice - Math.abs(change) - 50) * 100) / 100,
      open: Math.round((basePrice - change * 0.5) * 100) / 100,
      prevClose: Math.round((basePrice - change) * 100) / 100,
      timestamp: new Date(),
    };
  }

  generateStockHistory(code: string, days: number): StockPriceHistory[] {
    const history: StockPriceHistory[] = [];
    const basePrice = 1000 + Math.random() * 5000;
    let currentPrice = basePrice;
    const now = new Date();

    for (let i = days; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      
      // Random walk with slight upward bias
      const change = (Math.random() - 0.45) * 50;
      currentPrice = Math.max(100, currentPrice + change);

      const open = currentPrice + (Math.random() - 0.5) * 20;
      const close = currentPrice;
      const high = Math.max(open, close) + Math.random() * 30;
      const low = Math.min(open, close) - Math.random() * 30;

      history.push({
        code: code.toUpperCase(),
        timestamp: date,
        open: Math.round(open * 100) / 100,
        high: Math.round(high * 100) / 100,
        low: Math.round(low * 100) / 100,
        close: Math.round(close * 100) / 100,
        volume: Math.floor(Math.random() * 10000000) + 500000,
        value: Math.floor(Math.random() * 10000000000) + 1000000000,
      });
    }

    return history;
  }

  generateStockFundamental(code: string): StockFundamental {
    const sector = this.sectorMap[code.toUpperCase()] || 'General';
    
    return {
      code: code.toUpperCase(),
      name: this.getStockName(code),
      sector,
      marketCap: Math.floor(Math.random() * 500000000000) + 10000000000,
      peRatio: Math.round((Math.random() * 30 + 5) * 10) / 10,
      pbRatio: Math.round((Math.random() * 5 + 0.5) * 10) / 10,
      roe: Math.round((Math.random() * 20 + 5) * 10) / 10,
      roa: Math.round((Math.random() * 15 + 3) * 10) / 10,
      debtToEquity: Math.round((Math.random() * 2) * 10) / 10,
      dividendYield: Math.round((Math.random() * 5) * 10) / 10,
      eps: Math.round((Math.random() * 500 + 50) * 100) / 100,
      bookValue: Math.round((Math.random() * 1000 + 100) * 100) / 100,
      currentRatio: Math.round((Math.random() * 3 + 1) * 10) / 10,
      revenue: Math.floor(Math.random() * 1000000000000) + 10000000000,
      netIncome: Math.floor(Math.random() * 100000000000) + 1000000000,
      updatedAt: new Date(),
    };
  }

  generateMarketSummary(): MarketSummary {
    const baseValue = 7000;
    const change = (Math.random() - 0.5) * 100;
    const changePercent = (change / baseValue) * 100;

    return {
      indexName: 'IHSG',
      value: Math.round(baseValue + change),
      change: Math.round(change * 100) / 100,
      changePercent: Math.round(changePercent * 100) / 100,
      volume: Math.floor(Math.random() * 10000000000) + 1000000000,
      valueTraded: Math.floor(Math.random() * 100000000000000) + 10000000000000,
      timestamp: new Date(),
    };
  }

  generateTopGainers(): TopGainerLoser[] {
    return this.stockList.slice(0, 10).map((code, index) => {
      const basePrice = 1000 + index * 500;
      const change = 50 + index * 10;
      const changePercent = 5 + index * 0.5;

      return {
        code,
        name: this.getStockName(code),
        price: Math.round(basePrice * 100) / 100,
        change: Math.round(change * 100) / 100,
        changePercent: Math.round(changePercent * 100) / 100,
        volume: Math.floor(Math.random() * 10000000) + 1000000,
      };
    });
  }

  generateTopLosers(): TopGainerLoser[] {
    return this.stockList.slice(10, 20).map((code, index) => {
      const basePrice = 5000 - index * 200;
      const change = -(50 + index * 10);
      const changePercent = -(5 + index * 0.5);

      return {
        code,
        name: this.getStockName(code),
        price: Math.round(basePrice * 100) / 100,
        change: Math.round(change * 100) / 100,
        changePercent: Math.round(changePercent * 100) / 100,
        volume: Math.floor(Math.random() * 10000000) + 1000000,
      };
    });
  }

  getAllStockCodes(): string[] {
    return [...this.stockList];
  }

  private getStockName(code: string): string {
    const names: Record<string, string> = {
      'BBCA': 'Bank Central Asia',
      'BBRI': 'Bank Rakyat Indonesia',
      'BMRI': 'Bank Mandiri',
      'BNGA': 'Bank CIMB Niaga',
      'BBNI': 'Bank Negara Indonesia',
      'BSDE': 'Bumi Serpong Damai',
      'TLKM': 'Telkom Indonesia',
      'ASII': 'Astra International',
      'UNVR': 'Unilever Indonesia',
      'ICBP': 'Indofood CBP',
      'INDF': 'Indofood Sukses Makmur',
      'KLBF': 'Kalbe Farma',
      'PGAS': 'Perusahaan Gas Negara',
      'SMGR': 'Semen Indonesia',
      'ADRO': 'Adaro Energy',
      'ANTM': 'Aneka Tambang',
      'CPIN': 'Charoen Pokphand Indonesia',
      'INCO': 'Vale Indonesia',
      'ITMG': 'Indo Tambangraya Megah',
      'PTBA': 'Bukit Asam',
      'UNTR': 'United Tractors',
      'WIKA': 'Wijaya Karya',
      'WSKT': 'Waskita Karya',
      'EXCL': 'XL Axiata',
      'FREN': 'Smartfren Telecom',
      'ISAT': 'Indosat Ooredoo',
      'GGRM': 'Gudang Garam',
      'HMSP': 'H.M. Sampoerna',
      'INTP': 'Indocement Tunggal Prakarsa',
    };

    return names[code.toUpperCase()] || `Stock ${code}`;
  }
}

export const mockStockDataService = new MockStockDataService();