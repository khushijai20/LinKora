import dns from 'dns/promises';
import net from 'net';

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);
const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
]);

export function validatePublicHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') {
    return { valid: false, error: 'URL must be a string' };
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'URL is required' };
  }

  if (trimmed.length > 2048) {
    return { valid: false, error: 'URL must be 2048 characters or fewer' };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Invalid URL format. Include http:// or https://' };
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    return {
      valid: false,
      error: `Unsupported URL scheme "${parsed.protocol}". Only http:// and https:// are allowed.`,
    };
  }

  if (!parsed.hostname || parsed.hostname.length > 253) {
    return { valid: false, error: 'URL must include a valid hostname' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: 'Embedded credentials in URLs are not allowed' };
  }

  return { valid: true, url: parsed.toString(), parsed };
}

function ipv4ToInt(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return null;
  }
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function inCidr4(ipInt, baseStr, maskBits) {
  const baseInt = ipv4ToInt(baseStr);
  if (baseInt === null) return false;
  const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

export function isPrivateOrLocalIp(ip) {
  if (!ip) return true;
  const normalized = ip.toLowerCase().trim();

  if (net.isIPv4(normalized)) {
    const ipInt = ipv4ToInt(normalized);
    if (ipInt === null) return true;
    const blockedRanges = [
      ['0.0.0.0', 8],
      ['10.0.0.0', 8],
      ['100.64.0.0', 10],
      ['127.0.0.0', 8],
      ['169.254.0.0', 16],
      ['172.16.0.0', 12],
      ['192.0.0.0', 24],
      ['192.0.2.0', 24],
      ['192.168.0.0', 16],
      ['198.18.0.0', 15],
      ['198.51.100.0', 24],
      ['203.0.113.0', 24],
      ['224.0.0.0', 4],
      ['240.0.0.0', 4],
    ];
    return blockedRanges.some(([base, bits]) => inCidr4(ipInt, base, bits));
  }

  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;

    // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1 or ::ffff:7f00:1
    if (normalized.startsWith('::ffff:')) {
      const rest = normalized.slice(7);
      if (net.isIPv4(rest)) {
        return isPrivateOrLocalIp(rest);
      }
      const hexParts = rest.split(':');
      if (hexParts.length === 2) {
        const hi = parseInt(hexParts[0], 16);
        const lo = parseInt(hexParts[1], 16);
        if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
          const v4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
          return isPrivateOrLocalIp(v4);
        }
      }
    }

    const firstGroup = normalized.split(':')[0] || '0';
    const firstWord = parseInt(firstGroup, 16);
    if (Number.isNaN(firstWord)) return true;

    // fc00::/7 (Unique Local Address)
    if ((firstWord & 0xfe00) === 0xfc00) return true;
    // fe80::/10 (Link-Local)
    if ((firstWord & 0xffc0) === 0xfe80) return true;
    // ff00::/8 (Multicast)
    if ((firstWord & 0xff00) === 0xff00) return true;

    return false;
  }

  return true;
}

export async function assertSafePublicDestination(rawUrl, lookupFn = dns.lookup) {
  const validated = validatePublicHttpUrl(rawUrl);
  if (!validated.valid) {
    const err = new Error(validated.error);
    err.code = 'INVALID_URL';
    throw err;
  }

  const hostname = validated.parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.arpa')
  ) {
    const err = new Error('Destination hostname is not permitted for health checks');
    err.code = 'SSRF_BLOCKED';
    throw err;
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrLocalIp(hostname)) {
      const err = new Error('Private, loopback, or link-local IP addresses are blocked');
      err.code = 'SSRF_BLOCKED';
      throw err;
    }
    return { url: validated.url, hostname, addresses: [hostname] };
  }

  let records;
  try {
    records = await lookupFn(hostname, { all: true });
  } catch {
    const err = new Error('DNS resolution failed for destination hostname');
    err.code = 'DNS_FAILED';
    throw err;
  }

  if (!Array.isArray(records) || records.length === 0) {
    const err = new Error('No DNS records found for destination hostname');
    err.code = 'DNS_FAILED';
    throw err;
  }

  for (const rec of records) {
    if (isPrivateOrLocalIp(rec.address)) {
      const err = new Error('Destination resolves to a blocked private or local IP address');
      err.code = 'SSRF_BLOCKED';
      throw err;
    }
  }

  return {
    url: validated.url,
    hostname,
    addresses: records.map((r) => r.address),
  };
}
