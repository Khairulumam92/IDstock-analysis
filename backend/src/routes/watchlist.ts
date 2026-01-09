import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { WatchlistModel } from '../models/Watchlist.js';
import pool from '../config/database.js';

const router = Router();
const watchlistModel = new WatchlistModel(pool);

// Get user watchlists
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const watchlists = await watchlistModel.findByUserId(req.user!.id);
  res.json({ watchlists });
}));

// Create watchlist
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { name, description, is_default } = req.body;
  
  const watchlist = await watchlistModel.create({
    user_id: req.user!.id,
    name,
    description,
    is_default: is_default || false,
  });
  
  res.status(201).json({ watchlist });
}));

// Get watchlist by ID
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const watchlist = await watchlistModel.findById(id);
  
  if (!watchlist || watchlist.user_id !== req.user!.id) {
    return res.status(404).json({ error: 'Watchlist not found' });
  }
  
  const items = await watchlistModel.getItems(id);
  res.json({ watchlist, items });
}));

// Update watchlist
router.patch('/:id', authenticate, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const watchlist = await watchlistModel.findById(id);
  
  if (!watchlist || watchlist.user_id !== req.user!.id) {
    return res.status(404).json({ error: 'Watchlist not found' });
  }
  
  const updated = await watchlistModel.update(id, req.body);
  res.json({ watchlist: updated });
}));

// Delete watchlist
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const watchlist = await watchlistModel.findById(id);
  
  if (!watchlist || watchlist.user_id !== req.user!.id) {
    return res.status(404).json({ error: 'Watchlist not found' });
  }
  
  await watchlistModel.delete(id);
  res.json({ message: 'Watchlist deleted' });
}));

// Add stock to watchlist
router.post('/:id/items', authenticate, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const watchlist = await watchlistModel.findById(id);
  
  if (!watchlist || watchlist.user_id !== req.user!.id) {
    return res.status(404).json({ error: 'Watchlist not found' });
  }
  
  const { stock_code, target_price, alert_price, notes } = req.body;
  
  try {
    const item = await watchlistModel.addItem({
      watchlist_id: id,
      stock_code,
      target_price,
      alert_price,
      notes,
    });
    
    res.status(201).json({ item });
  } catch (error: any) {
    if (error.message === 'Stock already exists in watchlist') {
      return res.status(409).json({ error: error.message });
    }
    throw error;
  }
}));

// Remove stock from watchlist
router.delete('/:id/items/:stockCode', authenticate, asyncHandler(async (req, res) => {
  const { id, stockCode } = req.params;
  const watchlist = await watchlistModel.findById(id);
  
  if (!watchlist || watchlist.user_id !== req.user!.id) {
    return res.status(404).json({ error: 'Watchlist not found' });
  }
  
  await watchlistModel.deleteItemByStockCode(id, stockCode.toUpperCase());
  res.json({ message: 'Stock removed from watchlist' });
}));

// Update watchlist item
router.patch('/:id/items/:itemId', authenticate, asyncHandler(async (req, res) => {
  const { id, itemId } = req.params;
  const watchlist = await watchlistModel.findById(id);
  
  if (!watchlist || watchlist.user_id !== req.user!.id) {
    return res.status(404).json({ error: 'Watchlist not found' });
  }
  
  const { target_price, alert_price, notes } = req.body;
  const updated = await watchlistModel.updateItem(itemId, {
    target_price,
    alert_price,
    notes,
  });
  
  res.json({ item: updated });
}));

export default router;