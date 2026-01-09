import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authenticate } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { PortfolioModel } from '../models/Portfolio.js';
import pool from '../config/database.js';
import { stockDataService } from '../services/stockData.service.js';

const router = Router();
const portfolioModel = new PortfolioModel(pool);

// Get user portfolios
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const portfolios = await portfolioModel.findByUserId(req.user!.id);
    res.json({ portfolios });
  })
);

// Create portfolio
router.post(
  '/',
  authenticate,
  [
    body('name').trim().isLength({ min: 1, max: 255 }),
    body('description').optional().trim(),
    body('is_default').optional().isBoolean(),
  ],
  asyncHandler(async (req, res) => {
    const { name, description, is_default } = req.body;
    
    const portfolio = await portfolioModel.create({
      user_id: req.user!.id,
      name,
      description,
      is_default: is_default || false,
    });
    
    res.status(201).json({ portfolio });
  })
);

// Get portfolio by ID
router.get(
  '/:id',
  authenticate,
  [param('id').isUUID()],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const portfolio = await portfolioModel.findById(id);
    
    if (!portfolio || portfolio.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }
    
    res.json({ portfolio });
  })
);

// Update portfolio
router.patch(
  '/:id',
  authenticate,
  [
    param('id').isUUID(),
    body('name').optional().trim().isLength({ min: 1, max: 255 }),
    body('description').optional().trim(),
  ],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const portfolio = await portfolioModel.findById(id);
    
    if (!portfolio || portfolio.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }
    
    const updated = await portfolioModel.update(id, req.body);
    res.json({ portfolio: updated });
  })
);

// Delete portfolio
router.delete(
  '/:id',
  authenticate,
  [param('id').isUUID()],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const portfolio = await portfolioModel.findById(id);
    
    if (!portfolio || portfolio.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }
    
    await portfolioModel.delete(id);
    res.json({ message: 'Portfolio deleted' });
  })
);

// Get portfolio holdings
router.get(
  '/:id/holdings',
  authenticate,
  [param('id').isUUID()],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const portfolio = await portfolioModel.findById(id);
    
    if (!portfolio || portfolio.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }
    
    const holdings = await portfolioModel.getHoldings(id);
    
    // Update current prices for holdings
    const holdingsWithPrices = await Promise.all(
      holdings.map(async (holding) => {
        try {
          const price = await stockDataService.getStockPrice(holding.stock_code);
          return {
            ...holding,
            current_price: price?.price || holding.average_price,
          };
        } catch (error) {
          return holding;
        }
      })
    );
    
    res.json({ holdings: holdingsWithPrices });
  })
);

// Add holding to portfolio
router.post(
  '/:id/holdings',
  authenticate,
  [
    param('id').isUUID(),
    body('stock_code').matches(/^[A-Z]{4}$/).withMessage('Invalid stock code'),
    body('quantity').isInt({ min: 1 }),
    body('average_price').isFloat({ min: 0 }),
    body('current_price').optional().isFloat({ min: 0 }),
    body('notes').optional().trim(),
  ],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const portfolio = await portfolioModel.findById(id);
    
    if (!portfolio || portfolio.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }
    
    const { stock_code, quantity, average_price, current_price, notes } = req.body;
    
    // Get current price if not provided
    let currentPrice = current_price;
    if (!currentPrice) {
      const price = await stockDataService.getStockPrice(stock_code.toUpperCase());
      currentPrice = price?.price || average_price;
    }
    
    const holding = await portfolioModel.addHolding({
      portfolio_id: id,
      stock_code: stock_code.toUpperCase(),
      quantity,
      average_price,
      current_price: currentPrice,
      notes,
    });
    
    res.status(201).json({ holding });
  })
);

// Update holding
router.patch(
  '/:id/holdings/:holdingId',
  authenticate,
  [
    param('id').isUUID(),
    param('holdingId').isUUID(),
    body('quantity').optional().isInt({ min: 1 }),
    body('average_price').optional().isFloat({ min: 0 }),
    body('current_price').optional().isFloat({ min: 0 }),
    body('notes').optional().trim(),
  ],
  asyncHandler(async (req, res) => {
    const { id, holdingId } = req.params;
    const portfolio = await portfolioModel.findById(id);
    
    if (!portfolio || portfolio.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }
    
    const updated = await portfolioModel.updateHolding(holdingId, req.body);
    res.json({ holding: updated });
  })
);

// Delete holding
router.delete(
  '/:id/holdings/:holdingId',
  authenticate,
  [
    param('id').isUUID(),
    param('holdingId').isUUID(),
  ],
  asyncHandler(async (req, res) => {
    const { id, holdingId } = req.params;
    const portfolio = await portfolioModel.findById(id);
    
    if (!portfolio || portfolio.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }
    
    await portfolioModel.deleteHolding(holdingId);
    res.json({ message: 'Holding deleted' });
  })
);

// Get portfolio transactions
router.get(
  '/:id/transactions',
  authenticate,
  [
    param('id').isUUID(),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const portfolio = await portfolioModel.findById(id);
    
    if (!portfolio || portfolio.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }
    
    const limit = parseInt(req.query.limit as string) || 100;
    const transactions = await portfolioModel.getTransactions(id, limit);
    res.json({ transactions });
  })
);

// Add transaction
router.post(
  '/:id/transactions',
  authenticate,
  [
    param('id').isUUID(),
    body('stock_code').matches(/^[A-Z]{4}$/).withMessage('Invalid stock code'),
    body('transaction_type').isIn(['buy', 'sell']),
    body('quantity').isInt({ min: 1 }),
    body('price').isFloat({ min: 0 }),
    body('fee').optional().isFloat({ min: 0 }),
    body('transaction_date').optional().isISO8601(),
    body('notes').optional().trim(),
  ],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const portfolio = await portfolioModel.findById(id);
    
    if (!portfolio || portfolio.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }
    
    const {
      holding_id,
      stock_code,
      transaction_type,
      quantity,
      price,
      fee,
      transaction_date,
      notes,
    } = req.body;
    
    const transaction = await portfolioModel.addTransaction({
      portfolio_id: id,
      holding_id,
      stock_code: stock_code.toUpperCase(),
      transaction_type,
      quantity,
      price,
      fee: fee || 0,
      transaction_date: transaction_date ? new Date(transaction_date) : new Date(),
      notes,
    });
    
    res.status(201).json({ transaction });
  })
);

export default router;