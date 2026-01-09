import { Pool } from 'pg';

export type TradeType = 'buy' | 'sell';
export type TradeStatus = 'open' | 'closed' | 'cancelled';

export interface Trade {
  id: string;
  user_id: string;
  stock_code: string;
  trade_type: TradeType;
  entry_price: number;
  entry_date: Date;
  quantity: number;
  exit_price?: number;
  exit_date?: Date;
  stop_loss?: number;
  take_profit?: number;
  fee?: number;
  notes?: string;
  status: TradeStatus;
  tags?: string[];
  strategy?: string;
  created_at: Date;
  updated_at: Date;
}

export interface TradePerformance {
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  win_rate: number;
  total_profit: number;
  total_loss: number;
  net_profit: number;
  average_profit: number;
  average_loss: number;
  profit_factor: number;
  largest_win: number;
  largest_loss: number;
  average_holding_period: number; // in days
}

export class TradeModel {
  constructor(private db: Pool) {}

  async create(tradeData: Omit<Trade, 'id' | 'created_at' | 'updated_at'>): Promise<Trade> {
    const query = `
      INSERT INTO trades (
        user_id, stock_code, trade_type, entry_price, entry_date,
        quantity, exit_price, exit_date, stop_loss, take_profit,
        fee, notes, status, tags, strategy
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *
    `;
    const values = [
      tradeData.user_id,
      tradeData.stock_code,
      tradeData.trade_type,
      tradeData.entry_price,
      tradeData.entry_date,
      tradeData.quantity,
      tradeData.exit_price || null,
      tradeData.exit_date || null,
      tradeData.stop_loss || null,
      tradeData.take_profit || null,
      tradeData.fee || 0,
      tradeData.notes || null,
      tradeData.status || 'open',
      tradeData.tags ? JSON.stringify(tradeData.tags) : null,
      tradeData.strategy || null,
    ];

    const result = await this.db.query<any>(query, values);
    return this.parseTrade(result.rows[0]);
  }

  async findByUserId(userId: string, limit = 100): Promise<Trade[]> {
    const query = `
      SELECT * FROM trades
      WHERE user_id = $1
      ORDER BY entry_date DESC
      LIMIT $2
    `;
    const result = await this.db.query<any>(query, [userId, limit]);
    return result.rows.map(row => this.parseTrade(row));
  }

  async findById(id: string): Promise<Trade | null> {
    const query = 'SELECT * FROM trades WHERE id = $1';
    const result = await this.db.query<any>(query, [id]);
    return result.rows.length > 0 ? this.parseTrade(result.rows[0]) : null;
  }

  async findOpenTrades(userId: string): Promise<Trade[]> {
    const query = `
      SELECT * FROM trades
      WHERE user_id = $1 AND status = 'open'
      ORDER BY entry_date DESC
    `;
    const result = await this.db.query<any>(query, [userId]);
    return result.rows.map(row => this.parseTrade(row));
  }

