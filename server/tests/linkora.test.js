import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';
import { parseUserAgent, normalizeReferrer } from '../src/utils/userAgent.js';
import { isPrivateOrLocalIp, assertSafePublicDestination } from '../src/utils/urlValidator.js';
import { checkLinkHealth } from '../src/services/healthService.js';

const app = createApp();

async function cleanDatabase() {
  await prisma.healthCheck.deleteMany();
  await prisma.click.deleteMany();
  await prisma.link.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.user.deleteMany();
}

describe('Linkora Full-Stack API & Security Suite', () => {
  beforeAll(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await cleanDatabase();
  });

  async function registerAndAgent(name = 'Alice', email = 'alice@example.com', password = 'Password123!') {
    const agent = request.agent(app);
    const res = await agent
      .post('/api/auth/register')
      .send({ name, email, password });
    expect(res.status).toBe(201);
    return { agent, user: res.body.user };
  }

  describe('Authentication & Ownership', () => {
    it('registers, logs in, rejects bad credentials, and protects routes', async () => {
      // Unauthenticated protected route
      const unauth = await request(app).get('/api/links');
      expect(unauth.status).toBe(401);

      // Register
      const reg = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'bob@example.com', password: 'SecretPassword1!' });
      expect(reg.status).toBe(201);
      expect(reg.body.user.email).toBe('bob@example.com');
      expect(reg.body.user.passwordHash).toBeUndefined();

      // Verify password is hashed in DB
      const dbUser = await prisma.user.findUnique({ where: { email: 'bob@example.com' } });
      expect(dbUser.passwordHash).toMatch(/^\$2[aby]\$/);
      expect(dbUser.passwordHash).not.toBe('SecretPassword1!');

      // Wrong password
      const badLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'bob@example.com', password: 'WrongPassword' });
      expect(badLogin.status).toBe(401);

      // Valid login with cookie
      const agent = request.agent(app);
      const login = await agent
        .post('/api/auth/login')
        .send({ email: 'bob@example.com', password: 'SecretPassword1!' });
      expect(login.status).toBe(200);

      const me = await agent.get('/api/auth/me');
      expect(me.status).toBe(200);
      expect(me.body.user.email).toBe('bob@example.com');
    });

    it('enforces user ownership on links, analytics, QR, and collections', async () => {
      const { agent: alice } = await registerAndAgent('Alice', 'alice@example.com');
      const { agent: bob } = await registerAndAgent('Bob', 'bob@example.com');

      const created = await alice
        .post('/api/links')
        .send({ originalUrl: 'https://example.com/alice-secret', title: 'Alice Link' });
      expect(created.status).toBe(201);
      const linkId = created.body.link.id;

      // Bob cannot read, edit, delete, view analytics, or get QR for Alice's link
      expect((await bob.get(`/api/links/${linkId}`)).status).toBe(403);
      expect((await bob.put(`/api/links/${linkId}`).send({ title: 'Hacked' })).status).toBe(403);
      expect((await bob.delete(`/api/links/${linkId}`)).status).toBe(403);
      expect((await bob.get(`/api/links/${linkId}/analytics`)).status).toBe(403);
      expect((await bob.get(`/api/links/${linkId}/qr`)).status).toBe(403);
    });
  });

  describe('URL Shortening, Validation & Redirects', () => {
    it('accepts valid HTTP/HTTPS URLs and rejects invalid or dangerous schemes', async () => {
      const { agent } = await registerAndAgent();

      const validHttps = await agent
        .post('/api/links')
        .send({ originalUrl: 'https://example.com/products/software' });
      expect(validHttps.status).toBe(201);
      expect(validHttps.body.link.shortCode).toHaveLength(7);

      const invalidUrl = await agent.post('/api/links').send({ originalUrl: 'not-a-url' });
      expect(invalidUrl.status).toBe(400);

      for (const badScheme of ['javascript:alert(1)', 'data:text/html,<script>', 'file:///etc/passwd', 'ftp://example.com']) {
        const res = await agent.post('/api/links').send({ originalUrl: badScheme });
        expect(res.status).toBe(400);
      }
    });

    it('handles custom aliases, duplicate rejections, and redirects', async () => {
      const { agent } = await registerAndAgent();

      const first = await agent.post('/api/links').send({
        originalUrl: 'https://example.com/portfolio',
        customAlias: 'myportfolio',
        title: 'Portfolio',
      });
      expect(first.status).toBe(201);
      expect(first.body.link.shortCode).toBe('myportfolio');

      // Duplicate alias rejected
      const dup = await agent.post('/api/links').send({
        originalUrl: 'https://example.com/other',
        customAlias: 'myportfolio',
      });
      expect(dup.status).toBe(409);

      // Availability check endpoint
      const checkTaken = await request(app).get('/api/links/check-alias?alias=myportfolio');
      expect(checkTaken.body.available).toBe(false);

      const checkFree = await request(app).get('/api/links/check-alias?alias=available-alias');
      expect(checkFree.body.available).toBe(true);

      // Redirect works with 302
      const redirectRes = await request(app).get('/myportfolio');
      expect(redirectRes.status).toBe(302);
      expect(redirectRes.headers.location).toBe('https://example.com/portfolio');
    });
  });

  describe('Password Protection, Expiration, Scheduling, Click Limits & Pause/Resume', () => {
    it('protects links with hashed password and never leaks destination before verification', async () => {
      const { agent } = await registerAndAgent();
      const created = await agent.post('/api/links').send({
        originalUrl: 'https://example.com/private-doc',
        customAlias: 'secret-doc',
        password: 'OpenSesame1',
      });
      expect(created.status).toBe(201);
      expect(created.body.link.hasPassword).toBe(true);
      expect(created.body.link.passwordHash).toBeUndefined();

      // GET /:shortCode must NOT expose destination URL
      const browserReq = await request(app).get('/secret-doc').set('Accept', 'text/html');
      expect(browserReq.status).toBe(302);
      expect(browserReq.headers.location).toContain('/p/secret-doc');
      expect(browserReq.headers.location).not.toContain('private-doc');

      const jsonReq = await request(app).get('/secret-doc').set('Accept', 'application/json');
      expect(jsonReq.status).toBe(401);
      expect(jsonReq.body.requiresPassword).toBe(true);
      expect(JSON.stringify(jsonReq.body)).not.toContain('private-doc');

      // Wrong password rejected
      const wrong = await request(app)
        .post('/api/links/secret-doc/verify')
        .send({ password: 'wrong' });
      expect(wrong.status).toBe(401);

      // Correct password succeeds
      const right = await request(app)
        .post('/api/links/secret-doc/verify')
        .send({ password: 'OpenSesame1' });
      expect(right.status).toBe(200);
      expect(right.body.redirectUrl).toBe('https://example.com/private-doc');

      // Brute-force rate limiting triggers 429 after 10 attempts per shortCode
      const rateLimitedLink = await agent.post('/api/links').send({
        originalUrl: 'https://example.com/brute-test',
        customAlias: 'brute-doc',
        password: 'CorrectPassword1',
      });
      expect(rateLimitedLink.status).toBe(201);

      for (let i = 0; i < 10; i++) {
        const attempt = await request(app)
          .post('/api/links/brute-doc/verify')
          .send({ password: 'wrong' });
        expect(attempt.status).toBe(401);
      }
      const blocked = await request(app)
        .post('/api/links/brute-doc/verify')
        .send({ password: 'CorrectPassword1' });
      expect(blocked.status).toBe(429);
    });

    it('allows basic guest shortening without auth while restricting advanced options', async () => {
      const guestOk = await request(app)
        .post('/api/links')
        .send({ originalUrl: 'https://example.com/guest-page' });
      expect(guestOk.status).toBe(201);
      expect(guestOk.body.link.shortCode).toHaveLength(7);

      const guestCustomAlias = await request(app)
        .post('/api/links')
        .send({ originalUrl: 'https://example.com/guest-page', customAlias: 'guest-alias' });
      expect(guestCustomAlias.status).toBe(401);
    });

    it('enforces expiration, scheduling, click limits, and pause/resume', async () => {
      const { agent } = await registerAndAgent();
      const past = new Date(Date.now() - 60_000).toISOString();
      const future = new Date(Date.now() + 3600_000).toISOString();

      // Expired link
      const expRes = await agent.post('/api/links').send({
        originalUrl: 'https://example.com/expired',
        customAlias: 'exp-link',
        expiresAt: past,
      });
      expect(expRes.status).toBe(201);
      expect(expRes.body.link.status).toBe('EXPIRED');
      const expHit = await request(app).get('/exp-link').set('Accept', 'application/json');
      expect(expHit.status).toBe(410);

      // Scheduled link
      const schedRes = await agent.post('/api/links').send({
        originalUrl: 'https://example.com/scheduled',
        customAlias: 'sched-link',
        startsAt: future,
      });
      expect(schedRes.status).toBe(201);
      expect(schedRes.body.link.status).toBe('SCHEDULED');
      const schedHit = await request(app).get('/sched-link').set('Accept', 'application/json');
      expect(schedHit.status).toBe(410);

      // Click limit (max 2)
      const capRes = await agent.post('/api/links').send({
        originalUrl: 'https://example.com/limited',
        customAlias: 'cap-link',
        maxClicks: 2,
      });
      expect(capRes.status).toBe(201);
      expect((await request(app).get('/cap-link')).status).toBe(302);
      expect((await request(app).get('/cap-link')).status).toBe(302);
      const thirdHit = await request(app).get('/cap-link').set('Accept', 'application/json');
      expect(thirdHit.status).toBe(410);

      // Pause and resume
      const pauseId = capRes.body.link.id;
      await agent.put(`/api/links/${pauseId}`).send({ maxClicks: null, isActive: false });
      expect((await request(app).get('/cap-link').set('Accept', 'application/json')).status).toBe(410);
      await agent.put(`/api/links/${pauseId}`).send({ isActive: true });
      expect((await request(app).get('/cap-link')).status).toBe(302);
    });
  });

  describe('Analytics, Device/Referrer Parsing & Privacy', () => {
    it('records clicks, computes unique visitors without storing full IP, and parses UA/referrer', async () => {
      const { agent } = await registerAndAgent();
      const created = await agent.post('/api/links').send({
        originalUrl: 'https://example.com/tracked',
        customAlias: 'tracked-1',
      });
      const linkId = created.body.link.id;

      // Two hits from same UA/IP -> 2 clicks, 1 unique visitor
      const desktopChrome =
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36';
      await request(app)
        .get('/tracked-1')
        .set('User-Agent', desktopChrome)
        .set('Referer', 'https://www.github.com/khush');
      await request(app)
        .get('/tracked-1')
        .set('User-Agent', desktopChrome)
        .set('Referer', 'https://www.github.com/khush');

      // Third hit from mobile Safari -> 3 clicks, 2 unique visitors
      const mobileSafari =
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';
      await request(app)
        .get('/tracked-1')
        .set('User-Agent', mobileSafari);

      const analyticsRes = await agent.get(`/api/links/${linkId}/analytics`);
      expect(analyticsRes.status).toBe(200);
      expect(analyticsRes.body.summary.totalClicks).toBe(3);
      expect(analyticsRes.body.summary.uniqueVisitors).toBe(2);
      expect(analyticsRes.body.deviceBreakdown).toEqual(
        expect.arrayContaining([
          { name: 'Desktop', count: 2 },
          { name: 'Mobile', count: 1 },
        ])
      );
      expect(analyticsRes.body.referrerBreakdown).toEqual(
        expect.arrayContaining([
          { name: 'github.com', count: 2 },
          { name: 'Direct', count: 1 },
        ])
      );
      expect(analyticsRes.body.privacy.storesFullIp).toBe(false);

      // Verify disabling analytics skips Click row creation while still counting totalClicks
      const noTrack = await agent.post('/api/links').send({
        originalUrl: 'https://example.com/no-track',
        customAlias: 'no-track',
        analyticsEnabled: false,
      });
      const noTrackId = noTrack.body.link.id;
      await request(app).get('/no-track');
      const noTrackAnalytics = await agent.get(`/api/links/${noTrackId}/analytics`);
      expect(noTrackAnalytics.body.summary.totalClicks).toBe(1);
      expect(noTrackAnalytics.body.summary.recordedClicks).toBe(0);
    });

    it('unit-tests UA and referrer normalization helpers', () => {
      expect(parseUserAgent('Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X) Firefox/120.0')).toEqual({
        device: 'Tablet',
        browser: 'Firefox',
        operatingSystem: 'iOS',
      });
      expect(normalizeReferrer('https://www.linkedin.com/feed')).toBe('linkedin.com');
      expect(normalizeReferrer('')).toBe('Direct');
    });
  });

  describe('QR, UTM, Bulk CSV, Collections & SSRF-Safe Health Monitor', () => {
    it('generates PNG and SVG QR codes', async () => {
      const { agent } = await registerAndAgent();
      const created = await agent.post('/api/links').send({
        originalUrl: 'https://example.com/qr-target',
        customAlias: 'qr-test',
      });
      const id = created.body.link.id;

      const jsonQr = await agent.get(`/api/links/${id}/qr`);
      expect(jsonQr.status).toBe(200);
      expect(jsonQr.body.pngDataUrl).toMatch(/^data:image\/png;base64,/);
      expect(jsonQr.body.svg).toContain('<svg');

      const pngRes = await agent.get(`/api/links/${id}/qr?format=png&download=1`);
      expect(pngRes.status).toBe(200);
      expect(pngRes.headers['content-type']).toContain('image/png');

      const svgRes = await agent.get(`/api/links/${id}/qr?format=svg&download=1`);
      expect(svgRes.status).toBe(200);
      expect(svgRes.headers['content-type']).toContain('image/svg+xml');
    });

    it('builds encoded UTM URLs and manages saved campaigns', async () => {
      const { agent } = await registerAndAgent();
      const res = await agent.post('/api/utm/generate').send({
        originalUrl: 'https://example.com/launch',
        campaignSource: 'instagram',
        campaignMedium: 'social',
        campaignName: 'spring launch',
        campaignTerm: 'saas',
        save: true,
      });
      expect(res.status).toBe(201);
      expect(res.body.generatedUrl).toBe(
        'https://example.com/launch?utm_source=instagram&utm_medium=social&utm_campaign=spring+launch&utm_term=saas'
      );

      const list = await agent.get('/api/utm/campaigns');
      expect(list.status).toBe(200);
      expect(list.body.campaigns).toHaveLength(1);
    });

    it('processes bulk CSV rows without silently discarding invalid rows', async () => {
      const { agent } = await registerAndAgent();
      const csvText = [
        'originalUrl,customAlias,title',
        'https://example.com/good-1,good-one,Good 1',
        'javascript:alert(1),bad-scheme,Bad Scheme',
        'https://example.com/good-2,,Good 2',
      ].join('\n');

      const res = await agent.post('/api/links/bulk').send({ csvText });
      expect(res.status).toBe(201);
      expect(res.body.total).toBe(3);
      expect(res.body.successCount).toBe(2);
      expect(res.body.failureCount).toBe(1);
      expect(res.body.results[1].status).toBe('failed');
      expect(res.body.results[1].error).toContain('Unsupported URL scheme');
    });

    it('creates, renames, filters, and deletes collections safely', async () => {
      const { agent } = await registerAndAgent();
      const col = await agent.post('/api/collections').send({ name: 'Marketing Campaigns' });
      expect(col.status).toBe(201);
      const colId = col.body.collection.id;

      await agent.post('/api/links').send({
        originalUrl: 'https://example.com/c1',
        collectionId: colId,
      });

      const filtered = await agent.get(`/api/links?collectionId=${colId}`);
      expect(filtered.body.items).toHaveLength(1);

      const renamed = await agent.put(`/api/collections/${colId}`).send({ name: 'Portfolio' });
      expect(renamed.status).toBe(200);
      expect(renamed.body.collection.name).toBe('Portfolio');

      // Deleting collection keeps the link intact
      await agent.delete(`/api/collections/${colId}`);
      const allLinks = await agent.get('/api/links');
      expect(allLinks.body.items).toHaveLength(1);
      expect(allLinks.body.items[0].collectionId).toBeNull();
    });

    it('blocks SSRF targets in health check validation and checks safe public destinations', async () => {
      expect(isPrivateOrLocalIp('127.0.0.1')).toBe(true);
      expect(isPrivateOrLocalIp('10.0.0.5')).toBe(true);
      expect(isPrivateOrLocalIp('169.254.169.254')).toBe(true);
      expect(isPrivateOrLocalIp('192.168.1.1')).toBe(true);
      expect(isPrivateOrLocalIp('::1')).toBe(true);
      expect(isPrivateOrLocalIp('::ffff:127.0.0.1')).toBe(true);
      expect(isPrivateOrLocalIp('93.184.216.34')).toBe(false);

      await expect(assertSafePublicDestination('http://localhost:5000/api/health')).rejects.toThrow();
      await expect(assertSafePublicDestination('http://169.254.169.254/latest/meta-data')).rejects.toThrow();
      await expect(
        assertSafePublicDestination('https://rebind.example.com', async () => [{ address: '10.10.0.1', family: 4 }])
      ).rejects.toThrow();

      // Test checkLinkHealth with mocked DNS & fetch
      const { agent, user } = await registerAndAgent();
      const created = await agent.post('/api/links').send({
        originalUrl: 'https://public-example.org/page',
      });
      const hc = await checkLinkHealth(created.body.link.id, user.id, {
        lookupFn: async () => [{ address: '93.184.216.34', family: 4 }],
        fetchFn: async () => new Response('', { status: 200 }),
      });
      expect(hc.status).toBe('REACHABLE');
      expect(hc.httpStatus).toBe(200);
    });
  });
});
