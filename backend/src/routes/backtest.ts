import { Router } from 'express';
import { body, param } from 'express-validator';
import { authenticate } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { backtestService, BacktestService, BacktestRequest } from '../services/backtest.service.js';

const router = Router();

// Run backtest
router.post(
  '/',
  authenticate,
  [
    body('stock_code').matches(/^[A-Z]{4}$/).withMessage('Invalid stock code'),
    body('start_date').isISO8601(),
    body('end_date').isISO8601(),
    body('initial_capital').isFloat({ min: 0 }),
    body('strategy').isIn(['ma_crossover', 'rsi', 'custom']),
    body('commission').optional().isFloat({ min: 0, max: 0.1 }),
  ],
  asyncHandler(async (req, res) => {
    const {
      stock_code,
      start_date,
      end_date,
      initial_capital,
      strategy: strategyType,
      strategy_params,
      commission,
    } = req.body;

    // Get strategy based on type
    let strategy;
    if (strategyType === 'ma_crossover') {
      const shortPeriod = strategy_params?.short_period || 20;
      const longPeriod = strategy_params?.long_period || 50;
      strategy = BacktestService.getMovingAverageCrossoverStrategy(shortPeriod, longPeriod);
    } else if (strategyType === 'rsi') {
      const oversold = strategy_params?.oversold || 30;
      const overbought = strategy_params?.overbought || 70;
      strategy = BacktestService.getRSIStrategy(oversold, overbought);
    } else {
      return res.status(400).json({ error: 'Invalid strategy type' });
    }

    const request: BacktestRequest = {
      stockCode: stock_code.toUpperCase(),
      startDate: new Date(start_date),
      endDate: new Date(end_date),
      initialCapital: initial_capital,
      strategy,
      commission: commission || 0.001,
    };

    const result = await backtestService.runBacktest(request);

    res.json({ result });
  })
);

// Get available strategies
router.get(
  '/strategies',
  authenticate,
  asyncHandler(async (req, res) => {
    const strategies = [
      {
        id: 'ma_crossover',
        name: 'Moving Average Crossover',
        description: 'Buy when short MA crosses above long MA, sell when it crosses below',
        parameters: [
          { name: 'short_period', type: 'number', default: 20, min: 5, max: 100 },
          { name: 'long_period', type: 'number', default: 50, min: 20, max: 200 },
        ],
      },
      {
        id: 'rsi',
        name: 'RSI Strategy',
        description: 'Buy when RSI is oversold, sell when overbought',
        parameters: [
          { name: 'oversold', type: 'number', default: 30, min: 10, max: 40 },
          { name: 'overbought', type: 'number', default: 70, min: 60, max: 90 },
        ],
      },
    ];

    res.json({ strategies });
  })
);

export default router;