import { Router } from 'express';
import { param, query } from 'express-validator';
import { authenticate } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { taxReportService } from '../services/taxReport.service.js';

const router = Router();

// Generate tax report
router.post(
  '/generate',
  authenticate,
  [query('year').isInt({ min: 2000, max: 2100 })],
  asyncHandler(async (req, res) => {
    const year = parseInt(req.query.year as string);
    const report = await taxReportService.generateTaxReport(req.user!.id, year);
    res.json({ report });
  })
);

// Get tax report
router.get(
  '/:year',
  authenticate,
  [param('year').isInt({ min: 2000, max: 2100 })],
  asyncHandler(async (req, res) => {
    const year = parseInt(req.params.year);
    const report = await taxReportService.getTaxReport(req.user!.id, year);
    
    if (!report) {
      return res.status(404).json({ error: 'Tax report not found' });
    }
    
    res.json({ report });
  })
);

// Get all user tax reports
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const reports = await taxReportService.getUserTaxReports(req.user!.id);
    res.json({ reports });
  })
);

// Export tax report to PDF
router.get(
  '/:year/export/pdf',
  authenticate,
  [param('year').isInt({ min: 2000, max: 2100 })],
  asyncHandler(async (req, res) => {
    const year = parseInt(req.params.year);
    const pdfBuffer = await taxReportService.exportTaxReportToPDF(req.user!.id, year);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=tax-report-${year}.pdf`);
    res.send(pdfBuffer);
  })
);

export default router;