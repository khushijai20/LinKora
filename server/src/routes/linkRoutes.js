import { Router } from 'express';
import {
  create,
  list,
  getById,
  update,
  remove,
  checkAlias,
  analytics,
  qr,
  bulk,
  healthCheck,
} from '../controllers/linkController.js';
import { getPublicLinkMeta, verifyPassword } from '../controllers/redirectController.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import {
  anonymousShortenLimiter,
  passwordVerifyLimiter,
  healthCheckLimiter,
} from '../middleware/rateLimiters.js';

const router = Router();

// Public / optional-auth endpoints
router.post('/', optionalAuth, anonymousShortenLimiter, create);
router.get('/check-alias', checkAlias);
router.get('/:shortCode/public', getPublicLinkMeta);
router.post('/:shortCode/verify', passwordVerifyLimiter, verifyPassword);

// Authenticated link management endpoints
router.post('/bulk', requireAuth, bulk);
router.get('/', requireAuth, list);
router.get('/:id', requireAuth, getById);
router.put('/:id', requireAuth, update);
router.delete('/:id', requireAuth, remove);
router.get('/:id/analytics', requireAuth, analytics);
router.get('/:id/qr', requireAuth, qr);
router.post('/:id/health-check', requireAuth, healthCheckLimiter, healthCheck);

export default router;
