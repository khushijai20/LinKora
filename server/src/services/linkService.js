import bcrypt from 'bcryptjs';
import { customAlphabet } from 'nanoid';
import { prisma } from '../utils/prisma.js';
import { formatLinkResponse, getLinkStatus, LINK_STATUS } from '../utils/linkStatus.js';
import { RESERVED_ALIASES } from '../validators/schemas.js';
import { validatePublicHttpUrl } from '../utils/urlValidator.js';
import { config } from '../config/env.js';

const generateCode = customAlphabet('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', 7);

export async function generateUniqueShortCode() {
  for (let i = 0; i < 8; i++) {
    const candidate = generateCode();
    if (RESERVED_ALIASES.has(candidate.toLowerCase())) continue;
    const existing = await prisma.link.findUnique({
      where: { shortCode: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
  }
  const err = new Error('Could not generate a unique short code. Please try again.');
  err.statusCode = 500;
  throw err;
}

export async function checkAliasAvailability(alias) {
  const trimmed = String(alias || '').trim();
  if (!/^[a-zA-Z0-9_-]{3,32}$/.test(trimmed)) {
    return {
      available: false,
      reason: 'Alias must be 3-32 characters using letters, numbers, hyphens, or underscores',
    };
  }
  if (RESERVED_ALIASES.has(trimmed.toLowerCase())) {
    return { available: false, reason: 'This alias is reserved' };
  }
  const existing = await prisma.link.findUnique({
    where: { shortCode: trimmed },
    select: { id: true },
  });
  if (existing) {
    return { available: false, reason: 'This custom alias is already taken' };
  }
  return { available: true };
}

async function verifyCollectionOwnership(collectionId, userId) {
  if (!collectionId) return null;
  if (!userId) {
    const err = new Error('Sign in to assign links to collections');
    err.statusCode = 401;
    throw err;
  }
  const collection = await prisma.collection.findFirst({
    where: { id: collectionId, userId },
    select: { id: true },
  });
  if (!collection) {
    const err = new Error('Selected collection was not found');
    err.statusCode = 404;
    throw err;
  }
  return collection.id;
}

export async function createLink(data, userId = null) {
  let shortCode;
  if (data.customAlias) {
    const existing = await prisma.link.findUnique({
      where: { shortCode: data.customAlias },
      select: { id: true },
    });
    if (existing) {
      const err = new Error('This custom alias is already taken');
      err.statusCode = 409;
      throw err;
    }
    shortCode = data.customAlias;
  } else {
    shortCode = await generateUniqueShortCode();
  }

  const validCollectionId = await verifyCollectionOwnership(data.collectionId, userId);
  const passwordHash = data.password ? await bcrypt.hash(data.password, 10) : null;

  const created = await prisma.link.create({
    data: {
      userId,
      collectionId: validCollectionId,
      originalUrl: data.originalUrl,
      shortCode,
      title: data.title || null,
      passwordHash,
      startsAt: data.startsAt || null,
      expiresAt: data.expiresAt || null,
      maxClicks: data.maxClicks ?? null,
      analyticsEnabled: data.analyticsEnabled ?? true,
    },
    include: {
      collection: { select: { id: true, name: true } },
      healthChecks: { orderBy: { checkedAt: 'desc' }, take: 1 },
    },
  });

  return formatLinkResponse(created);
}

export async function listUserLinks(userId, query = {}) {
  const {
    search = '',
    status = 'ALL',
    collectionId = 'ALL',
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = 1,
    limit = 10,
  } = query;

  const allUserLinks = await prisma.link.findMany({
    where: { userId },
    include: {
      collection: { select: { id: true, name: true } },
      healthChecks: { orderBy: { checkedAt: 'desc' }, take: 1 },
    },
    orderBy: { createdAt: 'desc' },
  });

  const now = new Date();
  const formattedAll = allUserLinks.map((link) => ({
    ...formatLinkResponse(link),
    latestHealthCheck: link.healthChecks?.[0] || null,
    healthChecks: undefined,
  }));

  // Compute summary stats across all user links
  const summary = {
    totalLinks: formattedAll.length,
    totalClicks: formattedAll.reduce((sum, l) => sum + l.totalClicks, 0),
    activeLinks: formattedAll.filter((l) => l.status === LINK_STATUS.ACTIVE).length,
    expiredLinks: formattedAll.filter((l) => l.status === LINK_STATUS.EXPIRED).length,
    scheduledLinks: formattedAll.filter((l) => l.status === LINK_STATUS.SCHEDULED).length,
    pausedLinks: formattedAll.filter((l) => l.status === LINK_STATUS.PAUSED).length,
    clickLimitReachedLinks: formattedAll.filter((l) => l.status === LINK_STATUS.CLICK_LIMIT_REACHED).length,
  };

  let filtered = formattedAll;

  if (collectionId && collectionId !== 'ALL') {
    if (collectionId === 'NONE') {
      filtered = filtered.filter((l) => !l.collectionId);
    } else {
      filtered = filtered.filter((l) => l.collectionId === collectionId);
    }
  }

  if (status && status !== 'ALL') {
    filtered = filtered.filter((l) => l.status === status);
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(
      (l) =>
        (l.title && l.title.toLowerCase().includes(q)) ||
        l.shortCode.toLowerCase().includes(q) ||
        l.originalUrl.toLowerCase().includes(q)
    );
  }

  const orderDir = sortOrder === 'asc' ? 1 : -1;
  filtered.sort((a, b) => {
    if (sortBy === 'totalClicks') {
      return (a.totalClicks - b.totalClicks) * orderDir;
    }
    if (sortBy === 'title') {
      return (a.title || a.shortCode).localeCompare(b.title || b.shortCode) * orderDir;
    }
    return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * orderDir;
  });

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const totalFiltered = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / parsedLimit));
  const safePage = Math.min(parsedPage, totalPages);
  const items = filtered.slice((safePage - 1) * parsedLimit, safePage * parsedLimit);

  return {
    items,
    pagination: {
      page: safePage,
      limit: parsedLimit,
      totalItems: totalFiltered,
      totalPages,
    },
    summary,
    computedAt: now.toISOString(),
  };
}

export async function getUserLinkById(linkId, userId) {
  const link = await prisma.link.findUnique({
    where: { id: linkId },
    include: {
      collection: { select: { id: true, name: true } },
      healthChecks: { orderBy: { checkedAt: 'desc' }, take: 5 },
    },
  });

  if (!link) {
    const err = new Error('Link not found');
    err.statusCode = 404;
    throw err;
  }

  if (link.userId !== userId) {
    const err = new Error('You do not have permission to access this link');
    err.statusCode = 403;
    throw err;
  }

  return {
    ...formatLinkResponse(link),
    latestHealthCheck: link.healthChecks?.[0] || null,
  };
}

export async function updateUserLink(linkId, userId, data) {
  const existing = await prisma.link.findUnique({ where: { id: linkId } });
  if (!existing) {
    const err = new Error('Link not found');
    err.statusCode = 404;
    throw err;
  }
  if (existing.userId !== userId) {
    const err = new Error('You do not have permission to modify this link');
    err.statusCode = 403;
    throw err;
  }

  const effectiveStartsAt = data.startsAt !== undefined ? data.startsAt : existing.startsAt;
  const effectiveExpiresAt = data.expiresAt !== undefined ? data.expiresAt : existing.expiresAt;
  if (effectiveStartsAt && effectiveExpiresAt && effectiveExpiresAt <= effectiveStartsAt) {
    const err = new Error('Expiration date must be after the scheduled start date');
    err.statusCode = 400;
    throw err;
  }

  const updateData = {};

  if (data.originalUrl !== undefined) updateData.originalUrl = data.originalUrl;
  if (data.title !== undefined) updateData.title = data.title;
  if (data.startsAt !== undefined) updateData.startsAt = data.startsAt;
  if (data.expiresAt !== undefined) updateData.expiresAt = data.expiresAt;
  if (data.maxClicks !== undefined) updateData.maxClicks = data.maxClicks;
  if (data.isActive !== undefined) updateData.isActive = data.isActive;
  if (data.analyticsEnabled !== undefined) updateData.analyticsEnabled = data.analyticsEnabled;

  if (data.collectionId !== undefined) {
    updateData.collectionId = await verifyCollectionOwnership(data.collectionId, userId);
  }

  if (data.customAlias && data.customAlias !== existing.shortCode) {
    const taken = await prisma.link.findUnique({
      where: { shortCode: data.customAlias },
      select: { id: true },
    });
    if (taken) {
      const err = new Error('This custom alias is already taken');
      err.statusCode = 409;
      throw err;
    }
    updateData.shortCode = data.customAlias;
  }

  if (data.removePassword) {
    updateData.passwordHash = null;
  } else if (data.password) {
    updateData.passwordHash = await bcrypt.hash(data.password, 10);
  }

  const updated = await prisma.link.update({
    where: { id: linkId },
    data: updateData,
    include: {
      collection: { select: { id: true, name: true } },
      healthChecks: { orderBy: { checkedAt: 'desc' }, take: 1 },
    },
  });

  return {
    ...formatLinkResponse(updated),
    latestHealthCheck: updated.healthChecks?.[0] || null,
  };
}

export async function deleteUserLink(linkId, userId) {
  const existing = await prisma.link.findUnique({ where: { id: linkId } });
  if (!existing) {
    const err = new Error('Link not found');
    err.statusCode = 404;
    throw err;
  }
  if (existing.userId !== userId) {
    const err = new Error('You do not have permission to delete this link');
    err.statusCode = 403;
    throw err;
  }

  await prisma.link.delete({ where: { id: linkId } });
  return { deleted: true, id: linkId };
}

export async function bulkCreateLinks(rows, collectionId, userId) {
  const validCollectionId = await verifyCollectionOwnership(collectionId, userId);
  const results = [];
  let successCount = 0;
  let failureCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const rowNumber = i + 1;
    const rawUrl = (rows[i].originalUrl || '').trim();
    const rawAlias = (rows[i].customAlias || '').trim();
    const rawTitle = (rows[i].title || '').trim();

    const urlCheck = validatePublicHttpUrl(rawUrl);
    if (!urlCheck.valid) {
      failureCount++;
      results.push({
        rowNumber,
        originalUrl: rawUrl,
        customAlias: rawAlias || null,
        title: rawTitle || null,
        status: 'failed',
        shortCode: null,
        shortUrl: null,
        error: urlCheck.error,
      });
      continue;
    }

    let shortCode;
    if (rawAlias) {
      if (!/^[a-zA-Z0-9_-]{3,32}$/.test(rawAlias)) {
        failureCount++;
        results.push({
          rowNumber,
          originalUrl: urlCheck.url,
          customAlias: rawAlias,
          title: rawTitle || null,
          status: 'failed',
          shortCode: null,
          shortUrl: null,
          error: 'Custom alias must be 3-32 characters (letters, numbers, hyphens, underscores)',
        });
        continue;
      }
      if (RESERVED_ALIASES.has(rawAlias.toLowerCase())) {
        failureCount++;
        results.push({
          rowNumber,
          originalUrl: urlCheck.url,
          customAlias: rawAlias,
          title: rawTitle || null,
          status: 'failed',
          shortCode: null,
          shortUrl: null,
          error: 'Custom alias is reserved',
        });
        continue;
      }
      const existing = await prisma.link.findUnique({
        where: { shortCode: rawAlias },
        select: { id: true },
      });
      if (existing) {
        failureCount++;
        results.push({
          rowNumber,
          originalUrl: urlCheck.url,
          customAlias: rawAlias,
          title: rawTitle || null,
          status: 'failed',
          shortCode: null,
          shortUrl: null,
          error: 'Custom alias is already taken',
        });
        continue;
      }
      shortCode = rawAlias;
    } else {
      shortCode = await generateUniqueShortCode();
    }

    try {
      const created = await prisma.link.create({
        data: {
          userId,
          collectionId: validCollectionId,
          originalUrl: urlCheck.url,
          shortCode,
          title: rawTitle ? rawTitle.slice(0, 120) : null,
          analyticsEnabled: true,
        },
      });
      successCount++;
      results.push({
        rowNumber,
        originalUrl: created.originalUrl,
        customAlias: rawAlias || null,
        title: created.title,
        status: 'success',
        shortCode: created.shortCode,
        shortUrl: `${config.baseUrl}/${created.shortCode}`,
        error: null,
      });
    } catch (e) {
      failureCount++;
      results.push({
        rowNumber,
        originalUrl: rawUrl,
        customAlias: rawAlias || null,
        title: rawTitle || null,
        status: 'failed',
        shortCode: null,
        shortUrl: null,
        error: e.message || 'Failed to create short link',
      });
    }
  }

  return {
    total: rows.length,
    successCount,
    failureCount,
    results,
  };
}
