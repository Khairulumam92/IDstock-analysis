import pool from '../config/database.js';
import { stockDataService } from './stockData.service.js';
import { emailService } from './email.service.js';
import { UserModel } from '../models/User.js';

export interface PriceAlert {
  id: string;
  user_id: string;
  watchlist_item_id?: string;
  stock_code: string;
  alert_type: 'above' | 'below' | 'change_percent';
  target_price?: number;
  change_percent?: number;
  is_active: boolean;
  last_triggered_at?: Date;
  created_at: Date;
  updated_at: Date;
}

const userModel = new UserModel(pool);

export class PriceAlertService {

  async createAlert(alertData: Omit<PriceAlert, 'id' | 'is_active' | 'last_triggered_at' | 'created_at' | 'updated_at'>): Promise<PriceAlert> {
    const query = `
      INSERT INTO price_alerts (user_id, watchlist_item_id, stock_code, alert_type, target_price, change_percent)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const result = await pool.query<PriceAlert>(query, [
      alertData.user_id,
      alertData.watchlist_item_id || null,
      alertData.stock_code,
      alertData.alert_type,
      alertData.target_price || null,
      alertData.change_percent || null,
    ]);
    return result.rows[0];
  }

  async getActiveAlerts(): Promise<PriceAlert[]> {
    const query = `
      SELECT * FROM price_alerts
      WHERE is_active = TRUE
    `;
    const result = await pool.query<PriceAlert>(query);
    return result.rows;
  }

  async checkAndTriggerAlerts(): Promise<void> {
    const activeAlerts = await this.getActiveAlerts();
    
    for (const alert of activeAlerts) {
      try {
        const stockPrice = await stockDataService.getStockPrice(alert.stock_code);
        if (!stockPrice) continue;

        let shouldTrigger = false;

        if (alert.alert_type === 'above' && alert.target_price && stockPrice.price >= alert.target_price) {
          shouldTrigger = true;
        } else if (alert.alert_type === 'below' && alert.target_price && stockPrice.price <= alert.target_price) {
          shouldTrigger = true;
        } else if (alert.alert_type === 'change_percent' && alert.change_percent) {
          const changePercent = stockPrice.changePercent || 0;
          if (Math.abs(changePercent) >= Math.abs(alert.change_percent)) {
            shouldTrigger = true;
          }
        }

        if (shouldTrigger) {
          const user = await userModel.findById(alert.user_id);
          if (user) {
            await emailService.sendPriceAlert(
              alert.user_id,
              user.email,
              alert.stock_code,
              stockPrice.price,
              alert.target_price || stockPrice.price,
              alert.alert_type === 'above' ? 'above' : 'below'
            );

            // Update alert
            await pool.query(
              `UPDATE price_alerts SET last_triggered_at = NOW(), is_active = FALSE WHERE id = $1`,
              [alert.id]
            );
          }
        }
      } catch (error) {
        console.error(`Error checking alert ${alert.id}:`, error);
      }
    }
  }

  async getUserAlerts(userId: string): Promise<PriceAlert[]> {
    const query = `
      SELECT * FROM price_alerts
      WHERE user_id = $1
      ORDER BY created_at DESC
    `;
    const result = await pool.query<PriceAlert>(query, [userId]);
    return result.rows;
  }

  async deactivateAlert(alertId: string, userId: string): Promise<void> {
    await pool.query(
      `UPDATE price_alerts SET is_active = FALSE WHERE id = $1 AND user_id = $2`,
      [alertId, userId]
    );
  }
}

export const priceAlertService = new PriceAlertService();