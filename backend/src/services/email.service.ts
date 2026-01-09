import nodemailer from 'nodemailer';
import pool from '../config/database.js';

export interface EmailNotification {
  id: string;
  user_id: string;
  type: 'price_alert' | 'analysis_ready' | 'news_update' | 'dividend' | 'system';
  subject: string;
  body: string;
  status: 'pending' | 'sent' | 'failed';
  sent_at?: Date;
  created_at: Date;
}

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    // Initialize email transporter
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = parseInt(process.env.SMTP_PORT || '587');
    const smtpUser = process.env.SMTP_USER;
    const smtpPassword = process.env.SMTP_PASSWORD;

    if (smtpHost && smtpUser && smtpPassword) {
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPassword,
        },
      });
    } else {
      console.warn('[EmailService] SMTP not configured. Email notifications will be logged only.');
    }
  }

  async sendEmail(to: string, subject: string, html: string, text?: string): Promise<boolean> {
    if (!this.transporter) {
      console.log(`[EmailService] Would send email to ${to}: ${subject}`);
      return false;
    }

    try {
      const info = await this.transporter.sendMail({
        from: process.env.SMTP_FROM || `"IDStock Analysis" <${process.env.SMTP_USER}>`,
        to,
        subject,
        text: text || html.replace(/<[^>]*>/g, ''),
        html,
      });

      console.log(`[EmailService] Email sent: ${info.messageId}`);
      return true;
    } catch (error) {
      console.error('[EmailService] Error sending email:', error);
      return false;
    }
  }

  async sendPriceAlert(userId: string, email: string, stockCode: string, currentPrice: number, targetPrice: number, alertType: 'above' | 'below'): Promise<void> {
    const subject = `Price Alert: ${stockCode} ${alertType === 'above' ? 'mencapai' : 'turun ke'} target`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1f2937;">Price Alert - ${stockCode}</h2>
        <p>Halo,</p>
        <p>Saham <strong>${stockCode}</strong> telah ${alertType === 'above' ? 'mencapai' : 'turun ke'} target price Anda:</p>
        <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Stock Code:</strong> ${stockCode}</p>
          <p style="margin: 5px 0;"><strong>Current Price:</strong> Rp ${currentPrice.toLocaleString('id-ID')}</p>
          <p style="margin: 5px 0;"><strong>Target Price:</strong> Rp ${targetPrice.toLocaleString('id-ID')}</p>
        </div>
        <p><a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/stock/${stockCode}" style="background: #3b82f6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Lihat Detail Saham</a></p>
        <p style="color: #6b7280; font-size: 12px; margin-top: 30px;">
          Email ini dikirim otomatis dari IDStock Analysis. Anda dapat mengatur notifikasi di pengaturan akun.
        </p>
      </div>
    `;

    const sent = await this.sendEmail(email, subject, html);
    
    // Save notification to database
    await this.saveNotification({
      user_id: userId,
      type: 'price_alert',
      subject,
      body: html,
      status: sent ? 'sent' : 'failed',
      sent_at: sent ? new Date() : undefined,
    });
  }

  async sendAnalysisReady(userId: string, email: string, stockCode: string): Promise<void> {
    const subject = `Analisis AI siap: ${stockCode}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1f2937;">Analisis AI Siap</h2>
        <p>Halo,</p>
        <p>Analisis AI untuk saham <strong>${stockCode}</strong> telah selesai dan siap untuk dilihat.</p>
        <p><a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/stock/${stockCode}" style="background: #3b82f6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Lihat Analisis</a></p>
      </div>
    `;

    const sent = await this.sendEmail(email, subject, html);
    await this.saveNotification({
      user_id: userId,
      type: 'analysis_ready',
      subject,
      body: html,
      status: sent ? 'sent' : 'failed',
      sent_at: sent ? new Date() : undefined,
    });
  }

  async sendDividendNotification(userId: string, email: string, stockCode: string, dividendAmount: number): Promise<void> {
    const subject = `Dividen: ${stockCode}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1f2937;">Notifikasi Dividen</h2>
        <p>Halo,</p>
        <p>Saham <strong>${stockCode}</strong> telah membagikan dividen:</p>
        <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Stock Code:</strong> ${stockCode}</p>
          <p style="margin: 5px 0;"><strong>Dividend Amount:</strong> Rp ${dividendAmount.toLocaleString('id-ID')}</p>
        </div>
        <p><a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/dividends" style="background: #3b82f6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Lihat Detail Dividen</a></p>
      </div>
    `;

    const sent = await this.sendEmail(email, subject, html);
    await this.saveNotification({
      user_id: userId,
      type: 'dividend',
      subject,
      body: html,
      status: sent ? 'sent' : 'failed',
      sent_at: sent ? new Date() : undefined,
    });
  }

  private async saveNotification(notification: Omit<EmailNotification, 'id' | 'created_at'>): Promise<void> {
    const query = `
      INSERT INTO email_notifications (user_id, type, subject, body, status, sent_at)
      VALUES ($1, $2, $3, $4, $5, $6)
    `;
    await pool.query(query, [
      notification.user_id,
      notification.type,
      notification.subject,
      notification.body,
      notification.status,
      notification.sent_at || null,
    ]);
  }

  async getNotifications(userId: string, limit = 50): Promise<EmailNotification[]> {
    const query = `
      SELECT * FROM email_notifications
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT $2
    `;
    const result = await pool.query<EmailNotification>(query, [userId, limit]);
    return result.rows;
  }
}

export const emailService = new EmailService();