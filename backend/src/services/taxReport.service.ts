import pool from '../config/database.js';
import { format } from 'date-fns';

export interface TaxReport {
  id: string;
  user_id: string;
  year: number;
  period_start: Date;
  period_end: Date;
  total_profit: number;
  total_loss: number;
  net_profit_loss: number;
  total_dividends: number;
  tax_obligation: number;
  report_data: any; // JSONB
  generated_at: Date;
}

export class TaxReportService {
  async generateTaxReport(userId: string, year: number): Promise<TaxReport> {
    const periodStart = new Date(year, 0, 1);
    const periodEnd = new Date(year, 11, 31, 23, 59, 59);

    // Get all closed trades for the year
    const tradesQuery = `
      SELECT 
        stock_code,
        entry_price,
        exit_price,
        quantity,
        entry_date,
        exit_date,
        profit_loss,
        profit_loss_percent,
        fee
      FROM trades
      WHERE user_id = $1 
        AND status = 'closed'
        AND EXTRACT(YEAR FROM exit_date) = $2
      ORDER BY exit_date
    `;
    const tradesResult = await pool.query(tradesQuery, [userId, year]);

    // Calculate profit/loss
    let totalProfit = 0;
    let totalLoss = 0;
    const trades: any[] = [];

    for (const trade of tradesResult.rows) {
      const pl = parseFloat(trade.profit_loss) || 0;
      if (pl > 0) {
        totalProfit += pl;
      } else {
        totalLoss += Math.abs(pl);
      }
      trades.push(trade);
    }

    const netProfitLoss = totalProfit - totalLoss;

    // Get dividends for the year
    const dividendsQuery = `
      SELECT SUM(udt.total_dividend) as total
      FROM user_dividend_tracking udt
      JOIN dividends d ON udt.dividend_id = d.id
      WHERE udt.user_id = $1 
        AND EXTRACT(YEAR FROM d.payment_date) = $2
        AND udt.received = TRUE
    `;
    const dividendsResult = await pool.query(dividendsQuery, [userId, year]);
    const totalDividends = parseFloat(dividendsResult.rows[0]?.total || '0');

    // Calculate tax obligation (Indonesia: 10% final tax on dividends, 0% on capital gains for individuals)
    // Note: This is simplified. Actual tax calculation should consider various factors.
    const taxObligation = totalDividends * 0.1; // 10% final tax on dividends

    const reportData = {
      trades: trades,
      tradeSummary: {
        totalTrades: trades.length,
        profitableTrades: trades.filter(t => (parseFloat(t.profit_loss) || 0) > 0).length,
        losingTrades: trades.filter(t => (parseFloat(t.profit_loss) || 0) < 0).length,
      },
      dividends: {
        total: totalDividends,
        count: dividendsResult.rows.length,
      },
    };

    // Save or update report
    const upsertQuery = `
      INSERT INTO tax_reports (user_id, year, period_start, period_end, total_profit, total_loss, net_profit_loss, total_dividends, tax_obligation, report_data)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (user_id, year) DO UPDATE SET
        period_start = EXCLUDED.period_start,
        period_end = EXCLUDED.period_end,
        total_profit = EXCLUDED.total_profit,
        total_loss = EXCLUDED.total_loss,
        net_profit_loss = EXCLUDED.net_profit_loss,
        total_dividends = EXCLUDED.total_dividends,
        tax_obligation = EXCLUDED.tax_obligation,
        report_data = EXCLUDED.report_data,
        generated_at = NOW()
      RETURNING *
    `;

    const result = await pool.query<TaxReport>(upsertQuery, [
      userId,
      year,
      periodStart,
      periodEnd,
      totalProfit,
      totalLoss,
      netProfitLoss,
      totalDividends,
      taxObligation,
      JSON.stringify(reportData),
    ]);

    return result.rows[0];
  }

  async getTaxReport(userId: string, year: number): Promise<TaxReport | null> {
    const query = 'SELECT * FROM tax_reports WHERE user_id = $1 AND year = $2';
    const result = await pool.query<TaxReport>(query, [userId, year]);
    return result.rows[0] || null;
  }

  async getUserTaxReports(userId: string): Promise<TaxReport[]> {
    const query = 'SELECT * FROM tax_reports WHERE user_id = $1 ORDER BY year DESC';
    const result = await pool.query<TaxReport>(query, [userId]);
    return result.rows;
  }

  async exportTaxReportToPDF(userId: string, year: number): Promise<Buffer> {
    const report = await this.getTaxReport(userId, year);
    if (!report) {
      throw new Error('Tax report not found');
    }

    const PDFDocument = (await import('pdfkit')).default;
    const doc = new PDFDocument({ margin: 50 });
    const buffers: Buffer[] = [];

    doc.on('data', buffers.push.bind(buffers));

    doc.fontSize(20).text('Tax Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text(`Year: ${year}`);
    doc.text(`Generated: ${format(new Date(report.generated_at), 'dd MMM yyyy HH:mm')}`);
    doc.moveDown();

    doc.fontSize(12).text('Summary', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10);
    doc.text(`Total Profit: Rp ${report.total_profit.toLocaleString('id-ID')}`);
    doc.text(`Total Loss: Rp ${report.total_loss.toLocaleString('id-ID')}`);
    doc.text(`Net Profit/Loss: Rp ${report.net_profit_loss.toLocaleString('id-ID')}`);
    doc.text(`Total Dividends: Rp ${report.total_dividends.toLocaleString('id-ID')}`);
    doc.text(`Tax Obligation: Rp ${report.tax_obligation.toLocaleString('id-ID')}`);
    doc.moveDown();

    const reportData = typeof report.report_data === 'string' 
      ? JSON.parse(report.report_data) 
      : report.report_data;

    if (reportData.trades && reportData.trades.length > 0) {
      doc.fontSize(12).text('Trades', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(8);
      
      let y = doc.y;
      doc.text('Stock', 50, y);
      doc.text('Entry', 150, y);
      doc.text('Exit', 220, y);
      doc.text('Qty', 290, y);
      doc.text('P/L', 330, y);
      y += 15;

      for (const trade of reportData.trades.slice(0, 30)) { // Limit to 30 trades per page
        doc.text(trade.stock_code, 50, y);
        doc.text(trade.entry_price?.toFixed(2) || '', 150, y);
        doc.text(trade.exit_price?.toFixed(2) || '', 220, y);
        doc.text(trade.quantity?.toString() || '', 290, y);
        doc.text((trade.profit_loss || 0).toFixed(2), 330, y);
        y += 12;
        
        if (y > 700) {
          doc.addPage();
          y = 50;
        }
      }
    }

    doc.end();

    return new Promise((resolve, reject) => {
      doc.on('end', () => {
        resolve(Buffer.concat(buffers));
      });
      doc.on('error', reject);
    });
  }
}

export const taxReportService = new TaxReportService();