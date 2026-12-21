import { z } from 'zod';
import { validatePublicHttpUrl } from '../utils/urlValidator.js';

export const RESERVED_ALIASES = new Set([
  'api',
  'login',
  'register',
  'logout',
  'dashboard',
  'shorten',
  'links',
  'analytics',
  'qr',
  'utm',
  'bulk',
  'settings',
  'p',
  'status',
  'health',
  'favicon.ico',
  'robots.txt',
]);

const httpUrlField = z
  .string({ required_error: 'URL is required' })
  .trim()
  .superRefine((val, ctx) => {
    const check = validatePublicHttpUrl(val);
    if (!check.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: check.error,
      });
    }
  });

const customAliasField = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_-]{3,32}$/, 'Custom alias must be 3-32 characters using letters, numbers, hyphens, or underscores')
  .refine((val) => !RESERVED_ALIASES.has(val.toLowerCase()), {
    message: 'This alias is reserved and cannot be used',
  });

const nullableDateField = z
  .union([z.string().datetime({ offset: true }), z.string().datetime({ local: true }), z.string().min(1), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? 'INVALID_DATE' : d;
  })
  .refine((val) => val !== 'INVALID_DATE', {
    message: 'Invalid date/time format',
  });

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(150),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128).optional(),
});

export const createLinkSchema = z
  .object({
    originalUrl: httpUrlField,
    customAlias: z
      .union([customAliasField, z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' || v === null ? undefined : v)),
    title: z
      .union([z.string().trim().max(120, 'Title must be 120 characters or fewer'), z.null()])
      .optional()
      .transform((v) => (v === '' ? null : v)),
    collectionId: z
      .union([z.string().trim().min(1), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' ? null : v)),
    password: z
      .union([z.string().min(4, 'Link password must be at least 4 characters').max(100), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' || v === null ? undefined : v)),
    startsAt: nullableDateField,
    expiresAt: nullableDateField,
    maxClicks: z
      .union([z.coerce.number().int().min(1, 'Max clicks must be at least 1').max(10000000), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' ? null : v)),
    analyticsEnabled: z.boolean().optional().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.startsAt && data.expiresAt && data.expiresAt <= data.startsAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expiresAt'],
        message: 'Expiration date must be after the scheduled start date',
      });
    }
  });

export const updateLinkSchema = z
  .object({
    originalUrl: httpUrlField.optional(),
    customAlias: customAliasField.optional(),
    title: z.union([z.string().trim().max(120), z.null()]).optional().transform((v) => (v === '' ? null : v)),
    collectionId: z.union([z.string().trim().min(1), z.literal(''), z.null()]).optional().transform((v) => (v === '' ? null : v)),
    password: z
      .union([z.string().min(4, 'Link password must be at least 4 characters').max(100), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' ? undefined : v)),
    removePassword: z.boolean().optional(),
    startsAt: nullableDateField,
    expiresAt: nullableDateField,
    maxClicks: z
      .union([z.coerce.number().int().min(1).max(10000000), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' ? null : v)),
    isActive: z.boolean().optional(),
    analyticsEnabled: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.startsAt && data.expiresAt && data.expiresAt <= data.startsAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expiresAt'],
        message: 'Expiration date must be after the scheduled start date',
      });
    }
  });

export const verifyPasswordSchema = z.object({
  password: z.string().min(1, 'Password is required').max(100),
});

export const collectionSchema = z.object({
  name: z.string().trim().min(1, 'Collection name is required').max(60, 'Collection name must be 60 characters or fewer'),
});

export const utmSchema = z.object({
  originalUrl: httpUrlField,
  campaignSource: z.string().trim().min(1, 'Campaign source is required').max(100),
  campaignMedium: z.string().trim().min(1, 'Campaign medium is required').max(100),
  campaignName: z.string().trim().min(1, 'Campaign name is required').max(100),
  campaignTerm: z.string().trim().max(100).optional().default(''),
  campaignContent: z.string().trim().max(100).optional().default(''),
  save: z.boolean().optional().default(false),
});

export const bulkShortenSchema = z.object({
  rows: z
    .array(
      z.object({
        originalUrl: z.string().optional().default(''),
        customAlias: z.string().optional().default(''),
        title: z.string().optional().default(''),
      })
    )
    .min(1, 'At least one row is required')
    .max(200, 'Maximum 200 rows allowed per bulk upload'),
  collectionId: z.union([z.string().trim().min(1), z.literal(''), z.null()]).optional().transform((v) => (v === '' ? null : v)),
});
