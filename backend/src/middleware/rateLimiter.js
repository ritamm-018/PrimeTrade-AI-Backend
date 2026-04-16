const rateLimit = require('express-rate-limit');

const generalRateLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // Default: 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100, // Limit each IP to 100 requests per `window` (here, per 15 minutes)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'You have exceeded the request limit. Please try again later.'
  }
});

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit failed login/register attempts
  standardHeaders: true,
  legacyHeaders: false,
  message: {
      success: false,
      error: 'Too Many Auth Requests',
      message: 'Too many authentication attempts. Please try again later.'
  }
})

module.exports = { generalRateLimiter, authRateLimiter };
