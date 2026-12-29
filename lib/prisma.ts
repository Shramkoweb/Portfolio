import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../generated/client';
import { pinSslMode } from './database-url';

function createClient() {
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: pinSslMode(process.env.DATABASE_URL),
      connectionTimeoutMillis: 5_000,
      // PgBouncer refuses the statement_timeout startup parameter: https://www.pgbouncer.org/config.html#ignore_startup_parameters
      query_timeout: 10_000,
    }),
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createClient>;
};

const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;
