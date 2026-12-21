import rateLimit from 'express-rate-limit';

const isTest = process.env.NODE_ENV === 'test';

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 100 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

export const anonymousShortenLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isTest ? 50 : 5,
  skip: (req) => Boolean(req.user),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Free guest limit reached (5 links per hour). Sign up for a free Linkora account to shorten more links.',
  },
});

export const passwordVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 10 : 10,
  keyGenerator: (req) => `${req.ip}:${req.params.shortCode || 'global'}`,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many incorrect password attempts. Please wait 15 minutes before trying again.' },
});

export const healthCheckLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: isTest ? 100 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many health check requests. Please wait a few minutes.' },
});

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 1000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded. Please slow down.' },
});
