import { priceAlertService } from './priceAlert.service.js';
import { newsService } from './news.service.js';

export class CronService {
  private priceAlertInterval: NodeJS.Timeout | null = null;
  private newsFetchInterval: NodeJS.Timeout | null = null;

  start() {
    console.log('[CronService] Starting scheduled tasks...');

    // Check price alerts every 5 minutes
    this.priceAlertInterval = setInterval(async () => {
      try {
        await priceAlertService.checkAndTriggerAlerts();
      } catch (error) {
        console.error('[CronService] Error checking price alerts:', error);
      }
    }, 5 * 60 * 1000); // 5 minutes

    // Fetch news every hour
    this.newsFetchInterval = setInterval(async () => {
      try {
        const articles = await newsService.fetchNewsFromAPI();
        await newsService.saveNews(articles);
        console.log(`[CronService] Fetched and saved ${articles.length} news articles`);
      } catch (error) {
        console.error('[CronService] Error fetching news:', error);
      }
    }, 60 * 60 * 1000); // 1 hour

    console.log('[CronService] Scheduled tasks started');
  }

  stop() {
    if (this.priceAlertInterval) {
      clearInterval(this.priceAlertInterval);
      this.priceAlertInterval = null;
    }

    if (this.newsFetchInterval) {
      clearInterval(this.newsFetchInterval);
      this.newsFetchInterval = null;
    }

    console.log('[CronService] Scheduled tasks stopped');
  }
}

export const cronService = new CronService();