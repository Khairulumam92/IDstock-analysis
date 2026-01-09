export interface StockPrice {
  code: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  value: number;
  high: number;
  low: number;
  open: number;
  prevClose: number;
  timestamp: Date;
}

export interface StockPriceHistory {
  code: string;
  timestamp: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  value: number;
}

export interface StockFundamental {
  code: string;
  name: string;
  sector?: string;
  marketCap?: number;
  peRatio?: number;
  pbRatio?: number;
  roe?: number;
  roa?: number;
  debtToEquity?: number;
  dividendYield?: number;
  eps?: number;
  bookValue?: number;
  currentRatio?: number;
  quickRatio?: number;
  revenue?: number;
  netIncome?: number;
  assets?: number;
  liabilities?: number;
  equity?: number;
  updatedAt: Date;
}

export interface StockNews {
  id: string;
  code: string;
  title: string;
  content: string;
  source: string;
  url: string;
  publishedAt: Date;
  sentiment?: 'positive' | 'negative' | 'neutral';
  sentimentScore?: number;
}

export interface MarketSummary {
  indexName: string;
  value: number;
  change: number;
  changePercent: number;
  volume: number;
  valueTraded: number;
  timestamp: Date;
}

export interface TopGainerLoser {
  code: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
}