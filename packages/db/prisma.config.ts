import process from 'node:process';

import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: process.env.HANA_DATABASE_URL ?? '',
  },
  migrations: {
    seed: 'node --env-file-if-exists=../../.env --import tsx scripts/seed.mts',
  },
});
