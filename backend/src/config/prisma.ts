import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

declare global {
  var __triplankaPrisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__triplankaPrisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalThis.__triplankaPrisma = prisma;
}
