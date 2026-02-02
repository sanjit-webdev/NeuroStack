import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/client/index.js';

import pkg from './generated/client/index.js';
const { Prisma } = pkg;

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);

// Pass the adapter directly
const prisma = new PrismaClient({ adapter }).$extends({
  query: {
    user: {
      async update({ args, query }) {
        // If someone tries to update refCode, delete it from the arguments
        if (args.data.refCode) {
          delete args.data.refCode;
        }
        return query(args);
      },
      async updateMany({ args, query }) {
        if (args.data.refCode) {
          delete args.data.refCode;
        }
        return query(args);
      }
    },
  },
});

export default prisma;
export { Prisma };