import pool from '../config/database.js';
import axios from 'axios';

export interface NewsArticle {
  id: string;
  title: string;
  content?: string;
  source?: string;
  author?: string;
  url?: string;
  image_url?: string;
  published_at?: Date;
  stock_codes?: string[];
  category?: string;
  sentiment?: 'positive' | 'negative' | 'neutral';
  created_at: Date;
  updated_at: Date;
}

export class NewsService {
  async fetchNewsFromAPI(stockCode?: string): Promise<NewsArticle[]> {
    // Placeholder for news API integration
    // In production, integrate with actual news APIs (Kontan, Bloomberg, Reuters)
    const newsApiKey = process.env.NEWS_API_KEY;
    
    if (!newsApiKey || newsApiKey === 'placeholder') {
      // Return mock news
      return this.getMockNews(stockCode);
    }

    try {
      // TODO: Integrate with actual news API
      // Example: const response = await axios.get(`https://newsapi.org/v2/everything?q=${stockCode}&apiKey=${newsApiKey}`);
      return this.getMockNews(stockCode);
    } catch (error) {
      console.error('Error fetching news:', error);
      return this.getMockNews(stockCode);
    }
  }

  private getMockNews(stockCode?: string): NewsArticle[] {
    const mockNews: Omit<NewsArticle, 'id' | 'created_at' | 'updated_at'>[] = [
      {
        title: 'IHSG Menguat di Akhir Pekan, Investor Optimis',
        content: 'Indeks Harga Saham Gabungan (IHSG) menguat di akhir pekan dengan kenaikan 0.5%...',
        source: 'Kontan',
        author: 'Reporter Kontan',
        url: 'https://example.com/news/1',
        published_at: new Date(),
        stock_codes: stockCode ? [stockCode] : ['BBCA', 'BBRI'],
        category: 'market',
        sentiment: 'positive',
      },
      {
        title: 'Analis: Sektor Perbankan Masih Menjanjikan',
        content: 'Analis menilai sektor perbankan masih memiliki prospek yang baik...',
        source: 'Bloomberg',
        author: 'Bloomberg Reporter',
        url: 'https://example.com/news/2',
        published_at: new Date(Date.now() - 86400000),
        stock_codes: ['BBCA', 'BBRI', 'BMRI'],
        category: 'analysis',
        sentiment: 'positive',
      },
    ];

    return mockNews.map(news => ({
      ...news,
      id: '',
      created_at: new Date(),
      updated_at: new Date(),
    }));
  }

  async saveNews(articles: Omit<NewsArticle, 'id' | 'created_at' | 'updated_at'>[]): Promise<void> {
    for (const article of articles) {
      const query = `
        INSERT INTO news_articles (title, content, source, author, url, image_url, published_at, stock_codes, category, sentiment)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT DO NOTHING
      `;
      await pool.query(query, [
        article.title,
        article.content || null,
        article.source || null,
        article.author || null,
        article.url || null,
        article.image_url || null,
        article.published_at || null,
        article.stock_codes || [],
        article.category || null,
        article.sentiment || null,
      ]);
    }
  }

  async getNews(filters: {
    stockCode?: string;
    category?: string;
    sentiment?: string;
    limit?: number;
    offset?: number;
  }): Promise<NewsArticle[]> {
    let query = 'SELECT * FROM news_articles WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (filters.stockCode) {
      query += ` AND $${paramIndex} = ANY(stock_codes)`;
      params.push(filters.stockCode);
      paramIndex++;
    }

    if (filters.category) {
      query += ` AND category = $${paramIndex}`;
      params.push(filters.category);
      paramIndex++;
    }

    if (filters.sentiment) {
      query += ` AND sentiment = $${paramIndex}`;
      params.push(filters.sentiment);
      paramIndex++;
    }

    query += ' ORDER BY published_at DESC NULLS LAST, created_at DESC';

    if (filters.limit) {
      query += ` LIMIT $${paramIndex}`;
      params.push(filters.limit);
      paramIndex++;
    }

    if (filters.offset) {
      query += ` OFFSET $${paramIndex}`;
      params.push(filters.offset);
    }

    const result = await pool.query<NewsArticle>(query, params);
    return result.rows;
  }

  async getUserNewsPreferences(userId: string): Promise<{
    stock_codes?: string[];
    categories?: string[];
    sources?: string[];
    keywords?: string[];
  }> {
    const query = 'SELECT * FROM user_news_preferences WHERE user_id = $1';
    const result = await pool.query(query, [userId]);
    
    if (result.rows.length === 0) {
      return {};
    }

    return {
      stock_codes: result.rows[0].stock_codes || [],
      categories: result.rows[0].categories || [],
      sources: result.rows[0].sources || [],
      keywords: result.rows[0].keywords || [],
    };
  }

  async updateUserNewsPreferences(
    userId: string,
    preferences: {
      stock_codes?: string[];
      categories?: string[];
      sources?: string[];
      keywords?: string[];
    }
  ): Promise<void> {
    const query = `
      INSERT INTO user_news_preferences (user_id, stock_codes, categories, sources, keywords)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (user_id) DO UPDATE SET
        stock_codes = EXCLUDED.stock_codes,
        categories = EXCLUDED.categories,
        sources = EXCLUDED.sources,
        keywords = EXCLUDED.keywords,
        updated_at = NOW()
    `;
    await pool.query(query, [
      userId,
      preferences.stock_codes || [],
      preferences.categories || [],
      preferences.sources || [],
      preferences.keywords || [],
    ]);
  }
}

export const newsService = new NewsService();