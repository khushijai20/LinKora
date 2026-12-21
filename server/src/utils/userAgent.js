export function parseUserAgent(uaString = '') {
  const ua = String(uaString || '');

  // Device detection
  let device = 'Desktop';
  if (/bot|crawler|spider|slurp|curl|wget|python-requests|postman/i.test(ua)) {
    device = 'Bot';
  } else if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    device = 'Tablet';
  } else if (/mobile|iphone|ipod|android.*mobile|blackberry|iemobile|opera mini/i.test(ua)) {
    device = 'Mobile';
  }

  // Browser detection (order matters)
  let browser = 'Other';
  if (/edg\//i.test(ua) || /edge\//i.test(ua)) {
    browser = 'Edge';
  } else if (/opr\//i.test(ua) || /opera/i.test(ua)) {
    browser = 'Opera';
  } else if (/firefox\//i.test(ua) || /fxios\//i.test(ua)) {
    browser = 'Firefox';
  } else if (/chrome\//i.test(ua) || /crios\//i.test(ua)) {
    browser = 'Chrome';
  } else if (/safari\//i.test(ua) && !/chrome|crios|android/i.test(ua)) {
    browser = 'Safari';
  } else if (/curl|postman|node-fetch|axios/i.test(ua)) {
    browser = 'API Client';
  }

  // Operating system detection
  let operatingSystem = 'Other';
  if (/windows nt/i.test(ua)) {
    operatingSystem = 'Windows';
  } else if (/iphone|ipad|ipod/i.test(ua)) {
    operatingSystem = 'iOS';
  } else if (/android/i.test(ua)) {
    operatingSystem = 'Android';
  } else if (/mac os x|macintosh/i.test(ua)) {
    operatingSystem = 'macOS';
  } else if (/linux|ubuntu|fedora|debian/i.test(ua)) {
    operatingSystem = 'Linux';
  }

  return { device, browser, operatingSystem };
}

export function normalizeReferrer(rawReferrer = '') {
  if (!rawReferrer || typeof rawReferrer !== 'string') {
    return 'Direct';
  }
  const trimmed = rawReferrer.trim();
  if (!trimmed) return 'Direct';

  try {
    const parsed = new URL(trimmed);
    return parsed.hostname.replace(/^www\./i, '') || 'Direct';
  } catch {
    return 'Direct';
  }
}
