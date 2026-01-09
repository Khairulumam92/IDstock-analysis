import { Router } from 'express';
import { param, body, query } from 'express-validator';
import { authenticate, optionalAuth } from '../middleware/auth.middleware.js';
import { apiLimiter } from '../middleware/rateLimiter.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { analysisService } from '../services/analysis.service.js';

const router = Router();

// Get analysis for a stock
router.get(
  '/:code',
  optionalAuth,
  apiLimiter,
  [
    param('code').matches(/^[A-Z]{4}$/).withMessage('Invalid stock code format'),
    query('type').optional().isIn(['technical', 'fundamental', 'sentiment', 'combined']),
    query('refresh').optional().isBoolean(),
  ],
  asyncHandler(async (req, res) => {
    const { code } = req.params;
    const { type = 'combined', refresh = false } = req.query;
    
    const analysis = await analysisService.getAnalysis(
      code.toUpperCase(),
      type as any,
      refresh === 'true',
      req.user?.id
    );
    
    if (!analysis) {
      return res.status(404).json({ error: 'Analysis not found' });
    }
    
    res.json({ analysis });
  })
);

// Create new analysis
router.post(
  '/:code',
  optionalAuth,
  apiLimiter,
  [
    param('code').matches(/^[A-Z]{4}$/).withMessage('Invalid stock code format'),
    body('type').optional().isIn(['technical', 'fundamental', 'sentiment', 'combined']),
    body('refresh').optional().isBoolean(),
  ],
  asyncHandler(async (req, res) => {
    const { code } = req.params;
    const { type = 'combined', refresh = false } = req.body;
    
    const analysis = await analysisService.getAnalysis(
      code.toUpperCase(),
      type as any,
      refresh || true,
      req.user?.id
    );
    
    res.json({ analysis });
  })
);

export default router;