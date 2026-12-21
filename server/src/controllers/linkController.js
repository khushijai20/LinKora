import Papa from 'papaparse';
import {
  createLinkSchema,
  updateLinkSchema,
  bulkShortenSchema,
} from '../validators/schemas.js';
import {
  createLink,
  listUserLinks,
  getUserLinkById,
  updateUserLink,
  deleteUserLink,
  checkAliasAvailability,
  bulkCreateLinks,
} from '../services/linkService.js';
import { getLinkAnalytics } from '../services/analyticsService.js';
import { generateQrForLink } from '../services/qrService.js';
import { checkLinkHealth } from '../services/healthService.js';

export async function create(req, res, next) {
  try {
    const parsed = createLinkSchema.parse(req.body);

    // Restrict advanced features if unauthenticated (anonymous landing-page visitor)
    if (!req.user) {
      if (parsed.customAlias || parsed.password || parsed.collectionId || parsed.startsAt || parsed.expiresAt || parsed.maxClicks) {
        return res.status(401).json({
          error: 'Sign in to use custom aliases, passwords, scheduling, expiration, click limits, or collections.',
        });
      }
    }

    const link = await createLink(parsed, req.user?.id || null);
    res.status(201).json({ link });
  } catch (err) {
    next(err);
  }
}

export async function list(req, res, next) {
  try {
    const data = await listUserLinks(req.user.id, req.query);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function getById(req, res, next) {
  try {
    const link = await getUserLinkById(req.params.id, req.user.id);
    res.json({ link });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const parsed = updateLinkSchema.parse(req.body);
    const link = await updateUserLink(req.params.id, req.user.id, parsed);
    res.json({ link });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const result = await deleteUserLink(req.params.id, req.user.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function checkAlias(req, res, next) {
  try {
    const alias = req.query.alias || '';
    const result = await checkAliasAvailability(alias);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function analytics(req, res, next) {
  try {
    const days = req.query.days ? Number(req.query.days) : 30;
    const data = await getLinkAnalytics(req.params.id, req.user.id, days);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function qr(req, res, next) {
  try {
    const qrData = await generateQrForLink(req.params.id, req.user.id);
    const format = String(req.query.format || 'json').toLowerCase();
    const download = req.query.download === '1' || req.query.download === 'true';

    if (download && format === 'png') {
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', `attachment; filename="linkora-${qrData.shortCode}.png"`);
      return res.send(qrData.pngBuffer);
    }

    if (download && format === 'svg') {
      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Content-Disposition', `attachment; filename="linkora-${qrData.shortCode}.svg"`);
      return res.send(qrData.svg);
    }

    res.json({
      linkId: qrData.linkId,
      shortCode: qrData.shortCode,
      title: qrData.title,
      shortUrl: qrData.shortUrl,
      pngDataUrl: qrData.pngDataUrl,
      svg: qrData.svg,
    });
  } catch (err) {
    next(err);
  }
}

export async function bulk(req, res, next) {
  try {
    let rows = req.body?.rows;
    const collectionId = req.body?.collectionId || null;

    // Also support raw CSV string upload via { csvText, collectionId }
    if (!rows && typeof req.body?.csvText === 'string') {
      if (Buffer.byteLength(req.body.csvText, 'utf8') > 1024 * 1024) {
        return res.status(413).json({ error: 'CSV payload exceeds the 1 MB limit' });
      }
      const parsedCsv = Papa.parse(req.body.csvText, {
        header: true,
        skipEmptyLines: true,
      });
      rows = (parsedCsv.data || []).map((row) => ({
        originalUrl: row.originalUrl || row.url || row.URL || row.original_url || '',
        customAlias: row.customAlias || row.alias || row.custom_alias || '',
        title: row.title || row.Title || '',
      }));
    }

    const parsed = bulkShortenSchema.parse({ rows, collectionId });
    const result = await bulkCreateLinks(parsed.rows, parsed.collectionId, req.user.id);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function healthCheck(req, res, next) {
  try {
    const result = await checkLinkHealth(req.params.id, req.user.id);
    res.json({ healthCheck: result });
  } catch (err) {
    next(err);
  }
}
