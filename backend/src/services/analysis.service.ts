import {
  AIAnalysisRequest,
  AIAnalysisResponse,
  AnalysisType,
  TechnicalData,
  FundamentalData,
  SentimentData,
  PricePoint,
} from '../types/analysis.types.js';
import { deepSeekService } from './deepseek.service.js';
import { technicalAnalysisService } from './technicalAnalysis.service.js';
import { fundamentalAnalysisService } from './fundamentalAnalysis.service.js';
import { sentimentAnalysisService } from './sentimentAnalysis.service.js';
import { stockDataService } from './stockData.service.js';
import { AnalysisModel } from '../models/Analysis.js';
import pool from '../config/database.js';
import { logger } from '../middleware/requestLogger.js';

export class AnalysisService {
  private analysisModel: AnalysisModel;

  constructor() {
    this.analysisModel = new AnalysisModel(pool);
  }

  async analyzeStock(
    stockCode: string,
    analysisType: AnalysisType = 'combined',
    userId?: string,
    parameters?: any
  ): Promise<AIAnalysisResponse> {
    const normalizedCode = stockCode.toUpperCase();

    logger.info(`[Analysis Service] Analyzing ${normalizedCode} (${analysisType})`);

    try {
      // Fetch stock data
      const [priceData, historyData, fundamentalData] = await Promise.all([
        stockDataService.getStockPrice(normalizedCode),
        stockDataService.getStockHistory(normalizedCode, '3m', '1d'),
        stockDataService.getStockFundamental(normalizedCode),
      ]);

      if (!priceData) {
        throw new Error(`Stock data not found for ${normalizedCode}`);
      }

      // Prepare analysis request
      const request: AIAnalysisRequest = {
        stockCode: normalizedCode,
        analysisType,
      };

      // Add technical data if requested
      if (analysisType === 'technical' || analysisType === 'combined') {
        if (historyData && historyData.length > 0) {
          const priceHistory: PricePoint[] = historyData.map((h) => ({
            timestamp: h.timestamp,
            open: h.open,
            high: h.high,
            low: h.low,
            close: h.close,
            volume: h.volume,
          }));

          // Calculate basic technical indicators (simplified)
          const recentPrices = priceHistory.slice(-20).map((p) => p.close);
          const sma20 = recentPrices.slice(-20).reduce((a, b) => a + b, 0) / Math.min(20, recentPrices.length);
          const sma50 = recentPrices.length >= 50 
            ? recentPrices.slice(-50).reduce((a, b) => a + b, 0) / 50
            : undefined;

          // Simple RSI calculation (14-period)
          const rsi = this.calculateRSI(recentPrices.slice(-14));

          // Support and resistance levels (simplified)
          const prices = recentPrices;
          const supportLevels = this.findSupportLevels(prices);
          const resistanceLevels = this.findResistanceLevels(prices);

          request.technicalData = {
            priceHistory,
            indicators: {
              rsi,
              movingAverages: {
                sma20,
                sma50,
              },
              supportLevels,
              resistanceLevels,
            },
            currentPrice: priceData.price,
            volume: priceData.volume,
            change: priceData.change,
            changePercent: priceData.changePercent,
          };
        }
      }

      // Add fundamental data if requested
      if (analysisType === 'fundamental' || analysisType === 'combined') {
        if (fundamentalData) {
          request.fundamentalData = {
            marketCap: fundamentalData.marketCap,
            peRatio: fundamentalData.peRatio,
            pbRatio: fundamentalData.pbRatio,
            roe: fundamentalData.roe,
            roa: fundamentalData.roa,
            debtToEquity: fundamentalData.debtToEquity,
            dividendYield: fundamentalData.dividendYield,
            eps: fundamentalData.eps,
            revenue: fundamentalData.revenue,
            netIncome: fundamentalData.netIncome,
            sector: fundamentalData.sector,
          };
        }
      }

      // Add sentiment data (placeholder - to be implemented with news API)
      if (analysisType === 'sentiment' || analysisType === 'combined') {
        request.sentimentData = {
          newsSentiment: {
            positive: 40,
            negative: 20,
            neutral: 40,
            overall: 20, // Placeholder
          },
          analystRecommendations: {
            buy: 5,
            hold: 3,
            sell: 2,
          },
        };
      }

      // Add parameters
      if (parameters) {
        request.parameters = parameters;
      }

      // Get AI analysis based on type
      let analysis: AIAnalysisResponse;
      
      if (analysisType === 'technical' && request.technicalData) {
        // Use specialized technical analysis service
        analysis = await technicalAnalysisService.analyze(request.technicalData, parameters);
      } else if (analysisType === 'fundamental' && request.fundamentalData) {
        // Use specialized fundamental analysis service
        analysis = await fundamentalAnalysisService.analyze(request.fundamentalData, parameters);
      } else if (analysisType === 'sentiment' && request.sentimentData) {
        // Use specialized sentiment analysis service
        analysis = await sentimentAnalysisService.analyze(request.sentimentData, normalizedCode, parameters);
      } else {
        // Combined analysis or fallback to general service
        analysis = await deepSeekService.generateAnalysis(request);
      }

      // Save analysis to database
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24); // Valid for 24 hours

      await this.analysisModel.create({
        stock_code: normalizedCode,
        analysis_type: analysisType,
        user_id: userId || undefined,
        recommendation: analysis.recommendation,
        rating: analysis.rating,
        target_price: analysis.targetPrice || undefined,
        stop_loss: analysis.stopLoss || undefined,
        confidence_level: analysis.confidenceLevel,
        reasoning: analysis.reasoning,
        key_points: analysis.keyPoints,
        technical_data: request.technicalData ? { ...request.technicalData } : undefined,
        fundamental_data: request.fundamentalData ? { ...request.fundamentalData } : undefined,
        sentiment_score: request.sentimentData?.newsSentiment?.overall || undefined,
        model_version: analysis.modelVersion,
        expires_at: expiresAt,
      });

      logger.info(`[Analysis Service] Analysis completed for ${normalizedCode}`);
      return analysis;
    } catch (error: any) {
      logger.error(`[Analysis Service] Error analyzing ${normalizedCode}: ${error.message}`);
      throw error;
    }
  }

  async getLatestAnalysis(
    stockCode: string,
    analysisType?: AnalysisType
  ): Promise<AIAnalysisResponse | null> {
    const normalizedCode = stockCode.toUpperCase();
    const analysis = await this.analysisModel.findLatestByStockCode(normalizedCode, analysisType);
    
    if (!analysis) {
      return null;
    }

    return {
      recommendation: analysis.recommendation,
      rating: analysis.rating,
      targetPrice: analysis.target_price || undefined,
      stopLoss: analysis.stop_loss || undefined,
      confidenceLevel: analysis.confidence_level,
      reasoning: analysis.reasoning,
      keyPoints: analysis.key_points,
      modelVersion: analysis.model_version,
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
    const rsi = 100 - (100 / (1 + rs));

    return Math.round(rsi * 100) / 100;
  }

  private findSupportLevels(prices: number[]): number[] {
    if (prices.length < 5) return [];

    const sorted = [...prices].sort((a, b) => a - b);
    const min = sorted[0];
    const levels: number[] = [min];

    // Find local minima
    for (let i = 1; i < prices.length - 1; i++) {
      if (prices[i] < prices[i - 1] && prices[i] < prices[i + 1]) {
        if (!levels.includes(prices[i])) {
          levels.push(prices[i]);
        }
      }
    }

    return levels.slice(0, 3).sort((a, b) => a - b); // Top 3 support levels
  }

  private findResistanceLevels(prices: number[]): number[] {
    if (prices.length < 5) return [];

    const sorted = [...prices].sort((a, b) => b - a);
    const max = sorted[0];
    const levels: number[] = [max];

    // Find local maxima
    for (let i = 1; i < prices.length - 1; i++) {
      if (prices[i] > prices[i - 1] && prices[i] > prices[i + 1]) {
        if (!levels.includes(prices[i])) {
          levels.push(prices[i]);
        }
      }
    }

    return levels.slice(0, 3).sort((a, b) => b - a); // Top 3 resistance levels
  }
}

export const analysisService = new AnalysisService();