  async update(id: string, updates: Partial<Trade>): Promise<Trade> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.exit_price !== undefined) {
      fields.push(`exit_price = $${paramIndex++}`);
      values.push(updates.exit_price);
    }
    if (updates.exit_date !== undefined) {
      fields.push(`exit_date = $${paramIndex++}`);
      values.push(updates.exit_date);
    }
    if (updates.stop_loss !== undefined) {
      fields.push(`stop_loss = $${paramIndex++}`);
      values.push(updates.stop_loss);
    }
    if (updates.take_profit !== undefined) {
      fields.push(`take_profit = $${paramIndex++}`);
      values.push(updates.take_profit);
    }
    if (updates.status !== undefined) {
      fields.push(`status = $${paramIndex++}`);
      values.push(updates.status);
    }
    if (updates.notes !== undefined) {
      fields.push(`notes = $${paramIndex++}`);
      values.push(updates.notes);
    }
    if (updates.tags !== undefined) {
      fields.push(`tags = $${paramIndex++}`);
      values.push(JSON.stringify(updates.tags));
    }
    if (updates.strategy !== undefined) {
      fields.push(`strategy = $${paramIndex++}`);
      values.push(updates.strategy);
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE trades
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await this.db.query<any>(query, values);
    return this.parseTrade(result.rows[0]);
  }

  async delete(id: string): Promise<void> {
    await this.db.query('DELETE FROM trades WHERE id = $1', [id]);
  }

  async getPerformance(userId: string, startDate?: Date, endDate?: Date): Promise<TradePerformance> {
    let query = `
      SELECT 
        COUNT(*) as total_trades,
        COUNT(CASE WHEN (exit_price - entry_price) * quantity * CASE WHEN trade_type = 'buy' THEN 1 ELSE -1 END > 0 THEN 1 END) as winning_trades,
        COUNT(CASE WHEN (exit_price - entry_price) * quantity * CASE WHEN trade_type = 'buy' THEN 1 ELSE -1 END < 0 THEN 1 END) as losing_trades,
        SUM(CASE WHEN (exit_price - entry_price) * quantity * CASE WHEN trade_type = 'buy' THEN 1 ELSE -1 END > 0 
            THEN (exit_price - entry_price) * quantity * CASE WHEN trade_type = 'buy' THEN 1 ELSE -1 END - COALESCE(fee, 0)
            ELSE 0 END) as total_profit,
        SUM(CASE WHEN (exit_price - entry_price) * quantity * CASE WHEN trade_type = 'buy' THEN 1 ELSE -1 END < 0 
            THEN ABS((exit_price - entry_price) * quantity * CASE WHEN trade_type = 'buy' THEN 1 ELSE -1 END) + COALESCE(fee, 0)
            ELSE 0 END) as total_loss,
        MAX(CASE WHEN (exit_price - entry_price) * quantity * CASE WHEN trade_type = 'buy' THEN 1 ELSE -1 END > 0 
            THEN (exit_price - entry_price) * quantity * CASE WHEN trade_type = 'buy' THEN 1 ELSE -1 END - COALESCE(fee, 0)
            ELSE 0 END) as largest_win,
        MIN(CASE WHEN (exit_price - entry_price) * quantity * CASE WHEN trade_type = 'buy' THEN 1 ELSE -1 END < 0 
            THEN (exit_price - entry_price) * quantity * CASE WHEN trade_type = 'buy' THEN 1 ELSE -1 END - COALESCE(fee, 0)
            ELSE 0 END) as largest_loss,
        AVG(EXTRACT(EPOCH FROM (exit_date - entry_date)) / 86400) as avg_holding_days
      FROM trades
      WHERE user_id = $1 AND status = 'closed' AND exit_price IS NOT NULL
    `;
    
    const params: any[] = [userId];
    
    if (startDate) {
      query += ` AND entry_date >= $${params.length + 1}`;
      params.push(startDate);
    }
    if (endDate) {
      query += ` AND entry_date <= $${params.length + 1}`;
      params.push(endDate);
    }

    const result = await this.db.query(query, params);
    const row = result.rows[0];

    const totalTrades = parseInt(row.total_trades) || 0;
    const winningTrades = parseInt(row.winning_trades) || 0;
    const losingTrades = parseInt(row.losing_trades) || 0;
    const totalProfit = parseFloat(row.total_profit) || 0;
    const totalLoss = parseFloat(row.total_loss) || 0;
    const netProfit = totalProfit - totalLoss;
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
    const profitFactor = totalLoss > 0 ? totalProfit / totalLoss : totalProfit > 0 ? Infinity : 0;

    return {
      total_trades: totalTrades,
      winning_trades: winningTrades,
      losing_trades: losingTrades,
      win_rate: winRate,
      total_profit: totalProfit,
      total_loss: totalLoss,
      net_profit: netProfit,
      average_profit: winningTrades > 0 ? totalProfit / winningTrades : 0,
      average_loss: losingTrades > 0 ? totalLoss / losingTrades : 0,
      profit_factor: profitFactor,
      largest_win: parseFloat(row.largest_win) || 0,
      largest_loss: parseFloat(row.largest_loss) || 0,
      average_holding_period: parseFloat(row.avg_holding_days) || 0,
    };
  }

  private parseTrade(row: any): Trade {
    return {
      ...row,
      tags: row.tags ? JSON.parse(row.tags) : undefined,
    };
  }
}