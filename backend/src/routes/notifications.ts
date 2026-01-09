import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authenticate } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { priceAlertService } from '../services/priceAlert.service.js';
import { emailService } from '../services/email.service.js';

const router = Router();

// Get user notifications
router.get(
  '/',
  authenticate,
  [query('limit').optional().isInt({ min: 1, max: 100 })],
  asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit as string) || 50;
    const notifications = await emailService.getNotifications(req.user!.id, limit);
    res.json({ notifications });
  })
);

// Create price alert
router.post(
  '/price-alerts',
  authenticate,
  [
    body('stock_code').matches(/^[A-Z]{4}$/).withMessage('Invalid stock code'),
    body('alert_type').isIn(['above', 'below', 'change_percent']),
    body('target_price').optional().isFloat({ min: 0 }),
    body('change_percent').optional().isFloat(),
    body('watchlist_item_id').optional().isUUID(),
  ],
  asyncHandler(async (req, res) => {
    const { stock_code, alert_type, target_price, change_percent, watchlist_item_id } = req.body;
    
    const alert = await priceAlertService.createAlert({
      user_id: req.user!.id,
      watchlist_item_id,
      stock_code: stock_code.toUpperCase(),
      alert_type,
      target_price,
      change_percent,
    });
    
    res.status(201).json({ alert });
  })
);

// Get user price alerts
router.get(
  '/price-alerts',
  authenticate,
  asyncHandler(async (req, res) => {
    const alerts = await priceAlertService.getUserAlerts(req.user!.id);
    res.json({ alerts });
  })
);

// Deactivate price alert
router.delete(
  '/price-alerts/:id',
  authenticate,
  [param('id').isUUID()],
  asyncHandler(async (req, res) => {
    await priceAlertService.deactivateAlert(req.params.id, req.user!.id);
    res.json({ message: 'Alert deactivated' });
  })
);

export default router;