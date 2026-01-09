import { Router } from 'express';
import { body, param } from 'express-validator';
import { authenticate } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { premiumService } from '../services/premium.service.js';

const router = Router();

// Get user subscription
router.get(
  '/subscription',
  authenticate,
  asyncHandler(async (req, res) => {
    const subscription = await premiumService.getUserSubscription(req.user!.id);
    const isPremium = await premiumService.isPremium(req.user!.id);
    
    res.json({
      subscription,
      isPremium,
      features: subscription 
        ? await premiumService.getSubscriptionFeatures(subscription.plan)
        : await premiumService.getSubscriptionFeatures('basic'),
    });
  })
);

// Create subscription (for admin/testing)
router.post(
  '/subscription',
  authenticate,
  [
    body('plan').isIn(['basic', 'premium', 'enterprise']),
    body('expires_at').optional().isISO8601(),
  ],
  asyncHandler(async (req, res) => {
    const { plan, expires_at } = req.body;
    const expiresAt = expires_at ? new Date(expires_at) : undefined;
    
    const subscription = await premiumService.createSubscription(
      req.user!.id,
      plan,
      expiresAt
    );
    
    res.status(201).json({ subscription });
  })
);

// Cancel subscription
router.post(
  '/subscription/cancel',
  authenticate,
  asyncHandler(async (req, res) => {
    await premiumService.cancelSubscription(req.user!.id);
    res.json({ message: 'Subscription cancelled' });
  })
);

// Get subscription features
router.get(
  '/features',
  authenticate,
  asyncHandler(async (req, res) => {
    const subscription = await premiumService.getUserSubscription(req.user!.id);
    const plan = subscription?.plan || 'basic';
    const features = await premiumService.getSubscriptionFeatures(plan);
    
    res.json({ plan, features });
  })
);

export default router;