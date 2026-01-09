import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import pool from '../config/database.js';
import { format } from 'date-fns';

export interface ExportJob {
  id: string;
  user_id: string;
  type: 'portfolio' | 'trades' | 'tax_report' | 'dividends';
  format: 'csv' | 'pdf' | 'xlsx';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  file_url?: string;
  error_message?: string;
  created_at: Date;
  completed_at?: Date;
}

export class ExportService {
  async createExportJob(userId: string, type: ExportJob['type'], format: ExportJob['format']): Promise<ExportJob> {
    const query = `
      INSERT INTO export_jobs (user_id, type, format)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    const result = await pool.query<ExportJob>(query, [userId, type, format]);
    return result.rows[0];
  }

  async updateExportJob(jobId: string, updates: Partial<ExportJob>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.status) {
      fields.push(`status = $${paramIndex++}`);
      values.push(updates.status);
    }
    if (updates.file_url) {
      fields.push(`file_url = $${paramIndex++}`);
      values.push(updates.file_url);
    }
    if (updates.error_message) {
      fields.push(`error_message = $${paramIndex++}`);
      values.push(updates.error_message);
    }
    if (updates.completed_at) {
      fields.push(`completed_at = $${paramIndex++}`);
      values.push(updates.completed_at);
    }

    values.push(jobId);
    const query = `UPDATE export_jobs SET ${fields.join(', ')} WHERE id = $${paramIndex}`;
    await pool.query(query, values);
  }

  async exportPortfolioToCSV(userId: string, portfolioId: string): Promise<string> {
    const query = `
      SELECT 
        ph.stock_code,
        ph.quantity,
        ph.average_price,
        ph.current_price,
        (ph.quantity * COALESCE(ph.current_price, ph.average_price)) as total_value,
        (ph.quantity * ph.average_price) as total_cost,
        ((ph.quantity * COALESCE(ph.current_price, ph.average_price)) - (ph.quantity * ph.average_price)) as profit_loss
      FROM portfolio_holdings ph
      JOIN portfolios p ON ph.portfolio_id = p.id
      WHERE p.user_id = $1 AND p.id = $2
    `;
    const result = await pool.query(query, [userId, portfolioId]);
    
    let csv = 'Stock Code,Quantity,Average Price,Current Price,Total Value,Total Cost,Profit/Loss\n';
    for (const row of result.rows) {
      csv += `${row.stock_code},${row.quantity},${row.average_price},${row.current_price || ''},${row.total_value},${row.total_cost},${row.profit_loss}\n`;
    }
    
    return csv;
  }

  async exportTradesToCSV(userId: string, startDate?: Date, endDate?: Date): Promise<string> {
    let query = `
      SELECT 
        stock_code,
        trade_type,
        entry_price,
        exit_price,
        quantity,
        entry_date,
        exit_date,
        profit_loss,
        profit_loss_percent,
        status
      FROM trades
      WHERE user_id = $1
    `;
    const params: any[] = [userId];
    
    if (startDate) {
      query += ` AND entry_date >= $${params.length + 1}`;
      params.push(startDate);
    }
    if (endDate) {
      query += ` AND entry_date <= $${params.length + 1}`;
      params.push(endDate);
    }
    
    query += ' ORDER BY entry_date DESC';
    
    const result = await pool.query(query, params);
    
    let csv = 'Stock Code,Type,Entry Price,Exit Price,Quantity,Entry Date,Exit Date,Profit/Loss,Profit/Loss %,Status\n';
    for (const row of result.rows) {
      csv += `${row.stock_code},${row.trade_type},${row.entry_price},${row.exit_price || ''},${row.quantity},${format(new Date(row.entry_date), 'yyyy-MM-dd')},${row.exit_date ? format(new Date(row.exit_date), 'yyyy-MM-dd') : ''},${row.profit_loss || ''},${row.profit_loss_percent || ''},${row.status}\n`;
    }
    
    return csv;
  }

  async exportPortfolioToPDF(userId: string, portfolioId: string): Promise<Buffer> {
    const query = `
      SELECT 
        p.name as portfolio_name,
        ph.stock_code,
        ph.quantity,
        ph.average_price,
        ph.current_price,
        (ph.quantity * COALESCE(ph.current_price, ph.average_price)) as total_value,
        (ph.quantity * ph.average_price) as total_cost,
        ((ph.quantity * COALESCE(ph.current_price, ph.average_price)) - (ph.quantity * ph.average_price)) as profit_loss
      FROM portfolio_holdings ph
      JOIN portfolios p ON ph.portfolio_id = p.id
      WHERE p.user_id = $1 AND p.id = $2
    `;
    const result = await pool.query(query, [userId, portfolioId]);
    
    const doc = new PDFDocument({ margin: 50 });
    const buffers: Buffer[] = [];
    
    doc.on('data', buffers.push.bind(buffers));
    
    doc.fontSize(20).text('Portfolio Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text(`Portfolio: ${result.rows[0]?.portfolio_name || 'N/A'}`);
    doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy HH:mm')}`);
    doc.moveDown();
    
