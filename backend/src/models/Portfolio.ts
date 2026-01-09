import { Pool } from 'pg';

export interface Portfolio {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  is_default: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface PortfolioHolding {
  id: string;
  portfolio_id: string;
  stock_code: string;
  quantity: number;
  average_price: number;
  current_price?: number;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface PortfolioTransaction {
  id: string;
  portfolio_id: string;
  holding_id?: string;
  stock_code: string;
  transaction_type: 'buy' | 'sell';
  quantity: number;
  price: number;
  fee?: number;
  transaction_date: Date;
  notes?: string;
  created_at: Date;
}

export class PortfolioModel {
  constructor(private db: Pool) {}

  async create(portfolioData: Omit<Portfolio, 'id' | 'created_at' | 'updated_at'>): Promise<Portfolio> {
    const query = `
      INSERT INTO portfolios (user_id, name, description, is_default)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const values = [
      portfolioData.user_id,
      portfolioData.name,
      portfolioData.description || null,
      portfolioData.is_default || false,
    ];

    const result = await this.db.query<Portfolio>(query, values);
    return result.rows[0];
  }

  async findByUserId(userId: string): Promise<Portfolio[]> {
    const query = 'SELECT * FROM portfolios WHERE user_id = $1 ORDER BY created_at DESC';
    const result = await this.db.query<Portfolio>(query, [userId]);
    return result.rows;
  }

  async findById(id: string): Promise<Portfolio | null> {
    const query = 'SELECT * FROM portfolios WHERE id = $1';
    const result = await this.db.query<Portfolio>(query, [id]);
    return result.rows[0] || null;
  }

  async update(id: string, updates: Partial<Portfolio>): Promise<Portfolio> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.name) {
      fields.push(`name = $${paramIndex++}`);
      values.push(updates.name);
    }
    if (updates.description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(updates.description);
    }
    if (updates.is_default !== undefined) {
      fields.push(`is_default = $${paramIndex++}`);
      values.push(updates.is_default);
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE portfolios
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await this.db.query<Portfolio>(query, values);
    return result.rows[0];
  }

  async delete(id: string): Promise<void> {
    await this.db.query('DELETE FROM portfolios WHERE id = $1', [id]);
  }

  async addHolding(holdingData: Omit<PortfolioHolding, 'id' | 'created_at' | 'updated_at'>): Promise<PortfolioHolding> {
    const query = `
      INSERT INTO portfolio_holdings (portfolio_id, stock_code, quantity, average_price, current_price, notes)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const values = [
      holdingData.portfolio_id,
      holdingData.stock_code,
      holdingData.quantity,
      holdingData.average_price,
      holdingData.current_price || null,
      holdingData.notes || null,
    ];

    const result = await this.db.query<PortfolioHolding>(query, values);
    return result.rows[0];
  }

  async getHoldings(portfolioId: string): Promise<PortfolioHolding[]> {
    const query = 'SELECT * FROM portfolio_holdings WHERE portfolio_id = $1 ORDER BY created_at DESC';
    const result = await this.db.query<PortfolioHolding>(query, [portfolioId]);
    return result.rows;
  }

  async updateHolding(id: string, updates: Partial<PortfolioHolding>): Promise<PortfolioHolding> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.quantity !== undefined) {
      fields.push(`quantity = $${paramIndex++}`);
      values.push(updates.quantity);
    }
    if (updates.average_price !== undefined) {
      fields.push(`average_price = $${paramIndex++}`);
      values.push(updates.average_price);
    }
    if (updates.current_price !== undefined) {
      fields.push(`current_price = $${paramIndex++}`);
      values.push(updates.current_price);
    }
    if (updates.notes !== undefined) {
      fields.push(`notes = $${paramIndex++}`);
      values.push(updates.notes);
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE portfolio_holdings
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await this.db.query<PortfolioHolding>(query, values);
    return result.rows[0];
  }

  async deleteHolding(id: string): Promise<void> {
    await this.db.query('DELETE FROM portfolio_holdings WHERE id = $1', [id]);
  }

  async addTransaction(transactionData: Omit<PortfolioTransaction, 'id' | 'created_at'>): Promise<PortfolioTransaction> {
    const query = `
      INSERT INTO portfolio_transactions (portfolio_id, holding_id, stock_code, transaction_type, quantity, price, fee, transaction_date, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;
    const values = [
      transactionData.portfolio_id,
      transactionData.holding_id || null,
      transactionData.stock_code,
      transactionData.transaction_type,
      transactionData.quantity,
      transactionData.price,
      transactionData.fee || 0,
      transactionData.transaction_date,
      transactionData.notes || null,
    ];

    const result = await this.db.query<PortfolioTransaction>(query, values);
    return result.rows[0];
  }

  async getTransactions(portfolioId: string, limit = 100): Promise<PortfolioTransaction[]> {
    const query = `
      SELECT * FROM portfolio_transactions
      WHERE portfolio_id = $1
      ORDER BY transaction_date DESC
      LIMIT $2
    `;
    const result = await this.db.query<PortfolioTransaction>(query, [portfolioId, limit]);
    return result.rows;
  }
}