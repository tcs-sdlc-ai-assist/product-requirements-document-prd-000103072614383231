import rateLimit from 'express-rate-limit';

/**
 * Global rate limiter.
 *
 * Limits each IP to 1 000 requests per 1-minute window.
 * Uses the standard RateLimit-* headers (draft-6) and disables
 * the legacy X-RateLimit-* headers.
 */
const rateLimiter = rateLimit({
  windowMs: 60_000, // 1 minute
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later' },
});

export default rateLimiter;
