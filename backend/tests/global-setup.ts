import { execSync } from 'node:child_process';

// Fresh, seeded database for every test run, in its own Postgres schema
// (kayal_test by default), separate from the store's "public" schema.
// vitest.config.mts works out the URL and puts it in KAYAL_TEST_DATABASE_URL.
export default function setup() {
  const url = process.env.KAYAL_TEST_DATABASE_URL;
  if (!url) throw new Error('KAYAL_TEST_DATABASE_URL is not set; run tests with `npm test`.');
  const schema = new URL(url).searchParams.get('schema') ?? 'public';
  if (schema === 'public' || !/^[a-z_][a-z0-9_]*$/.test(schema)) {
    throw new Error(`Refusing to reset schema "${schema}" for tests. Use a dedicated schema such as kayal_test.`);
  }

  const env = { ...process.env, DATABASE_URL: url, DIRECT_URL: url };
  execSync(`npx prisma db execute --url "${url}" --stdin`, {
    env,
    input: `DROP SCHEMA IF EXISTS "${schema}" CASCADE; CREATE SCHEMA "${schema}";`,
    stdio: ['pipe', 'ignore', 'inherit'],
  });
  execSync('npx prisma db push --skip-generate', { env, stdio: ['ignore', 'ignore', 'inherit'] });
  execSync('npx tsx prisma/seed.ts', { env, stdio: ['ignore', 'ignore', 'inherit'] });
}
