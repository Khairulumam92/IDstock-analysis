import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authenticate } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { TradeModel } from '../models/Trade.js';
import pool from '../config/database.js';

const router = Router();
const tradeModel = new TradeModel(pool);

// Get all trades
router.get(
  '/',
  authenticate,
  [
    query('status').optional().isIn(['open', 'closed', 'cancelled']),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  asyncHandler(async (req, res) => {
    const { status, limit = 100 } = req.query;
    let trades;

    if (status) {
      if (status === 'open') {
        trades = await tradeModel.findOpenTrades(req.user!.id);
      } else {
        trades = await tradeModel.findByUserId(req.user!.id, parseInt(limit as string));
        trades = trades.filter(t => t.status === status);
      }
    } else {
      trades = await tradeModel.findByUserId(req.user!.id, parseInt(limit as string));
    }

    res.json({ trades });
  })
);

// Get trade by ID
router.get(
  '/:id',
  authenticate,
  [param('id').isUUID()],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const trade = await tradeModel.findById(id);

    if (!trade || trade.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Trade not found' });
    }

    res.json({ trade });
  })
);

// Create new trade
router.post(
  '/',
  authenticate,
  [
    body('stock_code').matches(/^[A-Z]{4}$/).withMessage('Invalid stock code'),
    body('trade_type').isIn(['buy', 'sell']),
    body('entry_price').isFloat({ min: 0 }),
    body('quantity').isInt({ min: 1 }),
    body('entry_date').optional().isISO8601(),
    body('stop_loss').optional().isFloat({ min: 0 }),
    body('take_profit').optional().isFloat({ min: 0 }),
    body('fee').optional().isFloat({ min: 0 }),
  ],
  asyncHandler(async (req, res) => {
    const {
      stock_code,
      trade_type,
      entry_price,
      quantity,
      entry_date,
      stop_loss,
      take_profit,
      fee,
      notes,
      tags,
      strategy,
    } = req.body;

    const trade = await tradeModel.create({
      user_id: req.user!.id,
      stock_code: stock_code.toUpperCase(),
      trade_type,
      entry_price,
      entry_date: entry_date ? new Date(entry_date) : new Date(),
      quantity,
      stop_loss,
      take_profit,
      fee: fee || 0,
      notes,
      tags: Array.isArray(tags) ? tags : undefined,
      strategy,
      status: 'open',
    });

    res.status(201).json({ trade });
  })
);

// Update trade
router.patch(
  '/:id',
  authenticate,
  [
    param('id').isUUID(),
    body('exit_price').optional().isFloat({ min: 0 }),
    body('exit_date').optional().isISO8601(),
    body('stop_loss').optional().isFloat({ min: 0 }),
    body('take_profit').optional().isFloat({ min: 0 }),
    body('status').optional().isIn(['open', 'closed', 'cancelled']),
  ],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const trade = await tradeModel.findById(id);

    if (!trade || trade.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Trade not found' });
    }

    const updates: any = {};
    if (req.body.exit_price !== undefined) updates.exit_price = req.body.exit_price;
    if (req.body.exit_date !== undefined) updates.exit_date = new Date(req.body.exit_date);
    if (req.body.stop_loss !== undefined) updates.stop_loss = req.body.stop_loss;
    if (req.body.take_profit !== undefined) updates.take_profit = req.body.take_profit;
    if (req.body.status !== undefined) updates.status = req.body.status;
    if (req.body.notes !== undefined) updates.notes = req.body.notes;
    if (req.body.tags !== undefined) updates.tags = req.body.tags;
    if (req.body.strategy !== undefined) updates.strategy = req.body.strategy;

    // Auto-close if exit_price is set
    if (updates.exit_price && !updates.exit_date) {
      updates.exit_date = new Date();
    }
    if (updates.exit_price && !updates.status) {
      updates.status = 'closed';
    }

    const updated = await tradeModel.update(id, updates);
    res.json({ trade: updated });
  })
);

// Delete trade
router.delete(
  '/:id',
  authenticate,
  [param('id').isUUID()],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const trade = await tradeModel.findById(id);

    if (!trade || trade.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Trade not found' });
    }

    await tradeModel.delete(id);
    res.json({ message: 'Trade deleted' });
  })
);

// Get performance analytics
router.get(
  '/analytics/performance',
  authenticate,
  [
    query('start_date').optional().isISO8601(),
    query('end_date').optional().isISO8601(),
  ],
  asyncHandler(async (req, res) => {
    const { start_date, end_date } = req.query;
    
    const performance = await tradeModel.getPerformance(
      req.user!.id,
      start_date ? new Date(start_date as string) : undefined,
      end_date ? new Date(end_date as string) : undefined
    );

    res.json({ performance });
  })
);

export default router;