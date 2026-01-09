import { Pool } from 'pg';
import pool from '../config/database.js';

export type PostType = 'discussion' | 'analysis' | 'question' | 'news';

export interface Post {
  id: string;
  user_id: string;
  title: string;
  content: string;
  stock_code?: string;
  post_type: PostType;
  upvotes: number;
  downvotes: number;
  views: number;
  is_pinned: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  parent_id?: string;
  content: string;
  upvotes: number;
  downvotes: number;
  created_at: Date;
  updated_at: Date;
}

export class PostModel {
  constructor(private db: Pool) {}

  async create(postData: Omit<Post, 'id' | 'created_at' | 'updated_at' | 'upvotes' | 'downvotes' | 'views'>): Promise<Post> {
    const query = `
      INSERT INTO posts (user_id, title, content, stock_code, post_type, is_pinned)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const values = [
      postData.user_id,
      postData.title,
      postData.content,
      postData.stock_code || null,
      postData.post_type || 'discussion',
      postData.is_pinned || false,
    ];

    const result = await this.db.query<Post>(query, values);
    return result.rows[0];
  }

  async findAll(limit = 50, offset = 0, filters?: { stock_code?: string; post_type?: PostType }): Promise<Post[]> {
    let query = 'SELECT * FROM posts WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.stock_code) {
      query += ` AND stock_code = $${paramIndex++}`;
      params.push(filters.stock_code);
    }

    if (filters?.post_type) {
      query += ` AND post_type = $${paramIndex++}`;
      params.push(filters.post_type);
    }

    query += ` ORDER BY is_pinned DESC, created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await this.db.query<Post>(query, params);
    return result.rows;
  }

  async findById(id: string): Promise<Post | null> {
    const query = 'SELECT * FROM posts WHERE id = $1';
    const result = await this.db.query<Post>(query, [id]);
    return result.rows[0] || null;
  }

  async update(id: string, updates: Partial<Post>): Promise<Post> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.title) {
      fields.push(`title = $${paramIndex++}`);
      values.push(updates.title);
    }
    if (updates.content) {
      fields.push(`content = $${paramIndex++}`);
      values.push(updates.content);
    }
    if (updates.is_pinned !== undefined) {
      fields.push(`is_pinned = $${paramIndex++}`);
      values.push(updates.is_pinned);
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE posts
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await this.db.query<Post>(query, values);
    return result.rows[0];
  }

  async delete(id: string): Promise<void> {
    await this.db.query('DELETE FROM posts WHERE id = $1', [id]);
  }

  async incrementViews(id: string): Promise<void> {
    await this.db.query('UPDATE posts SET views = views + 1 WHERE id = $1', [id]);
  }

  async vote(id: string, voteType: 'upvote' | 'downvote'): Promise<Post> {
    const field = voteType === 'upvote' ? 'upvotes' : 'downvotes';
    const result = await this.db.query<Post>(
      `UPDATE posts SET ${field} = ${field} + 1 WHERE id = $1 RETURNING *`,
      [id]
    );
    return result.rows[0];
  }

  async addComment(commentData: Omit<Comment, 'id' | 'created_at' | 'updated_at' | 'upvotes' | 'downvotes'>): Promise<Comment> {
    const query = `
      INSERT INTO comments (post_id, user_id, parent_id, content)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const values = [
      commentData.post_id,
      commentData.user_id,
      commentData.parent_id || null,
      commentData.content,
    ];

    const result = await this.db.query<Comment>(query, values);
    return result.rows[0];
  }

  async getComments(postId: string): Promise<Comment[]> {
    const query = `
      SELECT * FROM comments
      WHERE post_id = $1
      ORDER BY created_at ASC
    `;
    const result = await this.db.query<Comment>(query, [postId]);
    return result.rows;
  }

  async voteComment(commentId: string, voteType: 'upvote' | 'downvote'): Promise<Comment> {
    const field = voteType === 'upvote' ? 'upvotes' : 'downvotes';
    const result = await this.db.query<Comment>(
      `UPDATE comments SET ${field} = ${field} + 1 WHERE id = $1 RETURNING *`,
      [commentId]
    );
    return result.rows[0];
  }
}

export const postModel = new PostModel(pool);