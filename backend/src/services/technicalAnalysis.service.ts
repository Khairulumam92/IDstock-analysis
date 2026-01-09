import { TechnicalData, AIAnalysisRequest } from '../types/analysis.types.js';
import { deepSeekService } from './deepseek.service.js';
import { AIAnalysisResponse } from '../types/analysis.types.js';

export class TechnicalAnalysisService {
  async analyze(technicalData: TechnicalData, parameters?: any): Promise<AIAnalysisResponse> {
    const request: AIAnalysisRequest = {
      stockCode: '', // Will be set by caller
      analysisType: 'technical',
      technicalData,
      parameters,
    };

    return await deepSeekService.generateAnalysis(request);
  }

  buildTechnicalPrompt(technicalData: TechnicalData): string {
    let prompt = `**ANALISIS TEKNIKAL MENDALAM**\n\n`;

    // Price Action Analysis
    prompt += `**Price Action:**\n`;
    prompt += `- Current Price: ${technicalData.currentPrice}\n`;
    prompt += `- Change: ${technicalData.change} (${technicalData.changePercent}%)\n`;
    prompt += `- Volume: ${technicalData.volume}\n\n`;

    // Technical Indicators
    if (technicalData.indicators) {
      prompt += `**Technical Indicators:**\n`;
      
      if (technicalData.indicators.rsi !== undefined) {
        prompt += `- RSI: ${technicalData.indicators.rsi}`;
        if (technicalData.indicators.rsi > 70) {
          prompt += ` (OVERBOUGHT - kemungkinan koreksi)`;
        } else if (technicalData.indicators.rsi < 30) {
          prompt += ` (OVERSOLD - kemungkinan rebound)`;
        }
        prompt += `\n`;
      }

      if (technicalData.indicators.movingAverages) {
        const ma = technicalData.indicators.movingAverages;
        prompt += `- Moving Averages:\n`;
        if (ma.sma20) prompt += `  * SMA 20: ${ma.sma20}\n`;
        if (ma.sma50) prompt += `  * SMA 50: ${ma.sma50}\n`;
        if (ma.sma200) prompt += `  * SMA 200: ${ma.sma200}\n`;
        
        // Identify trend
        if (ma.sma20 && ma.sma50 && ma.sma200) {
          if (ma.sma20 > ma.sma50 && ma.sma50 > ma.sma200) {
            prompt += `  * Trend: BULLISH (Golden Cross)\n`;
          } else if (ma.sma20 < ma.sma50 && ma.sma50 < ma.sma200) {
            prompt += `  * Trend: BEARISH (Death Cross)\n`;
          }
        }
      }

      if (technicalData.indicators.macd) {
        const macd = technicalData.indicators.macd;
        prompt += `- MACD: ${macd.value.toFixed(2)} (Signal: ${macd.signal.toFixed(2)}, Histogram: ${macd.histogram.toFixed(2)})\n`;
        if (macd.histogram > 0) {
          prompt += `  * Momentum: POSITIVE\n`;
        } else {
          prompt += `  * Momentum: NEGATIVE\n`;
        }
      }

      if (technicalData.indicators.bollingerBands) {
        const bb = technicalData.indicators.bollingerBands;
        prompt += `- Bollinger Bands: Upper=${bb.upper}, Middle=${bb.middle}, Lower=${bb.lower}\n`;
        if (technicalData.currentPrice > bb.upper) {
          prompt += `  * Price di atas upper band - kemungkinan overbought\n`;
        } else if (technicalData.currentPrice < bb.lower) {
          prompt += `  * Price di bawah lower band - kemungkinan oversold\n`;
        }
      }

      if (technicalData.indicators.supportLevels && technicalData.indicators.supportLevels.length > 0) {
        prompt += `- Support Levels: ${technicalData.indicators.supportLevels.join(', ')}\n`;
        prompt += `  * Support terdekat: ${technicalData.indicators.supportLevels[0]}\n`;
      }

      if (technicalData.indicators.resistanceLevels && technicalData.indicators.resistanceLevels.length > 0) {
        prompt += `- Resistance Levels: ${technicalData.indicators.resistanceLevels.join(', ')}\n`;
        prompt += `  * Resistance terdekat: ${technicalData.indicators.resistanceLevels[0]}\n`;
      }
    }

    // Price History Patterns
    if (technicalData.priceHistory && technicalData.priceHistory.length > 0) {
      prompt += `\n**Price Patterns:**\n`;
      const recent = technicalData.priceHistory.slice(-20);
      const prices = recent.map(p => p.close);
      
      // Identify patterns
      const isUptrend = prices[prices.length - 1] > prices[0];
      const volatility = this.calculateVolatility(prices);
      
      prompt += `- Trend: ${isUptrend ? 'UPTREND' : 'DOWNTREND'}\n`;
      prompt += `- Volatility: ${volatility > 0.05 ? 'TINGGI' : volatility > 0.02 ? 'SEDANG' : 'RENDAH'}\n`;
      
      // Volume analysis
      const avgVolume = recent.reduce((sum, p) => sum + p.volume, 0) / recent.length;
      if (technicalData.volume > avgVolume * 1.5) {
        prompt += `- Volume: ABNORMAL TINGGI (kemungkinan breakout atau reversal)\n`;
      } else if (technicalData.volume < avgVolume * 0.5) {
        prompt += `- Volume: ABNORMAL RENDAH (konsolidasi)\n`;
      }
    }

    prompt += `\n**Berikan analisis teknikal yang mendalam dengan:**\n`;
    prompt += `1. Identifikasi pola chart (head & shoulders, double top/bottom, triangle, dll)\n`;
    prompt += `2. Prediksi arah harga jangka pendek (1-5 hari) dan menengah (1-4 minggu)\n`;
    prompt += `3. Entry point yang optimal dengan risk-reward ratio\n`;
    prompt += `4. Stop loss dan take profit levels\n`;
    prompt += `5. Key levels untuk watch (support/resistance)\n`;
    prompt += `6. Risk assessment berdasarkan volatilitas dan volume\n`;

    return prompt;
  }

  private calculateVolatility(prices: number[]): number {
    if (prices.length < 2) return 0;
    
    const returns = [];
    for (let i = 1; i < prices.length; i++) {
      returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
    }
    
    const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length;
    
    return Math.sqrt(variance);
  }
}

export const technicalAnalysisService = new TechnicalAnalysisService();