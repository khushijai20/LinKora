import { prisma } from '../utils/prisma.js';

export function buildUtmUrl({
  originalUrl,
  campaignSource,
  campaignMedium,
  campaignName,
  campaignTerm = '',
  campaignContent = '',
}) {
  const url = new URL(originalUrl);
  url.searchParams.set('utm_source', campaignSource.trim());
  url.searchParams.set('utm_medium', campaignMedium.trim());
  url.searchParams.set('utm_campaign', campaignName.trim());

  if (campaignTerm && campaignTerm.trim()) {
    url.searchParams.set('utm_term', campaignTerm.trim());
  }
  if (campaignContent && campaignContent.trim()) {
    url.searchParams.set('utm_content', campaignContent.trim());
  }

  return url.toString();
}

export async function generateUtm(userId, payload) {
  const generatedUrl = buildUtmUrl(payload);

  let campaign = null;
  if (payload.save && userId) {
    campaign = await prisma.campaign.create({
      data: {
        userId,
        originalUrl: payload.originalUrl,
        campaignSource: payload.campaignSource.trim(),
        campaignMedium: payload.campaignMedium.trim(),
        campaignName: payload.campaignName.trim(),
        campaignTerm: payload.campaignTerm?.trim() || null,
        campaignContent: payload.campaignContent?.trim() || null,
        generatedUrl,
      },
    });
  }

  return {
    generatedUrl,
    campaign,
  };
}

export async function listUserCampaigns(userId) {
  return prisma.campaign.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function deleteUserCampaign(userId, campaignId) {
  const existing = await prisma.campaign.findUnique({ where: { id: campaignId } });
  if (!existing) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    throw err;
  }
  if (existing.userId !== userId) {
    const err = new Error('You do not have permission to delete this campaign');
    err.statusCode = 403;
    throw err;
  }
  await prisma.campaign.delete({ where: { id: campaignId } });
  return { deleted: true, id: campaignId };
}
