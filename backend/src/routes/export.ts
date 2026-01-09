import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authenticate } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { exportService } from '../services/export.service.js';
import { premiumService } from '../services/premium.service.js';

const router = Router();

// Create export job
router.post(
  '/',
  authenticate,
  [
    body('type').isIn(['portfolio', 'trades', 'tax_report', 'dividends']),
    body('format').isIn(['csv', 'pdf', 'xlsx']),
    body('portfolio_id').optional().isUUID(),
    body('start_date').optional().isISO8601(),
    body('end_date').optional().isISO8601(),
    body('year').optional().isInt({ min: 2000, max: 2100 }),
  ],
  asyncHandler(async (req, res) => {
    // Check premium status for export formats
    const isPremium = await premiumService.isPremium(req.user!.id);
    const subscription = await premiumService.getUserSubscription(req.user!.id);
    const plan = subscription?.plan || 'basic';
    const features = await premiumService.getSubscriptionFeatures(plan);
    
    if (!features.exportFormats.includes(req.body.format)) {
      return res.status(403).json({ 
        error: `Export format ${req.body.format} requires ${plan === 'basic' ? 'premium' : 'enterprise'} plan` 
      });
    }

    const { type, format, portfolio_id, start_date, end_date, year } = req.body;
    
    const job = await exportService.createExportJob(req.user!.id, type, format);
    
    // Process export asynchronously (in production, use a job queue)
    setImmediate(async () => {
      try {
        await exportService.updateExportJob(job.id, { status: 'processing' });
        
        let fileData: string | Buffer;
        let filename: string;
        
        if (type === 'portfolio' && portfolio_id) {
          if (format === 'csv') {
            fileData = await exportService.exportPortfolioToCSV(req.user!.id, portfolio_id);
            filename = `portfolio-${portfolio_id}.csv`;
          } else if (format === 'pdf') {
            fileData = await exportService.exportPortfolioToPDF(req.user!.id, portfolio_id);
            filename = `portfolio-${portfolio_id}.pdf`;
          } else {
            throw new Error('Format not supported for portfolio export');
          }
        } else if (type === 'trades') {
          if (format === 'csv') {
            fileData = await exportService.exportTradesToCSV(
              req.user!.id,
              start_date ? new Date(start_date) : undefined,
              end_date ? new Date(end_date) : undefined
            );
            filename = `trades-${Date.now()}.csv`;
          } else if (format === 'xlsx') {
            fileData = await exportService.exportTradesToExcel(
              req.user!.id,
              start_date ? new Date(start_date) : undefined,
              end_date ? new Date(end_date) : undefined
            );
            filename = `trades-${Date.now()}.xlsx`;
          } else {
            throw new Error('Format not supported for trades export');
          }
        } else {
          throw new Error('Export type not yet implemented');
        }
        
        // In production, save file to storage (S3, etc.) and return URL
        // For now, we'll just mark as completed
        await exportService.updateExportJob(job.id, {
          status: 'completed',
          file_url: `/exports/${job.id}/${filename}`,
          completed_at: new Date(),
        });
      } catch (error: any) {
        await exportService.updateExportJob(job.id, {
          status: 'failed',
          error_message: error.message,
        });
      }
    });
    
    res.status(202).json({ job, message: 'Export job created' });
  })
);

// Get export job status
router.get(
  '/jobs/:id',
  authenticate,
  [param('id').isUUID()],
  asyncHandler(async (req, res) => {
    // In production, fetch from database
    res.json({ message: 'Export job status endpoint - to be implemented' });
  })
);

// Download export file
router.get(
  '/download/:id',
  authenticate,
  [param('id').isUUID()],
  asyncHandler(async (req, res) => {
    // In production, serve file from storage
    res.json({ message: 'Export download endpoint - to be implemented' });
  })
);

export default router;