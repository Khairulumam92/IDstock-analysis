export interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin' | 'premium';
  is_email_verified?: boolean;
}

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
  timestamp: string;
}

export interface StockPriceHistory {
  code: string;
  timestamp: string;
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
  updatedAt: string;
}

export interface AIAnalysis {
  recommendation: 'buy' | 'hold' | 'sell';
  rating: number;
  targetPrice?: number;
  stopLoss?: number;
  confidenceLevel: number;
  reasoning: string;
  keyPoints?: string[];
  technicalInsights?: string;
  fundamentalInsights?: string;
  sentimentInsights?: string;
  riskAssessment?: string;
  modelVersion?: string;
}

export interface Watchlist {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface WatchlistItem {
  id: string;
  watchlist_id: string;
  stock_code: string;
  target_price?: number;
  alert_price?: number;
  notes?: string;
  added_at: string;
}

export interface Portfolio {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface MarketSummary {
  indexName: string;
  value: number;
  change: number;
  changePercent: number;
  volume: number;
  valueTraded: number;
  timestamp: string;
}

export interface TopGainerLoser {
  code: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
}