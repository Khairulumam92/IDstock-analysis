import { SentimentData, AIAnalysisRequest } from '../types/analysis.types.js';
import { deepSeekService } from './deepseek.service.js';
import { AIAnalysisResponse } from '../types/analysis.types.js';
import axios from 'axios';

export class SentimentAnalysisService {
  private newsApiKey: string;
  private newsApiUrl: string;

  constructor() {
    this.newsApiKey = process.env.NEWS_API_KEY || 'placeholder';
    this.newsApiUrl = process.env.NEWS_API_URL || 'https://newsapi.org/v2';
  }

  async analyze(sentimentData: SentimentData, stockCode: string, parameters?: any): Promise<AIAnalysisResponse> {
    // Fetch latest news if not provided
    if (!sentimentData.newsSentiment) {
      const news = await this.fetchNews(stockCode);
      if (news) {
        sentimentData.newsSentiment = this.analyzeNewsSentiment(news);
      }
    }

    const request: AIAnalysisRequest = {
      stockCode,
      analysisType: 'sentiment',
      sentimentData,
      parameters,
    };

    return await deepSeekService.generateAnalysis(request);
  }

  async fetchNews(stockCode: string, limit: number = 10): Promise<any[]> {
    if (this.newsApiKey === 'placeholder') {
      // Return placeholder news
      return [];
    }

    try {
      const response = await axios.get(`${this.newsApiUrl}/everything`, {
        params: {
          q: `${stockCode} OR "saham ${stockCode}" OR "stock ${stockCode}"`,
          language: 'id,en',
          sortBy: 'publishedAt',
          pageSize: limit,
          apiKey: this.newsApiKey,
        },
      });

      return response.data.articles || [];
    } catch (error: any) {
      console.error(`[Sentiment Analysis] Error fetching news for ${stockCode}:`, error.message);
      return [];
    }
  }

  analyzeNewsSentiment(news: any[]): {
    positive: number;
    negative: number;
    neutral: number;
    overall: number;
  } {
    if (news.length === 0) {
      return {
        positive: 33,
        negative: 33,
        neutral: 34,
        overall: 0,
      };
    }

    // Simple sentiment analysis based on keywords
    // In production, use proper NLP or sentiment analysis API
    let positiveCount = 0;
    let negativeCount = 0;
    let neutralCount = 0;

    const positiveKeywords = [
      'naik', 'meningkat', 'growth', 'profit', 'untung', 'bullish', 'buy', 'rekomendasi beli',
      'positive', 'baik', 'kuat', 'optimis', 'target harga', 'upgrade'
    ];

    const negativeKeywords = [
      'turun', 'menurun', 'loss', 'rugi', 'bearish', 'sell', 'rekomendasi jual',
      'negative', 'buruk', 'lemah', 'pesimis', 'downgrade', 'risiko'
    ];

    news.forEach((article: any) => {
      const text = `${article.title} ${article.description || ''}`.toLowerCase();
      
      const positiveMatches = positiveKeywords.filter(kw => text.includes(kw)).length;
      const negativeMatches = negativeKeywords.filter(kw => text.includes(kw)).length;

      if (positiveMatches > negativeMatches) {
        positiveCount++;
      } else if (negativeMatches > positiveMatches) {
        negativeCount++;
      } else {
        neutralCount++;
      }
    });

    const total = news.length;
    const positive = Math.round((positiveCount / total) * 100);
    const negative = Math.round((negativeCount / total) * 100);
    const neutral = 100 - positive - negative;

    // Calculate overall sentiment (-100 to 100)
    const overall = positive - negative;

    return {
      positive,
      negative,
      neutral,
      overall,
    };
  }

  buildSentimentPrompt(sentimentData: SentimentData, stockCode: string): string {
    let prompt = `**ANALISIS SENTIMEN PASAR**\n\n`;
    prompt += `Analisis sentimen untuk saham ${stockCode}:\n\n`;

    // News Sentiment
    if (sentimentData.newsSentiment) {
      prompt += `**Sentimen Berita:**\n`;
      prompt += `- Positif: ${sentimentData.newsSentiment.positive}%\n`;
      prompt += `- Negatif: ${sentimentData.newsSentiment.negative}%\n`;
      prompt += `- Netral: ${sentimentData.newsSentiment.neutral}%\n`;
      prompt += `- Overall Score: ${sentimentData.newsSentiment.overall} (range: -100 to 100)\n\n`;

      if (sentimentData.newsSentiment.overall > 30) {
        prompt += `→ Sentimen SANGAT POSITIF - momentum bullish kuat\n`;
      } else if (sentimentData.newsSentiment.overall > 10) {
        prompt += `→ Sentimen POSITIF - cenderung bullish\n`;
      } else if (sentimentData.newsSentiment.overall < -30) {
        prompt += `→ Sentimen SANGAT NEGATIF - momentum bearish kuat\n`;
      } else if (sentimentData.newsSentiment.overall < -10) {
        prompt += `→ Sentimen NEGATIF - cenderung bearish\n`;
      } else {
        prompt += `→ Sentimen NETRAL - mixed signals\n`;
      }
    }

    // Social Sentiment
    if (sentimentData.socialSentiment) {
      prompt += `\n**Sentimen Media Sosial:**\n`;
      prompt += `- Positif: ${sentimentData.socialSentiment.positive}%\n`;
      prompt += `- Negatif: ${sentimentData.socialSentiment.negative}%\n`;
      prompt += `- Overall: ${sentimentData.socialSentiment.overall}\n\n`;
    }

    // Analyst Recommendations
    if (sentimentData.analystRecommendations) {
      prompt += `\n**Rekomendasi Analis:**\n`;
      prompt += `- Buy: ${sentimentData.analystRecommendations.buy}\n`;
      prompt += `- Hold: ${sentimentData.analystRecommendations.hold}\n`;
      prompt += `- Sell: ${sentimentData.analystRecommendations.sell}\n\n`;

      const total = 
        sentimentData.analystRecommendations.buy +
        sentimentData.analystRecommendations.hold +
        sentimentData.analystRecommendations.sell;

      if (total > 0) {
        const buyPercent = (sentimentData.analystRecommendations.buy / total) * 100;
        if (buyPercent > 60) {
          prompt += `→ Analis SANGAT BULLISH (${buyPercent.toFixed(0)}% rekomendasi beli)\n`;
        } else if (buyPercent < 30) {
          prompt += `→ Analis BEARISH (hanya ${buyPercent.toFixed(0)}% rekomendasi beli)\n`;
        }
      }
    }

    prompt += `\n**Berikan analisis sentimen yang mendalam dengan:**\n`;
    prompt += `1. Interpretasi sentimen pasar saat ini\n`;
    prompt += `2. Potensi dampak sentimen terhadap harga saham\n`;
    prompt += `3. Identifikasi faktor-faktor yang mempengaruhi sentimen\n`;
    prompt += `4. Prediksi perubahan sentimen jangka pendek\n`;
    prompt += `5. Rekomendasi berdasarkan sentimen (buy/hold/sell)\n`;
    prompt += `6. Risk warning jika sentimen sangat negatif atau positif (FOMO/Fear)\n`;

    return prompt;
  }
}

export const sentimentAnalysisService = new SentimentAnalysisService();