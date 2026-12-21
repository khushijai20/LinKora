import { verifyPasswordSchema } from '../validators/schemas.js';
import {
  resolveLinkForRedirect,
  recordClickAndIncrement,
  verifyLinkPassword,
} from '../services/redirectService.js';
import { config } from '../config/env.js';

export async function handleRedirect(req, res, next) {
  try {
    const { shortCode } = req.params;
    const resolution = await resolveLinkForRedirect(shortCode);

    if (resolution.outcome === 'NOT_FOUND') {
      if (req.accepts(['html', 'json']) === 'json') {
        return res.status(404).json({ error: 'Short link not found' });
      }
      return res.redirect(302, `${config.clientUrl}/status/${encodeURIComponent(shortCode)}?reason=not_found`);
    }

    if (resolution.outcome === 'UNAVAILABLE') {
      const reason = resolution.status.toLowerCase();
      if (req.accepts(['html', 'json']) === 'json') {
        return res.status(410).json({
          error: `Link is ${reason.replace(/_/g, ' ')}`,
          status: resolution.status,
        });
      }
      return res.redirect(
        302,
        `${config.clientUrl}/status/${encodeURIComponent(shortCode)}?reason=${encodeURIComponent(reason)}`
      );
    }

    if (resolution.outcome === 'PASSWORD_REQUIRED') {
      // Never expose destination URL before password verification
      if (req.accepts(['html', 'json']) === 'json') {
        return res.status(401).json({
          requiresPassword: true,
          shortCode: resolution.shortCode,
          title: resolution.title,
        });
      }
      return res.redirect(302, `${config.clientUrl}/p/${encodeURIComponent(shortCode)}`);
    }

    const clickResult = await recordClickAndIncrement(resolution.link, req);
    if (clickResult.limitExceeded) {
      if (req.accepts(['html', 'json']) === 'json') {
        return res.status(410).json({ error: 'Click limit reached', status: 'CLICK_LIMIT_REACHED' });
      }
      return res.redirect(
        302,
        `${config.clientUrl}/status/${encodeURIComponent(shortCode)}?reason=click_limit_reached`
      );
    }

    return res.redirect(302, resolution.link.originalUrl);
  } catch (err) {
    next(err);
  }
}

export async function getPublicLinkMeta(req, res, next) {
  try {
    const { shortCode } = req.params;
    const resolution = await resolveLinkForRedirect(shortCode);

    if (resolution.outcome === 'NOT_FOUND') {
      return res.status(404).json({ error: 'Short link not found', status: 'NOT_FOUND' });
    }

    if (resolution.outcome === 'UNAVAILABLE') {
      return res.status(410).json({
        error: 'Link is currently unavailable',
        status: resolution.status,
        shortCode: resolution.shortCode,
        title: resolution.title,
        startsAt: resolution.startsAt,
        expiresAt: resolution.expiresAt,
      });
    }

    if (resolution.outcome === 'PASSWORD_REQUIRED') {
      return res.json({
        requiresPassword: true,
        shortCode: resolution.shortCode,
        title: resolution.title,
      });
    }

    return res.json({
      requiresPassword: false,
      shortCode: resolution.link.shortCode,
      title: resolution.link.title,
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyPassword(req, res, next) {
  try {
    const { shortCode } = req.params;
    const { password } = verifyPasswordSchema.parse(req.body);
    const { link } = await verifyLinkPassword(shortCode, password);

    const clickResult = await recordClickAndIncrement(link, req);
    if (clickResult.limitExceeded) {
      return res.status(410).json({ error: 'This link has reached its maximum click limit' });
    }

    return res.json({ redirectUrl: link.originalUrl });
  } catch (err) {
    next(err);
  }
}
