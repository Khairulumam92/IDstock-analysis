import axios, { AxiosInstance, AxiosError } from 'axios';
import {
  AIAnalysisRequest,
  AIAnalysisResponse,
  DeepSeekConfig,
  Recommendation,
} from '../types/analysis.types.js';
import { cacheService, CacheService } from './cache.service.js';
import { logger } from '../middleware/requestLogger.js';

export class DeepSeekService {
  private api: AxiosInstance;
  private config: DeepSeekConfig;
  private cache: CacheService;
  private retryAttempts = 3;
  private retryDelay = 1000; // 1 second

  constructor() {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      throw new Error('DEEPSEEK_API_KEY is not configured');
    }

    this.config = {
      apiKey,
      apiUrl: process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com',
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      temperature: 0.7,
      maxTokens: 2000,
      timeout: 30000, // 30 seconds
    };

    this.cache = cacheService;

    this.api = axios.create({
      baseURL: this.config.apiUrl,
      timeout: this.config.timeout,
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  async generateAnalysis(request: AIAnalysisRequest): Promise<AIAnalysisResponse> {
    // Check cache first
    const cacheKey = CacheService.getAnalysisKey(request.stockCode, request.analysisType);
    const cached = await this.cache.get<AIAnalysisResponse>(cacheKey);
    if (cached) {
      logger.info(`[DeepSeek] Cache hit for ${request.stockCode} ${request.analysisType}`);
      return cached;
    }

    // Generate prompt
    const prompt = this.buildPrompt(request);

    // Call DeepSeek API with retry logic
    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
      try {
        logger.info(`[DeepSeek] Attempt ${attempt}/${this.retryAttempts} for ${request.stockCode}`);
        
        const response = await this.api.post('/chat/completions', {
          model: this.config.model,
          messages: [
            {
              role: 'system',
              content: this.getSystemPrompt(request.analysisType),
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: this.config.temperature,
          max_tokens: this.config.maxTokens,
        });

        const analysis = this.parseResponse(response.data, request);
        
        // Cache the result (1 hour for technical, 24 hours for fundamental)
        const ttl = request.analysisType === 'fundamental' ? 86400 : 3600;
        await this.cache.set(cacheKey, analysis, ttl);
        
        logger.info(`[DeepSeek] Analysis generated successfully for ${request.stockCode}`);
        return analysis;
      } catch (error: any) {
        lastError = error;
        
        if (error.response) {
          // API error
          const status = error.response.status;
          const message = error.response.data?.error?.message || error.message;
          
          logger.error(`[DeepSeek] API error (${status}): ${message}`);
          
          // Don't retry on client errors (4xx)
          if (status >= 400 && status < 500 && status !== 429) {
            throw new Error(`DeepSeek API error: ${message}`);
          }
          
          // Rate limit - wait longer
          if (status === 429) {
            const retryAfter = error.response.headers['retry-after'] || attempt * 5;
            logger.warn(`[DeepSeek] Rate limited, waiting ${retryAfter} seconds`);
            await this.delay(retryAfter * 1000);
            continue;
          }
        } else if (error.request) {
          // Network error
          logger.error(`[DeepSeek] Network error: ${error.message}`);
        } else {
          // Other error
          logger.error(`[DeepSeek] Error: ${error.message}`);
          throw error;
        }

        // Wait before retry
        if (attempt < this.retryAttempts) {
          const delay = this.retryDelay * Math.pow(2, attempt - 1); // Exponential backoff
          logger.info(`[DeepSeek] Retrying in ${delay}ms...`);
          await this.delay(delay);
        }
      }
    }

    // All retries failed
    throw new Error(
      `DeepSeek API failed after ${this.retryAttempts} attempts: ${lastError?.message}`
    );
  }

  private getSystemPrompt(analysisType: string): string {
    const basePrompt = `You are an expert financial analyst specializing in Indonesian stock market analysis. 
Provide detailed, accurate, and actionable stock analysis. Always base your recommendations on the provided data.`;

    switch (analysisType) {
      case 'technical':
        return `${basePrompt}
Focus on technical indicators, chart patterns, price action, and market trends. 
Provide specific entry/exit points and stop-loss levels.`;

      case 'fundamental':
        return `${basePrompt}
Focus on company financials, valuation metrics, business performance, and industry position.
Assess the stock's intrinsic value and long-term prospects.`;

      case 'sentiment':
        return `${basePrompt}
Analyze market sentiment from news, social media, and analyst opinions.
Identify potential sentiment shifts that could affect stock price.`;

      case 'combined':
        return `${basePrompt}
Provide comprehensive analysis combining technical, fundamental, and sentiment factors.
Give a holistic view with clear risk assessment.`;

      default:
        return basePrompt;
    }
  }

  private buildPrompt(request: AIAnalysisRequest): string {
    const { stockCode, technicalData, fundamentalData, sentimentData, parameters } = request;

    let prompt = `Analyze the Indonesian stock ${stockCode} and provide a comprehensive investment recommendation.\n\n`;

    // Add technical data
    if (technicalData) {
      prompt += `**Technical Data:**\n`;
      prompt += `- Current Price: ${technicalData.currentPrice}\n`;
      prompt += `- Change: ${technicalData.change} (${technicalData.changePercent}%)\n`;
      prompt += `- Volume: ${technicalData.volume}\n`;
      
      if (technicalData.indicators) {
        prompt += `\n**Technical Indicators:**\n`;
        if (technicalData.indicators.rsi) {
          prompt += `- RSI: ${technicalData.indicators.rsi}\n`;
        }
        if (technicalData.indicators.movingAverages) {
          const ma = technicalData.indicators.movingAverages;
          prompt += `- Moving Averages: SMA20=${ma.sma20}, SMA50=${ma.sma50}, SMA200=${ma.sma200}\n`;
        }
        if (technicalData.indicators.supportLevels) {
          prompt += `- Support Levels: ${technicalData.indicators.supportLevels.join(', ')}\n`;
        }
        if (technicalData.indicators.resistanceLevels) {
          prompt += `- Resistance Levels: ${technicalData.indicators.resistanceLevels.join(', ')}\n`;
        }
      }
      
      if (technicalData.priceHistory && technicalData.priceHistory.length > 0) {
        const recent = technicalData.priceHistory.slice(-10);
        prompt += `\n**Recent Price Action:**\n`;
        recent.forEach((p, i) => {
          prompt += `${i + 1}. ${p.timestamp.toISOString().split('T')[0]}: Open=${p.open}, High=${p.high}, Low=${p.low}, Close=${p.close}, Volume=${p.volume}\n`;
        });
      }
    }

    // Add fundamental data
    if (fundamentalData) {
      prompt += `\n**Fundamental Data:**\n`;
      if (fundamentalData.marketCap) prompt += `- Market Cap: ${fundamentalData.marketCap}\n`;
      if (fundamentalData.peRatio !== undefined) prompt += `- P/E Ratio: ${fundamentalData.peRatio}\n`;
      if (fundamentalData.pbRatio !== undefined) prompt += `- P/B Ratio: ${fundamentalData.pbRatio}\n`;
      if (fundamentalData.roe !== undefined) prompt += `- ROE: ${fundamentalData.roe}%\n`;
      if (fundamentalData.roa !== undefined) prompt += `- ROA: ${fundamentalData.roa}%\n`;
      if (fundamentalData.debtToEquity !== undefined) prompt += `- Debt/Equity: ${fundamentalData.debtToEquity}\n`;
      if (fundamentalData.dividendYield !== undefined) prompt += `- Dividend Yield: ${fundamentalData.dividendYield}%\n`;
      if (fundamentalData.sector) prompt += `- Sector: ${fundamentalData.sector}\n`;
    }

    // Add sentiment data
    if (sentimentData) {
      prompt += `\n**Sentiment Data:**\n`;
      if (sentimentData.newsSentiment) {
        prompt += `- News Sentiment: ${sentimentData.newsSentiment.overall} (Positive: ${sentimentData.newsSentiment.positive}%, Negative: ${sentimentData.newsSentiment.negative}%, Neutral: ${sentimentData.newsSentiment.neutral}%)\n`;
      }
      if (sentimentData.analystRecommendations) {
        prompt += `- Analyst Recommendations: Buy=${sentimentData.analystRecommendations.buy}, Hold=${sentimentData.analystRecommendations.hold}, Sell=${sentimentData.analystRecommendations.sell}\n`;
      }
    }

    // Add parameters
    if (parameters) {
      prompt += `\n**Analysis Parameters:**\n`;
      if (parameters.riskProfile) prompt += `- Risk Profile: ${parameters.riskProfile}\n`;
      if (parameters.investmentHorizon) prompt += `- Investment Horizon: ${parameters.investmentHorizon}\n`;
    }

    prompt += `\n**Please provide your analysis in the following JSON format:**\n`;
    prompt += `{
  "recommendation": "buy|hold|sell",
  "rating": 1-5,
  "targetPrice": number (optional),
  "stopLoss": number (optional),
  "confidenceLevel": 0-100,
  "reasoning": "detailed explanation",
  "keyPoints": ["point1", "point2", ...],
  "technicalInsights": "technical analysis summary (if applicable)",
  "fundamentalInsights": "fundamental analysis summary (if applicable)",
  "sentimentInsights": "sentiment analysis summary (if applicable)",
  "riskAssessment": "risk evaluation"
}\n`;

    return prompt;
  }

  private parseResponse(data: any, request: AIAnalysisRequest): AIAnalysisResponse {
    try {
      const content = data.choices?.[0]?.message?.content || '';
      
      // Try to extract JSON from the response
      let jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);
      
      // Validate and normalize the response
      const analysis: AIAnalysisResponse = {
        recommendation: this.validateRecommendation(parsed.recommendation),
        rating: this.validateRating(parsed.rating),
        targetPrice: parsed.targetPrice ? parseFloat(parsed.targetPrice) : undefined,
        stopLoss: parsed.stopLoss ? parseFloat(parsed.stopLoss) : undefined,
        confidenceLevel: this.validateConfidence(parsed.confidenceLevel),
        reasoning: parsed.reasoning || 'No reasoning provided',
        keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : undefined,
        technicalInsights: parsed.technicalInsights,
        fundamentalInsights: parsed.fundamentalInsights,
        sentimentInsights: parsed.sentimentInsights,
        riskAssessment: parsed.riskAssessment,
        modelVersion: this.config.model,
      };

      return analysis;
    } catch (error: any) {
      logger.error(`[DeepSeek] Error parsing response: ${error.message}`);
      // Return a fallback response
      return {
        recommendation: 'hold',
        rating: 3,
        confidenceLevel: 50,
        reasoning: 'Unable to parse AI response. Please try again.',
        modelVersion: this.config.model,
      };
    }
  }

  private validateRecommendation(rec: any): Recommendation {
    const normalized = String(rec).toLowerCase().trim();
    if (['buy', 'hold', 'sell'].includes(normalized)) {
      return normalized as Recommendation;
    }
    return 'hold';
  }

  private validateRating(rating: any): number {
    const num = parseInt(rating);
    if (isNaN(num) || num < 1 || num > 5) {
      return 3; // Default to neutral
    }
    return num;
  }

  private validateConfidence(confidence: any): number {
    const num = parseInt(confidence);
    if (isNaN(num) || num < 0 || num > 100) {
      return 50; // Default to moderate confidence
    }
    return num;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const deepSeekService = new DeepSeekService();