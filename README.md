# Linkora — Smart URL Shortener & Link Management Platform

Linkora is a full-stack URL shortening, link management, QR generation, and privacy-conscious click analytics platform built with React, Vite, Tailwind CSS, Node.js, Express, Prisma, and SQLite.

## Project Overview

Basic URL shorteners stop at generating a short alias. Linkora provides complete lifecycle control over every short link: custom aliases, password gates, activation scheduling, expiration windows, maximum click caps, UTM campaign building, CSV bulk shortening, link collections, downloadable PNG/SVG QR codes, and SSRF-hardened destination health checks.

## Problem Statement

Individuals, developers, and marketing teams frequently share long, parameter-heavy URLs across social channels, documentation, and print media without visibility into engagement, control over link expiration, or protection against broken destinations. Existing tools either lock essential controls behind expensive tiers or rely on invasive visitor tracking.

## Objectives

- Provide fast, validated HTTP/HTTPS URL shortening with unique short codes and custom aliases.
- Deliver real, database-backed analytics while respecting visitor privacy (no full IP storage or invasive fingerprinting).
- Enforce granular link access rules: bcrypt-hashed passwords, activation schedules, expiration dates, click limits, and pause/resume toggles.
- Streamline campaign workflows with an integrated UTM builder, CSV bulk shortener, QR code exporter, and collections.
- Protect the platform against common web vulnerabilities (XSS, CSRF, SQL injection, brute-force, and SSRF).

## Features

- **Landing Page with Guest Shortening**: Visitors can shorten a limited number of links (rate-limited to 5/hour) without registering.
- **Authentication & Ownership**: JWT sessions stored in HTTP-only cookies, bcrypt password hashing, and strict user ownership checks across all resources.
- **Smart URL Shortener**: Auto-generated 7-character `nanoid` codes, live custom alias availability checks, optional titles, and collection assignment.
- **Link Management Dashboard**: Live database totals, search, status/collection filters, sorting, pagination, edit modal, pause/resume, and delete.
- **Privacy-Conscious Analytics**: Daily clicks & unique visitors (via daily rotating pseudonymous SHA-256 hashes of truncated IP prefixes + user-agent), device, browser, OS, and referrer breakdowns via Recharts, CSV export, and per-link analytics opt-out.
- **QR Code Generator**: Real PNG and vector SVG QR generation with preview, copy short URL, and file download.
- **Password-Protected Links**: Dedicated verification page (`/p/:shortCode`) and rate-limited `POST /api/links/:shortCode/verify` endpoint; destination URLs are never exposed before verification.
- **Scheduling, Expiration & Click Caps**: Automatic status transitions (`Active`, `Scheduled`, `Expired`, `Paused`, `Click limit reached`) enforced on redirect.
- **UTM Campaign Builder**: Encodes `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, and `utm_content`, saves campaigns, and shortens in one click.
- **Bulk URL Shortener**: CSV upload (up to 200 rows / 1 MB) via PapaParse with row-by-row validation, failure reporting, and downloadable results CSV.
- **Link Collections**: Create, rename, delete, and filter links by custom collections.
- **Link Health Monitor**: Manual destination reachability checks protected against SSRF (HTTP/HTTPS only, private/loopback/link-local IP blocking, DNS resolution validation, manual redirect validation, strict timeout, and bounded response reading).

## Technology Stack

**Frontend**
- React 19, Vite, JavaScript
- Tailwind CSS
- React Router
- Recharts
- Lucide React
- PapaParse, date-fns

**Backend**
- Node.js, Express.js (REST API)
- Prisma ORM + SQLite
- JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `zod`, `helmet`, `express-rate-limit`
- `qrcode`, `nanoid`, `papaparse`, `date-fns`

**Testing**
- Vitest, Supertest, React Testing Library

## Architecture Overview

```
linkora/
  client/                # React + Vite + Tailwind SPA
    src/
      components/        # Reusable UI components (StatusBadge, CopyButton, Modals)
      hooks/             # Auth context & hooks
      layouts/           # Dashboard sidebar & topbar layout
      pages/             # All 11 application pages + password/status gates
      services/          # REST API client wrapper
      utils/
  server/                # Express REST API & Redirect Engine
    prisma/
      schema.prisma      # SQLite data models
    src/
      config/            # Environment configuration
      controllers/       # HTTP request/response handlers
      middleware/        # Auth, rate limiters, error handler
      routes/            # Express route definitions
      services/          # Business logic & Prisma queries
      utils/             # URL/SSRF validator, UA parser, visitor hash, link status
      validators/        # Zod request schemas
      app.js             # Express app factory
      server.js          # HTTP server entry point
    tests/               # Automated Vitest + Supertest suite
  .env.example
  .gitignore
  README.md
