import { Pool } from 'pg';

export interface Watchlist {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  is_default: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface WatchlistItem {
  id: string;
  watchlist_id: string;
  stock_code: string;
  target_price?: number;
  alert_price?: number;
  notes?: string;
  added_at: Date;
}

export class WatchlistModel {
  constructor(private db: Pool) {}

  async create(watchlistData: Omit<Watchlist, 'id' | 'created_at' | 'updated_at'>): Promise<Watchlist> {
    const query = `
      INSERT INTO watchlists (user_id, name, description, is_default)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const values = [
      watchlistData.user_id,
      watchlistData.name,
      watchlistData.description || null,
      watchlistData.is_default || false,
    ];

    const result = await this.db.query<Watchlist>(query, values);
    return result.rows[0];
  }

  async findByUserId(userId: string): Promise<Watchlist[]> {
    const query = 'SELECT * FROM watchlists WHERE user_id = $1 ORDER BY created_at DESC';
    const result = await this.db.query<Watchlist>(query, [userId]);
    return result.rows;
  }

  async findById(id: string): Promise<Watchlist | null> {
    const query = 'SELECT * FROM watchlists WHERE id = $1';
    const result = await this.db.query<Watchlist>(query, [id]);
    return result.rows[0] || null;
  }

  async findDefaultByUserId(userId: string): Promise<Watchlist | null> {
    const query = 'SELECT * FROM watchlists WHERE user_id = $1 AND is_default = true LIMIT 1';
    const result = await this.db.query<Watchlist>(query, [userId]);
    return result.rows[0] || null;
  }

  async update(id: string, updates: Partial<Watchlist>): Promise<Watchlist> {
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
      UPDATE watchlists
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await this.db.query<Watchlist>(query, values);
    return result.rows[0];
  }

  async delete(id: string): Promise<void> {
    await this.db.query('DELETE FROM watchlists WHERE id = $1', [id]);
  }

  async addItem(itemData: Omit<WatchlistItem, 'id' | 'added_at'>): Promise<WatchlistItem> {
    // Check if item already exists
    const existing = await this.db.query(
      'SELECT * FROM watchlist_items WHERE watchlist_id = $1 AND stock_code = $2',
      [itemData.watchlist_id, itemData.stock_code]
    );

    if (existing.rows.length > 0) {
      throw new Error('Stock already exists in watchlist');
    }

    const query = `
      INSERT INTO watchlist_items (watchlist_id, stock_code, target_price, alert_price, notes)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const values = [
      itemData.watchlist_id,
      itemData.stock_code,
      itemData.target_price || null,
      itemData.alert_price || null,
      itemData.notes || null,
    ];

    const result = await this.db.query<WatchlistItem>(query, values);
    return result.rows[0];
  }

  async getItems(watchlistId: string): Promise<WatchlistItem[]> {
    const query = 'SELECT * FROM watchlist_items WHERE watchlist_id = $1 ORDER BY added_at DESC';
    const result = await this.db.query<WatchlistItem>(query, [watchlistId]);
    return result.rows;
  }

  async updateItem(id: string, updates: Partial<WatchlistItem>): Promise<WatchlistItem> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.target_price !== undefined) {
      fields.push(`target_price = $${paramIndex++}`);
      values.push(updates.target_price);
    }
    if (updates.alert_price !== undefined) {
      fields.push(`alert_price = $${paramIndex++}`);
      values.push(updates.alert_price);
    }
    if (updates.notes !== undefined) {
      fields.push(`notes = $${paramIndex++}`);
      values.push(updates.notes);
    }

    values.push(id);

    const query = `
      UPDATE watchlist_items
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await this.db.query<WatchlistItem>(query, values);
    return result.rows[0];
  }

  async deleteItem(id: string): Promise<void> {
    await this.db.query('DELETE FROM watchlist_items WHERE id = $1', [id]);
  }

  async deleteItemByStockCode(watchlistId: string, stockCode: string): Promise<void> {
    await this.db.query(
      'DELETE FROM watchlist_items WHERE watchlist_id = $1 AND stock_code = $2',
      [watchlistId, stockCode]
    );
  }

  async getItemsWithAlerts(): Promise<WatchlistItem[]> {
    // Get items that have alert prices set
    const query = `
      SELECT wi.*, w.user_id
      FROM watchlist_items wi
      JOIN watchlists w ON wi.watchlist_id = w.id
      WHERE wi.alert_price IS NOT NULL
    `;
    const result = await this.db.query<WatchlistItem & { user_id: string }>(query);
    return result.rows;
  }
}