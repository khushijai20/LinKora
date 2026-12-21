import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProd = process.env.NODE_ENV === 'production';

if (isProd && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be defined in production');
}

export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  baseUrl: (process.env.BASE_URL || 'http://localhost:5000').replace(/\/+$/, ''),
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  jwtSecret: process.env.JWT_SECRET || 'linkora-dev-secret-change-me',
  visitorHashSalt: process.env.VISITOR_HASH_SALT || 'linkora-dev-visitor-salt',
  cookieName: process.env.COOKIE_NAME || 'linkora_token',
  isProd,
};
