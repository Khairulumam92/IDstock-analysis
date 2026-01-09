import { Router } from 'express';
import authRoutes from './auth.js';
import stockRoutes from './stocks.js';
import analysisRoutes from './analysis.js';
import screenerRoutes from './screener.js';
import portfolioRoutes from './portfolio.js';
import watchlistRoutes from './watchlist.js';
import journalRoutes from './journal.js';
import backtestRoutes from './backtest.js';
import communityRoutes from './community.js';
import healthRoutes from './health.js';
import notificationsRoutes from './notifications.js';
import premiumRoutes from './premium.js';
import exportRoutes from './export.js';
import socialRoutes from './social.js';
import newsRoutes from './news.js';
import dividendsRoutes from './dividends.js';
import taxRoutes from './tax.js';

const router = Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API routes
router.use('/auth', authRoutes);
router.use('/stocks', stockRoutes);
router.use('/analysis', analysisRoutes);
router.use('/screener', screenerRoutes);
router.use('/portfolio', portfolioRoutes);
router.use('/watchlist', watchlistRoutes);
router.use('/journal', journalRoutes);
router.use('/backtest', backtestRoutes);
router.use('/community', communityRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/premium', premiumRoutes);
router.use('/export', exportRoutes);
router.use('/social', socialRoutes);
router.use('/news', newsRoutes);
router.use('/dividends', dividendsRoutes);
router.use('/tax', taxRoutes);
router.use('/health', healthRoutes);

export default router;