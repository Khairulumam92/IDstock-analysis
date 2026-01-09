export type AnalysisType = 'technical' | 'fundamental' | 'sentiment' | 'combined';
export type Recommendation = 'buy' | 'hold' | 'sell';

export interface AIAnalysisRequest {
  stockCode: string;
  analysisType: AnalysisType;
  technicalData?: TechnicalData;
  fundamentalData?: FundamentalData;
  sentimentData?: SentimentData;
  parameters?: AnalysisParameters;
}

export interface TechnicalData {
  priceHistory: PricePoint[];
  indicators?: {
    rsi?: number;
    macd?: { value: number; signal: number; histogram: number };
    movingAverages?: {
      sma20?: number;
      sma50?: number;
      sma200?: number;
      ema12?: number;
      ema26?: number;
    };
    bollingerBands?: { upper: number; middle: number; lower: number };
    volume?: number;
    supportLevels?: number[];
    resistanceLevels?: number[];
  };
  currentPrice: number;
  volume: number;
  change: number;
  changePercent: number;
}

export interface FundamentalData {
  marketCap?: number;
  peRatio?: number;
  pbRatio?: number;
  roe?: number;
  roa?: number;
  debtToEquity?: number;
  dividendYield?: number;
  eps?: number;
  revenue?: number;
  netIncome?: number;
  growthRate?: number;
  sector?: string;
  industry?: string;
}

export interface SentimentData {
  newsSentiment?: {
    positive: number;
    negative: number;
    neutral: number;
    overall: number; // -100 to 100
  };
  socialSentiment?: {
    positive: number;
    negative: number;
    neutral: number;
    overall: number;
  };
  analystRecommendations?: {
    buy: number;
    hold: number;
    sell: number;
  };
}

export interface PricePoint {
  timestamp: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface AnalysisParameters {
  riskProfile?: 'conservative' | 'moderate' | 'aggressive';
  investmentHorizon?: 'short' | 'medium' | 'long';
  includeReasoning?: boolean;
  includeKeyPoints?: boolean;
  targetPriceRange?: { min?: number; max?: number };
}

export interface AIAnalysisResponse {
  recommendation: Recommendation;
  rating: number; // 1-5
  targetPrice?: number;
  stopLoss?: number;
  confidenceLevel: number; // 0-100
  reasoning: string;
  keyPoints?: string[];
  technicalInsights?: string;
  fundamentalInsights?: string;
  sentimentInsights?: string;
  riskAssessment?: string;
  modelVersion?: string;
}

export interface PromptTemplate {
  system: string;
  user: (data: AIAnalysisRequest) => string;
}

export interface DeepSeekConfig {
  apiKey: string;
  apiUrl: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  timeout?: number;
}