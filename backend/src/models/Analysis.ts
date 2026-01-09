import { Pool } from 'pg';

export type AnalysisType = 'technical' | 'fundamental' | 'sentiment' | 'combined';
export type Recommendation = 'buy' | 'hold' | 'sell';

export interface Analysis {
  id: string;
  stock_code: string;
  analysis_type: AnalysisType;
  user_id?: string; // Optional - can be system-wide or user-specific
  recommendation: Recommendation;
  rating: number; // 1-5 scale
  target_price?: number;
  stop_loss?: number;
  confidence_level: number; // 0-100
  reasoning: string; // AI-generated analysis text
  key_points?: string[]; // JSON array of key points
  technical_data?: Record<string, any>; // JSON object with technical indicators
  fundamental_data?: Record<string, any>; // JSON object with fundamental metrics
  sentiment_score?: number; // -100 to 100
  model_version?: string; // DeepSeek model version used
  created_at: Date;
  expires_at?: Date; // Analysis validity period
}

export interface AnalysisHistory {
  id: string;
  analysis_id: string;
  stock_code: string;
  recommendation: Recommendation;
  target_price?: number;
  actual_price?: number; // Price at time of analysis
  created_at: Date;
}

export class AnalysisModel {
  constructor(private db: Pool) {}

  async create(analysisData: Omit<Analysis, 'id' | 'created_at'>): Promise<Analysis> {
    const query = `
      INSERT INTO analyses (
        stock_code, analysis_type, user_id, recommendation, rating,
        target_price, stop_loss, confidence_level, reasoning,
        key_points, technical_data, fundamental_data, sentiment_score,
        model_version, expires_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *
    `;
    const values = [
      analysisData.stock_code,
      analysisData.analysis_type,
      analysisData.user_id || null,
      analysisData.recommendation,
      analysisData.rating,
      analysisData.target_price || null,
      analysisData.stop_loss || null,
      analysisData.confidence_level,
      analysisData.reasoning,
      analysisData.key_points ? JSON.stringify(analysisData.key_points) : null,
      analysisData.technical_data ? JSON.stringify(analysisData.technical_data) : null,
      analysisData.fundamental_data ? JSON.stringify(analysisData.fundamental_data) : null,
      analysisData.sentiment_score || null,
      analysisData.model_version || null,
      analysisData.expires_at || null,
    ];

    const result = await this.db.query<any>(query, values);
    return this.parseAnalysis(result.rows[0]);
  }

  async findByStockCode(stockCode: string, limit = 10): Promise<Analysis[]> {
    const query = `
      SELECT * FROM analyses
      WHERE stock_code = $1
        AND (expires_at IS NULL OR expires_at > NOW())
      ORDER BY created_at DESC
      LIMIT $2
    `;
    const result = await this.db.query<any>(query, [stockCode, limit]);
    return result.rows.map(row => this.parseAnalysis(row));
  }

  async findLatestByStockCode(stockCode: string, analysisType?: AnalysisType): Promise<Analysis | null> {
    let query = `
      SELECT * FROM analyses
      WHERE stock_code = $1
        AND (expires_at IS NULL OR expires_at > NOW())
    `;
    const params: any[] = [stockCode];
    
    if (analysisType) {
      query += ' AND analysis_type = $2';
      params.push(analysisType);
    }
    
    query += ' ORDER BY created_at DESC LIMIT 1';

    const result = await this.db.query<any>(query, params);
    return result.rows.length > 0 ? this.parseAnalysis(result.rows[0]) : null;
  }

  async findById(id: string): Promise<Analysis | null> {
    const query = 'SELECT * FROM analyses WHERE id = $1';
    const result = await this.db.query<any>(query, [id]);
    return result.rows.length > 0 ? this.parseAnalysis(result.rows[0]) : null;
  }

  async findByUserId(userId: string, limit = 50): Promise<Analysis[]> {
    const query = `
      SELECT * FROM analyses
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT $2
    `;
    const result = await this.db.query<any>(query, [userId, limit]);
    return result.rows.map(row => this.parseAnalysis(row));
  }

  async saveHistory(historyData: Omit<AnalysisHistory, 'id' | 'created_at'>): Promise<AnalysisHistory> {
    const query = `
      INSERT INTO analysis_history (analysis_id, stock_code, recommendation, target_price, actual_price)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const values = [
      historyData.analysis_id,
      historyData.stock_code,
      historyData.recommendation,
      historyData.target_price || null,
      historyData.actual_price || null,
    ];

    const result = await this.db.query<AnalysisHistory>(query, values);
    return result.rows[0];
  }

  async getHistory(analysisId: string): Promise<AnalysisHistory[]> {
    const query = 'SELECT * FROM analysis_history WHERE analysis_id = $1 ORDER BY created_at DESC';
    const result = await this.db.query<AnalysisHistory>(query, [analysisId]);
    return result.rows;
  }

  private parseAnalysis(row: any): Analysis {
    return {
      ...row,
      key_points: row.key_points ? JSON.parse(row.key_points) : undefined,
      technical_data: row.technical_data ? JSON.parse(row.technical_data) : undefined,
      fundamental_data: row.fundamental_data ? JSON.parse(row.fundamental_data) : undefined,
    };
  }

  async deleteExpired(): Promise<number> {
    const result = await this.db.query(
      'DELETE FROM analyses WHERE expires_at IS NOT NULL AND expires_at < NOW()'
    );
    return result.rowCount || 0;
  }
}