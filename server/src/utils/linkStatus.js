import { config } from '../config/env.js';

export const LINK_STATUS = {
  ACTIVE: 'ACTIVE',
  SCHEDULED: 'SCHEDULED',
  EXPIRED: 'EXPIRED',
  PAUSED: 'PAUSED',
  CLICK_LIMIT_REACHED: 'CLICK_LIMIT_REACHED',
};

export function getLinkStatus(link, now = new Date()) {
  if (!link.isActive) {
    return LINK_STATUS.PAUSED;
  }
  if (link.startsAt && new Date(link.startsAt) > now) {
    return LINK_STATUS.SCHEDULED;
  }
  if (link.expiresAt && new Date(link.expiresAt) <= now) {
    return LINK_STATUS.EXPIRED;
  }
  if (link.maxClicks !== null && link.maxClicks !== undefined && link.totalClicks >= link.maxClicks) {
    return LINK_STATUS.CLICK_LIMIT_REACHED;
  }
  return LINK_STATUS.ACTIVE;
}

export function formatLinkResponse(link, baseUrl = config.baseUrl) {
  if (!link) return null;
  const { passwordHash, ...safeFields } = link;
  return {
    ...safeFields,
    hasPassword: Boolean(passwordHash),
    shortUrl: `${baseUrl}/${link.shortCode}`,
    status: getLinkStatus(link),
  };
}
