import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authenticate, optionalAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { socialService } from '../services/social.service.js';

const router = Router();

// Follow user
router.post(
  '/follow/:userId',
  authenticate,
  [param('userId').isUUID()],
  asyncHandler(async (req, res) => {
    const follow = await socialService.followUser(req.user!.id, req.params.userId);
    res.status(201).json({ follow });
  })
);

// Unfollow user
router.delete(
  '/follow/:userId',
  authenticate,
  [param('userId').isUUID()],
  asyncHandler(async (req, res) => {
    await socialService.unfollowUser(req.user!.id, req.params.userId);
    res.json({ message: 'Unfollowed successfully' });
  })
);

// Get followers
router.get(
  '/followers/:userId',
  optionalAuth,
  [param('userId').isUUID()],
  asyncHandler(async (req, res) => {
    const followers = await socialService.getFollowers(req.params.userId);
    res.json({ followers });
  })
);

// Get following
router.get(
  '/following/:userId',
  optionalAuth,
  [param('userId').isUUID()],
  asyncHandler(async (req, res) => {
    const following = await socialService.getFollowing(req.params.userId);
    res.json({ following });
  })
);

// Check if following
router.get(
  '/follow-status/:userId',
  authenticate,
  [param('userId').isUUID()],
  asyncHandler(async (req, res) => {
    const isFollowing = await socialService.isFollowing(req.user!.id, req.params.userId);
    res.json({ isFollowing });
  })
);

// Share analysis
router.post(
  '/share-analysis',
  authenticate,
  [
    body('analysis_id').isUUID(),
    body('is_public').optional().isBoolean(),
  ],
  asyncHandler(async (req, res) => {
    const { analysis_id, is_public } = req.body;
    const shared = await socialService.shareAnalysis(analysis_id, req.user!.id, is_public || false);
    res.status(201).json({ shared });
  })
);

// Get shared analysis by token
router.get(
  '/shared/:token',
  optionalAuth,
  [param('token').isUUID()],
  asyncHandler(async (req, res) => {
    const shared = await socialService.getSharedAnalysis(req.params.token);
    if (!shared) {
      return res.status(404).json({ error: 'Shared analysis not found' });
    }
    res.json({ shared });
  })
);

// Get user's shared analyses
router.get(
  '/shared',
  authenticate,
  asyncHandler(async (req, res) => {
    const shared = await socialService.getUserSharedAnalyses(req.user!.id);
    res.json({ shared });
  })
);

// Get public shared analyses
router.get(
  '/shared/public',
  optionalAuth,
  [query('limit').optional().isInt({ min: 1, max: 100 })],
  asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit as string) || 20;
    const shared = await socialService.getPublicSharedAnalyses(limit);
    res.json({ shared });
  })
);

export default router;