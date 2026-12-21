import crypto from 'crypto';
import net from 'net';
import { config } from '../config/env.js';

function anonymizeIpPrefix(ip = '') {
  const cleaned = String(ip).replace(/^::ffff:/i, '').trim();
  if (net.isIPv4(cleaned)) {
    const parts = cleaned.split('.');
    return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
  }
  if (net.isIPv6(cleaned)) {
    const parts = cleaned.split(':');
    return `${parts.slice(0, 3).join(':')}::`;
  }
  return 'unknown';
}

/**
 * Generates a daily rotating pseudonymous visitor hash without storing full IP addresses.
 */
export function createVisitorHash(ip, userAgent = '', date = new Date()) {
  const dayBucket = date.toISOString().slice(0, 10);
  const ipPrefix = anonymizeIpPrefix(ip);
  const input = `${config.visitorHashSalt}|${dayBucket}|${ipPrefix}|${String(userAgent).slice(0, 200)}`;
  return crypto.createHash('sha256').update(input).digest('hex').slice(0, 24);
}
