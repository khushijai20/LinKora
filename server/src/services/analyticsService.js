import { subDays, format, startOfDay } from 'date-fns';
import { prisma } from '../utils/prisma.js';
import { formatLinkResponse } from '../utils/linkStatus.js';

function countByField(rows, field) {
  const counts = new Map();
  for (const row of rows) {
    const key = row[field] || 'Unknown';
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export async function getLinkAnalytics(linkId, userId, daysParam = 30) {
  const link = await prisma.link.findUnique({
    where: { id: linkId },
    include: {
      collection: { select: { id: true, name: true } },
    },
  });

  if (!link) {
    const err = new Error('Link not found');
    err.statusCode = 404;
    throw err;
  }

  if (link.userId !== userId) {
    const err = new Error('You do not have permission to view analytics for this link');
    err.statusCode = 403;
    throw err;
  }

  const days = Math.min(90, Math.max(1, Number(daysParam) || 30));
  const since = startOfDay(subDays(new Date(), days - 1));

  const allClicks = await prisma.click.findMany({
    where: { linkId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      visitorHash: true,
      device: true,
      browser: true,
      operatingSystem: true,
      referrer: true,
      createdAt: true,
    },
  });

  const uniqueVisitorSet = new Set(allClicks.map((c) => c.visitorHash));

  // Build daily series covering [since ... today]
  const dailyMap = new Map();
  for (let i = 0; i < days; i++) {
    const d = subDays(new Date(), days - 1 - i);
    const key = format(d, 'yyyy-MM-dd');
    dailyMap.set(key, {
      date: key,
      label: format(d, 'MMM d'),
      clicks: 0,
      uniqueVisitors: new Set(),
    });
  }

  for (const click of allClicks) {
    if (click.createdAt >= since) {
      const key = format(click.createdAt, 'yyyy-MM-dd');
      const bucket = dailyMap.get(key);
      if (bucket) {
        bucket.clicks += 1;
        bucket.uniqueVisitors.add(click.visitorHash);
      }
    }
  }

  const dailyClicks = Array.from(dailyMap.values()).map((b) => ({
    date: b.date,
    label: b.label,
    clicks: b.clicks,
    uniqueVisitors: b.uniqueVisitors.size,
  }));

  const recentActivity = allClicks.slice(0, 25).map(({ visitorHash: _vh, ...safe }) => safe);

  return {
    link: formatLinkResponse(link),
    summary: {
      totalClicks: link.totalClicks,
      recordedClicks: allClicks.length,
      uniqueVisitors: uniqueVisitorSet.size,
      analyticsEnabled: link.analyticsEnabled,
    },
    dailyClicks,
    deviceBreakdown: countByField(allClicks, 'device'),
    browserBreakdown: countByField(allClicks, 'browser'),
    osBreakdown: countByField(allClicks, 'operatingSystem'),
    referrerBreakdown: countByField(allClicks, 'referrer'),
    recentActivity,
    privacy: {
      storesFullIp: false,
      usesInvasiveFingerprinting: false,
      geolocationConfigured: false,
      explanation:
        'Linkora does not store full IP addresses or set tracking cookies on visitors. Unique visitors are estimated using a daily rotating pseudonymous SHA-256 hash of a truncated IP prefix and user-agent string. Geographic analytics are disabled because no external geolocation service is configured.',
    },
  };
}
