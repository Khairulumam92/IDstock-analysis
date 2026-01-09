import { Pool } from 'pg';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: 'user' | 'admin' | 'premium';
  is_email_verified: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface UserProfile {
  id: string;
  user_id: string;
  bio?: string;
  avatar_url?: string;
  risk_profile?: 'conservative' | 'moderate' | 'aggressive';
  notification_preferences?: Record<string, boolean>;
  created_at: Date;
  updated_at: Date;
}

export interface RefreshToken {
  id: string;
  user_id: string;
  token: string;
  expires_at: Date;
  created_at: Date;
}

export class UserModel {
  constructor(private db: Pool) {}

  async create(userData: Omit<User, 'id' | 'created_at' | 'updated_at'>): Promise<User> {
    const query = `
      INSERT INTO users (email, password_hash, name, role, is_email_verified)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const values = [
      userData.email,
      userData.password_hash,
      userData.name,
      userData.role || 'user',
      userData.is_email_verified || false,
    ];
    
    const result = await this.db.query<User>(query, values);
    return result.rows[0];
  }

  async findByEmail(email: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE email = $1';
    const result = await this.db.query<User>(query, [email]);
    return result.rows[0] || null;
  }

  async findById(id: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE id = $1';
    const result = await this.db.query<User>(query, [id]);
    return result.rows[0] || null;
  }

  async update(id: string, updates: Partial<User>): Promise<User> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.email) {
      fields.push(`email = $${paramIndex++}`);
      values.push(updates.email);
    }
    if (updates.name) {
      fields.push(`name = $${paramIndex++}`);
      values.push(updates.name);
    }
    if (updates.password_hash) {
      fields.push(`password_hash = $${paramIndex++}`);
      values.push(updates.password_hash);
    }
    if (updates.role) {
      fields.push(`role = $${paramIndex++}`);
      values.push(updates.role);
    }
    if (updates.is_email_verified !== undefined) {
      fields.push(`is_email_verified = $${paramIndex++}`);
      values.push(updates.is_email_verified);
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE users
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await this.db.query<User>(query, values);
    return result.rows[0];
  }

  async createProfile(profileData: Omit<UserProfile, 'id' | 'created_at' | 'updated_at'>): Promise<UserProfile> {
    const query = `
      INSERT INTO user_profiles (user_id, bio, avatar_url, risk_profile, notification_preferences)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const values = [
      profileData.user_id,
      profileData.bio || null,
      profileData.avatar_url || null,
      profileData.risk_profile || null,
      profileData.notification_preferences ? JSON.stringify(profileData.notification_preferences) : null,
    ];

    const result = await this.db.query<UserProfile>(query, values);
    return {
      ...result.rows[0],
      notification_preferences: result.rows[0].notification_preferences 
        ? JSON.parse(result.rows[0].notification_preferences as any)
        : undefined,
    };
  }

  async saveRefreshToken(tokenData: Omit<RefreshToken, 'id' | 'created_at'>): Promise<RefreshToken> {
    const query = `
      INSERT INTO refresh_tokens (user_id, token, expires_at)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    const values = [tokenData.user_id, tokenData.token, tokenData.expires_at];
    
    const result = await this.db.query<RefreshToken>(query, values);
    return result.rows[0];
  }

  async findRefreshToken(token: string): Promise<RefreshToken | null> {
    const query = 'SELECT * FROM refresh_tokens WHERE token = $1 AND expires_at > NOW()';
    const result = await this.db.query<RefreshToken>(query, [token]);
    return result.rows[0] || null;
  }

  async deleteRefreshToken(token: string): Promise<void> {
    await this.db.query('DELETE FROM refresh_tokens WHERE token = $1', [token]);
  }

  async deleteAllUserRefreshTokens(userId: string): Promise<void> {
    await this.db.query('DELETE FROM refresh_tokens WHERE user_id = $1', [userId]);
  }
}