import { FundamentalData, AIAnalysisRequest } from '../types/analysis.types.js';
import { deepSeekService } from './deepseek.service.js';
import { AIAnalysisResponse } from '../types/analysis.types.js';

export class FundamentalAnalysisService {
  async analyze(fundamentalData: FundamentalData, parameters?: any): Promise<AIAnalysisResponse> {
    const request: AIAnalysisRequest = {
      stockCode: '', // Will be set by caller
      analysisType: 'fundamental',
      fundamentalData,
      parameters,
    };

    return await deepSeekService.generateAnalysis(request);
  }

  buildFundamentalPrompt(fundamentalData: FundamentalData): string {
    let prompt = `**ANALISIS FUNDAMENTAL MENDALAM**\n\n`;

    // Valuation Metrics
    prompt += `**Valuation Metrics:**\n`;
    if (fundamentalData.marketCap) {
      prompt += `- Market Cap: Rp ${this.formatNumber(fundamentalData.marketCap)}\n`;
    }
    if (fundamentalData.peRatio !== undefined) {
      prompt += `- P/E Ratio: ${fundamentalData.peRatio}`;
      if (fundamentalData.peRatio < 10) {
        prompt += ` (UNDERVALUED - potensi bagus)`;
      } else if (fundamentalData.peRatio > 25) {
        prompt += ` (OVERVALUED - hati-hati)`;
      } else {
        prompt += ` (FAIR VALUE)`;
      }
      prompt += `\n`;
    }
    if (fundamentalData.pbRatio !== undefined) {
      prompt += `- P/B Ratio: ${fundamentalData.pbRatio}`;
      if (fundamentalData.pbRatio < 1) {
        prompt += ` (UNDERVALUED - trading di bawah book value)`;
      } else if (fundamentalData.pbRatio > 3) {
        prompt += ` (OVERVALUED)`;
      }
      prompt += `\n`;
    }
    if (fundamentalData.eps !== undefined) {
      prompt += `- EPS: Rp ${this.formatNumber(fundamentalData.eps)}\n`;
    }

    // Profitability
    prompt += `\n**Profitability:**\n`;
    if (fundamentalData.roe !== undefined) {
      prompt += `- ROE: ${fundamentalData.roe}%`;
      if (fundamentalData.roe > 15) {
        prompt += ` (EXCELLENT - efisiensi modal tinggi)`;
      } else if (fundamentalData.roe > 10) {
        prompt += ` (GOOD)`;
      } else if (fundamentalData.roe < 5) {
        prompt += ` (POOR - efisiensi rendah)`;
      }
      prompt += `\n`;
    }
    if (fundamentalData.roa !== undefined) {
      prompt += `- ROA: ${fundamentalData.roa}%`;
      if (fundamentalData.roa > 10) {
        prompt += ` (EXCELLENT)`;
      } else if (fundamentalData.roa < 3) {
        prompt += ` (POOR)`;
      }
      prompt += `\n`;
    }

    // Financial Health
    prompt += `\n**Financial Health:**\n`;
    if (fundamentalData.debtToEquity !== undefined) {
      prompt += `- Debt/Equity: ${fundamentalData.debtToEquity}`;
      if (fundamentalData.debtToEquity > 1) {
        prompt += ` (HIGH DEBT - risiko tinggi)`;
      } else if (fundamentalData.debtToEquity < 0.3) {
        prompt += ` (LOW DEBT - konservatif)`;
      } else {
        prompt += ` (MODERATE)`;
      }
      prompt += `\n`;
    }
    if (fundamentalData.currentRatio !== undefined) {
      prompt += `- Current Ratio: ${fundamentalData.currentRatio}`;
      if (fundamentalData.currentRatio > 2) {
        prompt += ` (STRONG liquidity)`;
      } else if (fundamentalData.currentRatio < 1) {
        prompt += ` (WEAK liquidity - mungkin kesulitan bayar hutang jangka pendek)`;
      }
      prompt += `\n`;
    }

    // Dividend
    if (fundamentalData.dividendYield !== undefined) {
      prompt += `\n**Dividend:**\n`;
      prompt += `- Dividend Yield: ${fundamentalData.dividendYield}%`;
      if (fundamentalData.dividendYield > 5) {
        prompt += ` (HIGH YIELD - bagus untuk income investor)`;
      } else if (fundamentalData.dividendYield < 1) {
        prompt += ` (LOW YIELD - growth stock)`;
      }
      prompt += `\n`;
    }

    // Financial Performance
    if (fundamentalData.revenue !== undefined || fundamentalData.netIncome !== undefined) {
      prompt += `\n**Financial Performance:**\n`;
      if (fundamentalData.revenue) {
        prompt += `- Revenue: Rp ${this.formatNumber(fundamentalData.revenue)}\n`;
      }
      if (fundamentalData.netIncome) {
        prompt += `- Net Income: Rp ${this.formatNumber(fundamentalData.netIncome)}\n`;
        if (fundamentalData.revenue) {
          const margin = (fundamentalData.netIncome / fundamentalData.revenue) * 100;
          prompt += `- Profit Margin: ${margin.toFixed(2)}%`;
          if (margin > 20) {
            prompt += ` (EXCELLENT)`;
          } else if (margin < 5) {
            prompt += ` (LOW)`;
          }
          prompt += `\n`;
        }
      }
    }

    // Sector & Industry
    if (fundamentalData.sector) {
      prompt += `\n**Sector:** ${fundamentalData.sector}\n`;
    }

    prompt += `\n**Berikan analisis fundamental yang mendalam dengan:**\n`;
    prompt += `1. Valuasi saham (apakah murah, mahal, atau fair value)\n`;
    prompt += `2. Kualitas perusahaan berdasarkan profitability metrics\n`;
    prompt += `3. Financial health dan sustainability\n`;
    prompt += `4. Perbandingan dengan industri/sektor\n`;
    prompt += `5. Prospek jangka panjang (1-3 tahun)\n`;
    prompt += `6. Target harga berdasarkan valuasi (DCF, P/E, P/B)\n`;
    prompt += `7. Risk factors yang perlu diperhatikan\n`;

    return prompt;
  }

  private formatNumber(num: number): string {
    return new Intl.NumberFormat('id-ID').format(num);
  }
}

export const fundamentalAnalysisService = new FundamentalAnalysisService();