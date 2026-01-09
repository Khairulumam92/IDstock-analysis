import { Router } from 'express';
import { body, query } from 'express-validator';
import { authenticate, optionalAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { newsService } from '../services/news.service.js';

const router = Router();

// Get news
router.get(
  '/',
  optionalAuth,
  [
    query('stock_code').optional().matches(/^[A-Z]{4}$/),
    query('category').optional().isString(),
    query('sentiment').optional().isIn(['positive', 'negative', 'neutral']),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('offset').optional().isInt({ min: 0 }),
  ],
  asyncHandler(async (req, res) => {
    const { stock_code, category, sentiment, limit, offset } = req.query;
    
    const news = await newsService.getNews({
      stockCode: stock_code as string,
      category: category as string,
      sentiment: sentiment as string,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    });
    
    res.json({ news });
  })
);

// Fetch and save news (admin/cron job)
router.post(
  '/fetch',
  authenticate,
  [
    body('stock_code').optional().matches(/^[A-Z]{4}$/),
  ],
  asyncHandler(async (req, res) => {
    // Only admin can trigger manual fetch
    if (req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Admin only' });
    }
    
    const { stock_code } = req.body;
    const articles = await newsService.fetchNewsFromAPI(stock_code);
    await newsService.saveNews(articles);
    
    res.json({ message: 'News fetched and saved', count: articles.length });
  })
);

// Get user news preferences
router.get(
  '/preferences',
  authenticate,
  asyncHandler(async (req, res) => {
    const preferences = await newsService.getUserNewsPreferences(req.user!.id);
    res.json({ preferences });
  })
);

// Update user news preferences
router.put(
  '/preferences',
  authenticate,
  [
    body('stock_codes').optional().isArray(),
    body('categories').optional().isArray(),
    body('sources').optional().isArray(),
    body('keywords').optional().isArray(),
  ],
  asyncHandler(async (req, res) => {
    await newsService.updateUserNewsPreferences(req.user!.id, req.body);
    res.json({ message: 'Preferences updated' });
  })
);

export default router;