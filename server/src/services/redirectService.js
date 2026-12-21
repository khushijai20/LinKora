import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma.js';
import { getLinkStatus, LINK_STATUS } from '../utils/linkStatus.js';
import { normalizeReferrer, parseUserAgent } from '../utils/userAgent.js';
import { createVisitorHash } from '../utils/visitorHash.js';

export async function resolveLinkForRedirect(shortCode) {
  const link = await prisma.link.findUnique({
    where: { shortCode },
  });

  if (!link) {
    return { outcome: 'NOT_FOUND' };
  }

  const status = getLinkStatus(link);
  if (status !== LINK_STATUS.ACTIVE) {
    return {
      outcome: 'UNAVAILABLE',
      status,
      shortCode: link.shortCode,
      title: link.title,
      startsAt: link.startsAt,
      expiresAt: link.expiresAt,
    };
  }

  if (link.passwordHash) {
    return {
      outcome: 'PASSWORD_REQUIRED',
      shortCode: link.shortCode,
      title: link.title,
    };
  }

  return { outcome: 'REDIRECT', link };
}

export async function recordClickAndIncrement(link, req) {
  const updated = await prisma.$transaction(async (tx) => {
    if (link.maxClicks !== null && link.maxClicks !== undefined) {
      const res = await tx.link.updateMany({
        where: {
          id: link.id,
          totalClicks: { lt: link.maxClicks },
        },
        data: {
          totalClicks: { increment: 1 },
        },
      });
      if (res.count === 0) {
        return { limitExceeded: true };
      }
    } else {
      await tx.link.update({
        where: { id: link.id },
        data: { totalClicks: { increment: 1 } },
      });
    }

    if (link.analyticsEnabled) {
      const uaString = req.get('user-agent') || '';
      const { device, browser, operatingSystem } = parseUserAgent(uaString);
      const referrer = normalizeReferrer(req.get('referer') || req.get('referrer') || '');
      const visitorHash = createVisitorHash(req.ip, uaString);

      await tx.click.create({
        data: {
          linkId: link.id,
          visitorHash,
          device,
          browser,
          operatingSystem,
          referrer,
        },
      });
    }

    return { limitExceeded: false };
  });

  return updated;
}

export async function verifyLinkPassword(shortCode, password) {
  const link = await prisma.link.findUnique({
    where: { shortCode },
  });

  if (!link) {
    const err = new Error('Short link not found');
    err.statusCode = 404;
    throw err;
  }

  const status = getLinkStatus(link);
  if (status !== LINK_STATUS.ACTIVE) {
    const err = new Error(`This link is currently unavailable (${status.toLowerCase().replace(/_/g, ' ')})`);
    err.statusCode = 410;
    err.linkStatus = status;
    throw err;
  }

  if (!link.passwordHash) {
    return { link };
  }

  const valid = await bcrypt.compare(password, link.passwordHash);
  if (!valid) {
    const err = new Error('Incorrect password. Please check and try again.');
    err.statusCode = 401;
    throw err;
  }

  return { link };
}
