import { prisma } from '../utils/prisma.js';
import { assertSafePublicDestination } from '../utils/urlValidator.js';

const MAX_REDIRECTS = 5;
const REQUEST_TIMEOUT_MS = 6000;
const MAX_BODY_BYTES = 16 * 1024;

async function fetchWithTimeoutAndCap(url, method = 'HEAD', fetchFn = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetchFn(url, {
      method,
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Linkora-HealthCheck/1.0 (+https://linkora.local)',
        Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
      },
    });

    // Drain only up to MAX_BODY_BYTES and cancel immediately to prevent arbitrary downloads
    if (response.body) {
      const reader = response.body.getReader();
      let received = 0;
      try {
        while (received < MAX_BODY_BYTES) {
          const { done, value } = await reader.read();
          if (done) break;
          received += value?.byteLength || 0;
        }
      } finally {
        await reader.cancel().catch(() => {});
      }
    }

    return response;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkLinkHealth(linkId, userId, deps = {}) {
  const fetchFn = deps.fetchFn || fetch;
  const lookupFn = deps.lookupFn;

  const link = await prisma.link.findUnique({ where: { id: linkId } });
  if (!link) {
    const err = new Error('Link not found');
    err.statusCode = 404;
    throw err;
  }
  if (link.userId !== userId) {
    const err = new Error('You do not have permission to check health for this link');
    err.statusCode = 403;
    throw err;
  }

  let currentUrl = link.originalUrl;
  let status = 'UNREACHABLE';
  let httpStatus = null;
  let errorMessage = null;

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      await assertSafePublicDestination(currentUrl, lookupFn);

      let response = await fetchWithTimeoutAndCap(currentUrl, 'HEAD', fetchFn);
      if (response.status === 405 || response.status === 501) {
        response = await fetchWithTimeoutAndCap(currentUrl, 'GET', fetchFn);
      }

      httpStatus = response.status;

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          status = 'REACHABLE';
          break;
        }
        if (hop === MAX_REDIRECTS) {
          status = 'UNREACHABLE';
          errorMessage = 'Too many redirects';
          break;
        }
        currentUrl = new URL(location, currentUrl).toString();
        continue;
      }

      if (response.status >= 200 && response.status < 400) {
        status = 'REACHABLE';
      } else {
        status = 'UNREACHABLE';
        errorMessage = `Destination returned HTTP ${response.status}`;
      }
      break;
    }
  } catch (err) {
    status = 'UNREACHABLE';
    if (err.name === 'AbortError') {
      errorMessage = 'Request timed out after 6 seconds';
    } else if (err.code === 'SSRF_BLOCKED' || err.code === 'INVALID_URL' || err.code === 'DNS_FAILED') {
      errorMessage = err.message;
    } else {
      errorMessage = err.message || 'Unable to reach destination URL';
    }
  }

  const record = await prisma.healthCheck.create({
    data: {
      linkId: link.id,
      status,
      httpStatus,
      errorMessage,
    },
  });

  return record;
}