```

## Database Structure

Defined in `server/prisma/schema.prisma`:

- **User**: `id`, `name`, `email` (unique), `passwordHash`, `createdAt`, `updatedAt`
- **Collection**: `id`, `userId`, `name`, `createdAt`, `updatedAt` (unique per user)
- **Link**: `id`, `userId` (nullable for guest links), `collectionId`, `originalUrl`, `shortCode` (unique), `title`, `passwordHash`, `startsAt`, `expiresAt`, `maxClicks`, `totalClicks`, `isActive`, `analyticsEnabled`, `createdAt`, `updatedAt`
- **Click**: `id`, `linkId`, `visitorHash`, `device`, `browser`, `operatingSystem`, `referrer`, `createdAt`
- **Campaign**: `id`, `userId`, `originalUrl`, `campaignSource`, `campaignMedium`, `campaignName`, `campaignTerm`, `campaignContent`, `generatedUrl`, `createdAt`
- **HealthCheck**: `id`, `linkId`, `status`, `httpStatus`, `errorMessage`, `checkedAt`

## API Documentation

### Authentication
- `POST /api/auth/register` — Register a new user and set HTTP-only JWT cookie
- `POST /api/auth/login` — Authenticate user and set HTTP-only JWT cookie
- `POST /api/auth/logout` — Clear session cookie
- `GET /api/auth/me` — Get current authenticated user
- `PUT /api/auth/profile` — Update user name or password

### Links & Redirects
- `POST /api/links` — Create a short link (supports authenticated users and rate-limited guests)
- `GET /api/links` — List user links with search, status/collection filters, sorting, pagination, and DB summary stats
- `GET /api/links/check-alias?alias=...` — Check custom alias availability
- `GET /api/links/:id` — Get single link details (owner only)
- `PUT /api/links/:id` — Update link settings, schedule, password, or active state
- `DELETE /api/links/:id` — Delete link
- `POST /api/links/bulk` — Bulk shorten from parsed rows or CSV text (max 200 rows)
- `GET /:shortCode` — Resolve short link, enforce rules/password, record click, and `302` redirect
- `GET /api/links/:shortCode/public` — Public metadata for password prompt page (never leaks destination URL)
- `POST /api/links/:shortCode/verify` — Verify link password (rate-limited) and return redirect URL

### Analytics, QR, Collections, UTM & Health
- `GET /api/links/:id/analytics?days=30` — Click time series, device/browser/OS/referrer breakdowns, and recent events
- `GET /api/links/:id/qr?format=png|svg&download=1` — QR code JSON (`pngDataUrl` + `svg`) or downloadable file
- `GET /api/collections` — List user collections
- `POST /api/collections` — Create collection
- `PUT /api/collections/:id` — Rename collection
- `DELETE /api/collections/:id` — Delete collection (preserves links)
- `POST /api/utm/generate` — Build encoded UTM URL and optionally save campaign
- `GET /api/utm/campaigns` — List saved UTM campaigns
- `DELETE /api/utm/campaigns/:id` — Delete saved campaign
- `POST /api/links/:id/health-check` — Run SSRF-safe destination reachability check

## Installation & Setup

### 1. Install Dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Environment Configuration

Copy `.env.example` into `server/.env` and update the secrets for your environment:

```env
PORT=5000
NODE_ENV=development
BASE_URL=http://localhost:5000
CLIENT_URL=http://localhost:5173
DATABASE_URL="file:./dev.db"
JWT_SECRET=replace-with-a-strong-random-jwt-secret
VISITOR_HASH_SALT=replace-with-a-strong-random-salt
COOKIE_NAME=linkora_token
```

### 3. Database Migration & Prisma Client

```bash
cd server
npx prisma generate
npx prisma db push
```

## Running the Application

Start the backend API & redirect server (port `5000`):

```bash
cd server
npm run dev
```

Start the frontend Vite development server (port `5173`):

```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://localhost:5000`, and short URLs resolve via `http://localhost:5000/:shortCode`.

## Running Tests

Push the schema to the isolated test database (`server/prisma/test.db`) and run the backend and frontend test suites:

```bash
cd server
$env:DATABASE_URL="file:./test.db"; npx prisma db push
npm test

cd ../client
npm test
```

## Security Considerations

- **Password Security**: User and link passwords are hashed with `bcrypt` (`bcryptjs`) and never returned in API responses.
- **URL Validation**: Only `http:` and `https:` URLs are accepted; `javascript:`, `data:`, `file:`, and embedded credentials are rejected.
- **SSRF Protection**: Link Health Monitor blocks `localhost`, `.local`, `.internal`, cloud metadata endpoints (`169.254.169.254`), and all private/loopback/link-local IPv4 and IPv6 ranges both before DNS lookup, after DNS resolution, and across redirect hops.
- **Privacy**: Full visitor IP addresses are never stored. Daily unique visitors use a rotating truncated-prefix SHA-256 hash.
- **Rate Limiting & Headers**: Express Helmet, CORS origin locking, HTTP-only `SameSite=Lax` cookies, request size caps, and route-specific rate limiters protect authentication, guest shortening, password verification, and health checks.

## Future Enhancements

- Optional custom domain mapping per workspace
- Optional MaxMind GeoLite2 integration for approximate country-level analytics
- Team workspaces and role-based link permissions
- Scheduled background health checks with webhook alerts
