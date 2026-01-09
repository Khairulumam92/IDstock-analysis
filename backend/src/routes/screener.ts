import { Router } from 'express';
import { body, query } from 'express-validator';
import { authenticate, optionalAuth } from '../middleware/auth.middleware.js';
import { apiLimiter } from '../middleware/rateLimiter.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { screenerService } from '../services/screener.service.js';

const router = Router();

// Run screener
router.post(
  '/',
  optionalAuth,
  apiLimiter,
  [
    body('filters').isObject(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  asyncHandler(async (req, res) => {
    const { filters } = req.body;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const results = await screenerService.screen(filters);
    
    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedResults = results.slice(startIndex, endIndex);
    
    res.json({
      results: paginatedResults,
      pagination: {
        page,
        limit,
        total: results.length,
        totalPages: Math.ceil(results.length / limit),
      },
    });
  })
);

// Get saved screener templates
router.get(
  '/templates',
  authenticate,
  asyncHandler(async (req, res) => {
    // TODO: Implement when screenerService is ready
    res.json({
      message: 'Screener templates endpoint - to be implemented',
      userId: req.user!.id,
      templates: [],
    });
  })
);

// Save screener template
router.post(
  '/templates',
  authenticate,
  [
    body('name').trim().isLength({ min: 1, max: 255 }),
    body('filters').isObject(),
  ],
  asyncHandler(async (req, res) => {
    const { name, filters } = req.body;
    
    // TODO: Implement when screenerService is ready
    res.json({
      message: 'Save screener template endpoint - to be implemented',
      userId: req.user!.id,
      name,
      filters,
    });
  })
);

export default router;