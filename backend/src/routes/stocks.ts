import { Router } from 'express';
import { param, query } from 'express-validator';
import { authenticate, optionalAuth } from '../middleware/auth.middleware.js';
import { apiLimiter } from '../middleware/rateLimiter.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { stockDataService } from '../services/stockData.service.js';

const router = Router();

// Get market summary
router.get(
  '/market/summary',
  optionalAuth,
  apiLimiter,
  asyncHandler(async (req, res) => {
    const summary = await stockDataService.getMarketSummary();
    res.json({ summary });
  })
);

// Get top gainers
router.get(
  '/market/top-gainers',
  optionalAuth,
  apiLimiter,
  asyncHandler(async (req, res) => {
    const gainers = await stockDataService.getTopGainers();
    res.json({ gainers });
  })
);

// Get top losers
router.get(
  '/market/top-losers',
  optionalAuth,
  apiLimiter,
  asyncHandler(async (req, res) => {
    const losers = await stockDataService.getTopLosers();
    res.json({ losers });
  })
);

// Get stock detail by code
router.get(
  '/:code',
  optionalAuth,
  apiLimiter,
  [
    param('code').matches(/^[A-Z]{4}$/).withMessage('Invalid stock code format'),
  ],
  asyncHandler(async (req, res) => {
    const { code } = req.params;
    const stockPrice = await stockDataService.getStockPrice(code.toUpperCase());
    
    if (!stockPrice) {
      return res.status(404).json({ error: 'Stock not found' });
    }
    
    res.json(stockPrice);
  })
);

// Get stock fundamental data
router.get(
  '/:code/fundamental',
  optionalAuth,
  apiLimiter,
  [
    param('code').matches(/^[A-Z]{4}$/).withMessage('Invalid stock code format'),
  ],
  asyncHandler(async (req, res) => {
    const { code } = req.params;
    const fundamental = await stockDataService.getStockFundamental(code.toUpperCase());
    
    if (!fundamental) {
      return res.status(404).json({ error: 'Fundamental data not found' });
    }
    
    res.json(fundamental);
  })
);

// Get stock price history
router.get(
  '/:code/history',
  optionalAuth,
  apiLimiter,
  [
    param('code').matches(/^[A-Z]{4}$/).withMessage('Invalid stock code format'),
    query('period').optional().isIn(['1d', '1w', '1m', '3m', '6m', '1y', '5y']),
    query('interval').optional().isIn(['1m', '5m', '15m', '30m', '1h', '1d']),
  ],
  asyncHandler(async (req, res) => {
    const { code } = req.params;
    const { period = '1m', interval = '1d' } = req.query;
    
    const history = await stockDataService.getStockHistory(
      code.toUpperCase(),
      period as string,
      interval as string
    );
    
    res.json(history);
  })
);

export default router;