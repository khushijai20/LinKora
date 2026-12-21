import { createApp } from './app.js';
import { config } from './config/env.js';
import { prisma } from './utils/prisma.js';

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`Linkora API listening on ${config.baseUrl} (${config.nodeEnv})`);
});

async function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
