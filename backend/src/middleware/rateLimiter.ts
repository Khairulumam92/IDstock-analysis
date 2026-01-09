import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { getRedisClient } from '../config/redis.js';
import { premiumService } from '../services/premium.service.js';

const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10); // 15 minutes default
const MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10);

// Get rate limit based on user tier
async function getUserRateLimit(userId?: string): Promise<number> {
  if (!userId) {
    return 100; // Default for unauthenticated users
  }

  try {
    const subscription = await premiumService.getUserSubscription(userId);
    const plan = subscription?.plan || 'basic';
    const features = await premiumService.getSubscriptionFeatures(plan);
    return features.apiRateLimit;
  } catch (error) {
    console.error('Error getting user rate limit:', error);
    return 100; // Default fallback
  }
}

// Standard rate limiter
export const standardLimiter = rateLimit({
  windowMs: WINDOW_MS,
  max: MAX_REQUESTS,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      error: 'Too many requests',
      message: 'Rate limit exceeded. Please try again later.',
      retryAfter: Math.ceil(WINDOW_MS / 1000),
    });
  },
});

// Strict rate limiter for authentication endpoints
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  message: 'Too many authentication attempts, please try again later.',
  skipSuccessfulRequests: true,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      error: 'Too many authentication attempts',
      message: 'Please try again after 15 minutes.',
    });
  },
});

// API rate limiter with user tier support
export const apiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: async (req: Request) => {
    return await getUserRateLimit(req.user?.id);
  },
  message: 'Too many API requests, please slow down.',
  keyGenerator: (req: Request) => {
    // Use user ID if authenticated, otherwise IP
    return req.user?.id || req.ip || 'unknown';
  },
  handler: async (req: Request, res: Response) => {
    const limit = await getUserRateLimit(req.user?.id);
    res.status(429).json({
      error: 'API rate limit exceeded',
      message: `You have reached your rate limit (${limit} requests/hour). Please upgrade to premium for higher limits.`,
      retryAfter: 3600,
    });
  },
});

// DeepSeek AI analysis rate limiter (very strict due to cost)
export const aiAnalysisLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 AI analyses per hour per IP/user
  message: 'AI analysis rate limit exceeded.',
  keyGenerator: (req: Request) => {
    // Use user ID if authenticated, otherwise IP
    return req.user?.id || req.ip || 'unknown';
  },
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      error: 'AI analysis rate limit exceeded',
      message: 'You have reached the limit for AI analyses. Please try again in an hour.',
    });
  },
});