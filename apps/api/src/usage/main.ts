import { PrismaPg } from '@prisma/adapter-pg';
import { isLocalDate } from '@weekly-habits/shared';
import { PrismaClient } from '../generated/prisma/client.js';
import { formatUsage, usageFigures } from './usage-figures.js';

// Prints how the app is used: node dist/usage/main.js [YYYY-MM-DD]. With a day, only the
// families and accounts created since then (UTC). `bin/ops stats` runs it on the server.
const since = process.argv[2];

if (since && !isLocalDate(since)) {
  console.error(`${since} is not a date (YYYY-MM-DD).`);
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
try {
  console.log(formatUsage(await usageFigures(prisma, since || null)));
} finally {
  await prisma.$disconnect();
}
