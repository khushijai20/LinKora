import QRCode from 'qrcode';
import { prisma } from '../utils/prisma.js';
import { config } from '../config/env.js';

export async function generateQrForLink(linkId, userId) {
  const link = await prisma.link.findUnique({
    where: { id: linkId },
    select: { id: true, userId: true, shortCode: true, title: true, originalUrl: true },
  });

  if (!link) {
    const err = new Error('Link not found');
    err.statusCode = 404;
    throw err;
  }

  if (link.userId !== userId) {
    const err = new Error('You do not have permission to generate QR codes for this link');
    err.statusCode = 403;
    throw err;
  }

  const shortUrl = `${config.baseUrl}/${link.shortCode}`;

  const [pngDataUrl, svgString, pngBuffer] = await Promise.all([
    QRCode.toDataURL(shortUrl, {
      width: 512,
      margin: 2,
      color: { dark: '#171717', light: '#FFFFFF' },
    }),
    QRCode.toString(shortUrl, {
      type: 'svg',
      margin: 2,
      color: { dark: '#171717', light: '#FFFFFF' },
    }),
    QRCode.toBuffer(shortUrl, {
      width: 512,
      margin: 2,
      color: { dark: '#171717', light: '#FFFFFF' },
    }),
  ]);

  return {
    linkId: link.id,
    shortCode: link.shortCode,
    title: link.title,
    shortUrl,
    pngDataUrl,
    svg: svgString,
    pngBuffer,
  };
}
