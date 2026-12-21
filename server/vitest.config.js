import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    fileParallelism: false,
    testTimeout: 15000,
    hookTimeout: 15000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'file:./test.db',
      JWT_SECRET: 'linkora-test-jwt-secret',
      VISITOR_HASH_SALT: 'linkora-test-visitor-salt',
      BASE_URL: 'http://localhost:5000',
      CLIENT_URL: 'http://localhost:5173',
    },
  },
});