    // Table header
    doc.fontSize(10);
    const tableTop = doc.y;
    doc.text('Stock', 50, tableTop);
    doc.text('Qty', 150, tableTop);
    doc.text('Avg Price', 200, tableTop);
    doc.text('Current', 280, tableTop);
    doc.text('Value', 360, tableTop);
    doc.text('P/L', 440, tableTop);
    
    let y = tableTop + 20;
    for (const row of result.rows) {
      doc.text(row.stock_code, 50, y);
      doc.text(row.quantity.toString(), 150, y);
      doc.text(row.average_price.toFixed(2), 200, y);
      doc.text((row.current_price || row.average_price).toFixed(2), 280, y);
      doc.text(row.total_value.toFixed(2), 360, y);
      doc.text(row.profit_loss.toFixed(2), 440, y);
      y += 15;
    }
    
    doc.end();
    
    return new Promise((resolve, reject) => {
      doc.on('end', () => {
        resolve(Buffer.concat(buffers));
      });
      doc.on('error', reject);
    });
  }

  async exportTradesToExcel(userId: string, startDate?: Date, endDate?: Date): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Trades');
    
    worksheet.columns = [
      { header: 'Stock Code', key: 'stock_code', width: 12 },
      { header: 'Type', key: 'trade_type', width: 10 },
      { header: 'Entry Price', key: 'entry_price', width: 12 },
      { header: 'Exit Price', key: 'exit_price', width: 12 },
      { header: 'Quantity', key: 'quantity', width: 10 },
      { header: 'Entry Date', key: 'entry_date', width: 12 },
      { header: 'Exit Date', key: 'exit_date', width: 12 },
      { header: 'Profit/Loss', key: 'profit_loss', width: 12 },
      { header: 'P/L %', key: 'profit_loss_percent', width: 10 },
      { header: 'Status', key: 'status', width: 10 },
    ];
    
    let query = `SELECT * FROM trades WHERE user_id = $1`;
    const params: any[] = [userId];
    
    if (startDate) {
      query += ` AND entry_date >= $${params.length + 1}`;
      params.push(startDate);
    }
    if (endDate) {
      query += ` AND entry_date <= $${params.length + 1}`;
      params.push(endDate);
    }
    
    query += ' ORDER BY entry_date DESC';
    
    const result = await pool.query(query, params);
    
    for (const row of result.rows) {
      worksheet.addRow({
        stock_code: row.stock_code,
        trade_type: row.trade_type,
        entry_price: row.entry_price,
        exit_price: row.exit_price || '',
        quantity: row.quantity,
        entry_date: format(new Date(row.entry_date), 'yyyy-MM-dd'),
        exit_date: row.exit_date ? format(new Date(row.exit_date), 'yyyy-MM-dd') : '',
        profit_loss: row.profit_loss || '',
        profit_loss_percent: row.profit_loss_percent || '',
        status: row.status,
      });
    }
    
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}

export const exportService = new ExportService();