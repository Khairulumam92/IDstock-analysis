import pool from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

export interface UserFollow {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: Date;
}

export interface SharedAnalysis {
  id: string;
  analysis_id: string;
  user_id: string;
  is_public: boolean;
  share_token: string;
  views: number;
  created_at: Date;
  updated_at: Date;
}

export class SocialService {
  async followUser(followerId: string, followingId: string): Promise<UserFollow> {
    if (followerId === followingId) {
      throw new Error('Cannot follow yourself');
    }

    const query = `
      INSERT INTO user_follows (follower_id, following_id)
      VALUES ($1, $2)
      ON CONFLICT (follower_id, following_id) DO NOTHING
      RETURNING *
    `;
    const result = await pool.query<UserFollow>(query, [followerId, followingId]);
    
    if (result.rows.length === 0) {
      throw new Error('Already following this user');
    }

    return result.rows[0];
  }

  async unfollowUser(followerId: string, followingId: string): Promise<void> {
    await pool.query(
      'DELETE FROM user_follows WHERE follower_id = $1 AND following_id = $2',
      [followerId, followingId]
    );
  }

  async getFollowers(userId: string): Promise<UserFollow[]> {
    const query = `
      SELECT uf.*, u.name, u.email
      FROM user_follows uf
      JOIN users u ON uf.follower_id = u.id
      WHERE uf.following_id = $1
      ORDER BY uf.created_at DESC
    `;
    const result = await pool.query<UserFollow & { name: string; email: string }>(query, [userId]);
    return result.rows;
  }

  async getFollowing(userId: string): Promise<UserFollow[]> {
    const query = `
      SELECT uf.*, u.name, u.email
      FROM user_follows uf
      JOIN users u ON uf.following_id = u.id
      WHERE uf.follower_id = $1
      ORDER BY uf.created_at DESC
    `;
    const result = await pool.query<UserFollow & { name: string; email: string }>(query, [userId]);
    return result.rows;
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    const query = `
      SELECT 1 FROM user_follows
      WHERE follower_id = $1 AND following_id = $2
    `;
    const result = await pool.query(query, [followerId, followingId]);
    return result.rows.length > 0;
  }

  async shareAnalysis(analysisId: string, userId: string, isPublic: boolean = false): Promise<SharedAnalysis> {
    const shareToken = uuidv4();

    const query = `
      INSERT INTO shared_analyses (analysis_id, user_id, is_public, share_token)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (analysis_id, user_id) DO UPDATE SET
        is_public = EXCLUDED.is_public,
        share_token = EXCLUDED.share_token,
        updated_at = NOW()
      RETURNING *
    `;
    const result = await pool.query<SharedAnalysis>(query, [analysisId, userId, isPublic, shareToken]);
    return result.rows[0];
  }

  async getSharedAnalysis(shareToken: string): Promise<SharedAnalysis | null> {
    const query = `
      SELECT sa.*, a.stock_code, a.recommendation, a.rating
      FROM shared_analyses sa
      JOIN analyses a ON sa.analysis_id = a.id
      WHERE sa.share_token = $1
    `;
    const result = await pool.query<SharedAnalysis & { stock_code: string; recommendation: string; rating: number }>(query, [shareToken]);
    
    if (result.rows.length === 0) {
      return null;
    }

    // Increment views
    await pool.query(
      'UPDATE shared_analyses SET views = views + 1 WHERE id = $1',
      [result.rows[0].id]
    );

    return result.rows[0];
  }

  async getUserSharedAnalyses(userId: string): Promise<SharedAnalysis[]> {
    const query = `
      SELECT sa.*, a.stock_code, a.recommendation
      FROM shared_analyses sa
      JOIN analyses a ON sa.analysis_id = a.id
      WHERE sa.user_id = $1
      ORDER BY sa.created_at DESC
    `;
    const result = await pool.query<SharedAnalysis & { stock_code: string; recommendation: string }>(query, [userId]);
    return result.rows;
  }

  async getPublicSharedAnalyses(limit = 20): Promise<SharedAnalysis[]> {
    const query = `
      SELECT sa.*, a.stock_code, a.recommendation, a.rating, u.name as user_name
      FROM shared_analyses sa
      JOIN analyses a ON sa.analysis_id = a.id
      JOIN users u ON sa.user_id = u.id
      WHERE sa.is_public = TRUE
      ORDER BY sa.views DESC, sa.created_at DESC
      LIMIT $1
    `;
    const result = await pool.query<SharedAnalysis & { stock_code: string; recommendation: string; rating: number; user_name: string }>(query, [limit]);
    return result.rows;
  }
}

export const socialService = new SocialService();