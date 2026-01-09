import pool from '../config/database.js';

export interface PremiumSubscription {
  id: string;
  user_id: string;
  plan: 'basic' | 'premium' | 'enterprise';
  status: 'active' | 'cancelled' | 'expired';
  started_at: Date;
  expires_at?: Date;
  cancelled_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export class PremiumService {
  async createSubscription(userId: string, plan: 'basic' | 'premium' | 'enterprise', expiresAt?: Date): Promise<PremiumSubscription> {
    const query = `
      INSERT INTO premium_subscriptions (user_id, plan, expires_at)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    const result = await pool.query<PremiumSubscription>(query, [userId, plan, expiresAt || null]);
    
    // Update user role
    await pool.query(
      `UPDATE users SET role = $1, premium_expires_at = $2 WHERE id = $3`,
      [plan === 'basic' ? 'user' : 'premium', expiresAt || null, userId]
    );
    
    return result.rows[0];
  }

  async getUserSubscription(userId: string): Promise<PremiumSubscription | null> {
    const query = `
      SELECT * FROM premium_subscriptions
      WHERE user_id = $1 AND status = 'active'
      ORDER BY created_at DESC
      LIMIT 1
    `;
    const result = await pool.query<PremiumSubscription>(query, [userId]);
    return result.rows[0] || null;
  }

  async isPremium(userId: string): Promise<boolean> {
    const subscription = await this.getUserSubscription(userId);
    if (!subscription) return false;
    
    if (subscription.expires_at && new Date(subscription.expires_at) < new Date()) {
      // Expired, update status
      await pool.query(
        `UPDATE premium_subscriptions SET status = 'expired' WHERE id = $1`,
        [subscription.id]
      );
      return false;
    }
    
    return subscription.status === 'active';
  }

  async cancelSubscription(userId: string): Promise<void> {
    await pool.query(
      `UPDATE premium_subscriptions 
       SET status = 'cancelled', cancelled_at = NOW() 
       WHERE user_id = $1 AND status = 'active'`,
      [userId]
    );
    
    // Revert user role if no other active subscription
    const activeSub = await this.getUserSubscription(userId);
    if (!activeSub) {
      await pool.query(
        `UPDATE users SET role = 'user', premium_expires_at = NULL WHERE id = $1`,
        [userId]
      );
    }
  }

  async getSubscriptionFeatures(plan: 'basic' | 'premium' | 'enterprise') {
    const features = {
      basic: {
        maxPortfolios: 1,
        maxWatchlists: 2,
        maxPriceAlerts: 5,
        aiAnalysisLimit: 10, // per month
        exportFormats: ['csv'],
        apiRateLimit: 100, // per hour
      },
      premium: {
        maxPortfolios: 5,
        maxWatchlists: 10,
        maxPriceAlerts: 50,
        aiAnalysisLimit: 100, // per month
        exportFormats: ['csv', 'pdf', 'xlsx'],
        apiRateLimit: 1000, // per hour
        prioritySupport: true,
        advancedCharts: true,
      },
      enterprise: {
        maxPortfolios: -1, // unlimited
        maxWatchlists: -1, // unlimited
        maxPriceAlerts: -1, // unlimited
        aiAnalysisLimit: -1, // unlimited
        exportFormats: ['csv', 'pdf', 'xlsx'],
        apiRateLimit: 10000, // per hour
        prioritySupport: true,
        advancedCharts: true,
        customIntegrations: true,
      },
    };
    
    return features[plan];
  }
}

export const premiumService = new PremiumService();