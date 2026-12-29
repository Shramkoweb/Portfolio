import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../generated/client';
import { pinSslMode } from './database-url';

function createClient() {
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: pinSslMode(process.env.DATABASE_URL),
      // pg waits forever by default, so an unreachable database would hold
      // every request until the function itself times out.
      connectionTimeoutMillis: 5_000,
      // Counted in the client. `statement_timeout` would cancel the query on
      // the server too, but it is a startup parameter, and PgBouncer refuses
      // connections that send one it does not know.
      query_timeout: 10_000,
    }),
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createClient>;
};

const prisma = globalForPrisma.prisma ?? createClient();

// A hot reload evaluates this module again; without the global each one would
// open another pool.
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;
