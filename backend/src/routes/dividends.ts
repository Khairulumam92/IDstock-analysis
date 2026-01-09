import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authenticate, optionalAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { dividendService } from '../services/dividend.service.js';

const router = Router();

// Get dividends
router.get(
  '/',
  optionalAuth,
  [
    query('stock_code').optional().matches(/^[A-Z]{4}$/),
    query('start_date').optional().isISO8601(),
    query('end_date').optional().isISO8601(),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  asyncHandler(async (req, res) => {
    const { stock_code, start_date, end_date, limit } = req.query;
    
    const dividends = await dividendService.getDividends({
      stockCode: stock_code as string,
      startDate: start_date ? new Date(start_date as string) : undefined,
      endDate: end_date ? new Date(end_date as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    
    res.json({ dividends });
  })
);

// Create dividend (admin only)
router.post(
  '/',
  authenticate,
  [
    body('stock_code').matches(/^[A-Z]{4}$/),
    body('dividend_per_share').isFloat({ min: 0 }),
    body('ex_dividend_date').isISO8601(),
    body('payment_date').optional().isISO8601(),
    body('record_date').optional().isISO8601(),
    body('dividend_type').isIn(['cash', 'stock', 'property']),
    body('currency').optional().isString(),
  ],
  asyncHandler(async (req, res) => {
    if (req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Admin only' });
    }
    
    const dividend = await dividendService.createDividend(req.body);
    res.status(201).json({ dividend });
  })
);

// Track dividend for user
router.post(
  '/track',
  authenticate,
  [
    body('dividend_id').isUUID(),
    body('quantity').isInt({ min: 1 }),
    body('portfolio_holding_id').optional().isUUID(),
  ],
  asyncHandler(async (req, res) => {
    const { dividend_id, quantity, portfolio_holding_id } = req.body;
    
    const tracking = await dividendService.trackUserDividend(
      req.user!.id,
      dividend_id,
      quantity,
      portfolio_holding_id
    );
    
    res.status(201).json({ tracking });
  })
);

// Get user dividends
router.get(
  '/my-dividends',
  authenticate,
  [query('year').optional().isInt({ min: 2000, max: 2100 })],
  asyncHandler(async (req, res) => {
    const year = req.query.year ? parseInt(req.query.year as string) : undefined;
    const dividends = await dividendService.getUserDividends(req.user!.id, year);
    res.json({ dividends });
  })
);

// Mark dividend as received
router.patch(
  '/track/:id/received',
  authenticate,
  [param('id').isUUID()],
  asyncHandler(async (req, res) => {
    await dividendService.markDividendReceived(req.params.id, req.user!.id);
    res.json({ message: 'Dividend marked as received' });
  })
);

export default router;