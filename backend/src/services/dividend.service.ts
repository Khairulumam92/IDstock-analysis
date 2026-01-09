import pool from '../config/database.js';
import { emailService } from './email.service.js';
import { UserModel } from '../models/User.js';

export interface Dividend {
  id: string;
  stock_code: string;
  dividend_per_share: number;
  ex_dividend_date: Date;
  payment_date?: Date;
  record_date?: Date;
  dividend_type: 'cash' | 'stock' | 'property';
  currency: string;
  created_at: Date;
  updated_at: Date;
}

export interface UserDividendTracking {
  id: string;
  user_id: string;
  dividend_id: string;
  portfolio_holding_id?: string;
  quantity: number;
  total_dividend: number;
  received: boolean;
  received_at?: Date;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

const userModel = new UserModel(pool);

export class DividendService {

  async createDividend(dividendData: Omit<Dividend, 'id' | 'created_at' | 'updated_at'>): Promise<Dividend> {
    const query = `
      INSERT INTO dividends (stock_code, dividend_per_share, ex_dividend_date, payment_date, record_date, dividend_type, currency)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    const result = await pool.query<Dividend>(query, [
      dividendData.stock_code,
      dividendData.dividend_per_share,
      dividendData.ex_dividend_date,
      dividendData.payment_date || null,
      dividendData.record_date || null,
      dividendData.dividend_type,
      dividendData.currency,
    ]);

    // Notify users who hold this stock
    await this.notifyDividendHolders(result.rows[0]);

    return result.rows[0];
  }

  async getDividends(filters: {
    stockCode?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }): Promise<Dividend[]> {
    let query = 'SELECT * FROM dividends WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (filters.stockCode) {
      query += ` AND stock_code = $${paramIndex}`;
      params.push(filters.stockCode);
      paramIndex++;
    }

    if (filters.startDate) {
      query += ` AND ex_dividend_date >= $${paramIndex}`;
      params.push(filters.startDate);
      paramIndex++;
    }

    if (filters.endDate) {
      query += ` AND ex_dividend_date <= $${paramIndex}`;
      params.push(filters.endDate);
      paramIndex++;
    }

    query += ' ORDER BY ex_dividend_date DESC';

    if (filters.limit) {
      query += ` LIMIT $${paramIndex}`;
      params.push(filters.limit);
    }

    const result = await pool.query<Dividend>(query, params);
    return result.rows;
  }

  async trackUserDividend(
    userId: string,
    dividendId: string,
    quantity: number,
    portfolioHoldingId?: string
  ): Promise<UserDividendTracking> {
    // Get dividend info
    const dividend = await pool.query<Dividend>('SELECT * FROM dividends WHERE id = $1', [dividendId]);
    if (dividend.rows.length === 0) {
      throw new Error('Dividend not found');
    }

    const totalDividend = dividend.rows[0].dividend_per_share * quantity;

    const query = `
      INSERT INTO user_dividend_tracking (user_id, dividend_id, portfolio_holding_id, quantity, total_dividend)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const result = await pool.query<UserDividendTracking>(query, [
      userId,
      dividendId,
      portfolioHoldingId || null,
      quantity,
      totalDividend,
    ]);

    return result.rows[0];
  }

  async getUserDividends(userId: string, year?: number): Promise<UserDividendTracking[]> {
    let query = `
      SELECT udt.*, d.stock_code, d.dividend_per_share, d.ex_dividend_date, d.payment_date
      FROM user_dividend_tracking udt
      JOIN dividends d ON udt.dividend_id = d.id
      WHERE udt.user_id = $1
    `;
    const params: any[] = [userId];

    if (year) {
      query += ` AND EXTRACT(YEAR FROM d.ex_dividend_date) = $2`;
      params.push(year);
    }

    query += ' ORDER BY d.ex_dividend_date DESC';

    const result = await pool.query<UserDividendTracking & { stock_code: string; dividend_per_share: number; ex_dividend_date: Date; payment_date?: Date }>(query, params);
    return result.rows;
  }

  async markDividendReceived(trackingId: string, userId: string): Promise<void> {
    await pool.query(
      `UPDATE user_dividend_tracking 
       SET received = TRUE, received_at = NOW() 
       WHERE id = $1 AND user_id = $2`,
      [trackingId, userId]
    );
  }

  private async notifyDividendHolders(dividend: Dividend): Promise<void> {
    // Find all users who hold this stock
    const query = `
      SELECT DISTINCT u.id, u.email
      FROM users u
      JOIN portfolio_holdings ph ON ph.portfolio_id IN (
        SELECT id FROM portfolios WHERE user_id = u.id
      )
      WHERE ph.stock_code = $1
    `;
    const result = await pool.query<{ id: string; email: string }>(query, [dividend.stock_code]);

    for (const user of result.rows) {
      await emailService.sendDividendNotification(
        user.id,
        user.email,
        dividend.stock_code,
        dividend.dividend_per_share
      );
    }
  }
}

export const dividendService = new DividendService();