import path from 'node:path';
import { defineConfig } from 'vitest/config';

/**
 * Test database: TEST_DATABASE_URL if set, otherwise DIRECT_URL pointed at a
 * separate "kayal_test" schema in the same Supabase database. Tests never use
 * the "public" schema the store runs on. tests/global-setup.ts resets it.
 */
function testDatabaseUrl(): string {
  try {
    process.loadEnvFile(path.join(import.meta.dirname, '.env'));
  } catch {
    /* env may come from the shell (CI) instead */
  }
  const raw = process.env.TEST_DATABASE_URL || process.env.DIRECT_URL;
  if (!raw?.startsWith('postgres') || raw.includes('[PROJECT-REF]')) {
    throw new Error('Tests need a Postgres database: set DIRECT_URL (Supabase session pooler) or TEST_DATABASE_URL in backend/.env.');
  }
  const url = new URL(raw);
  if (!url.searchParams.get('schema')) url.searchParams.set('schema', 'kayal_test');
  return url.toString();
}

const DATABASE_URL = testDatabaseUrl();
process.env.KAYAL_TEST_DATABASE_URL = DATABASE_URL; // read by global-setup (same process)

export default defineConfig({
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  test: {
    environment: 'node',
    globalSetup: './tests/global-setup.ts',
    env: {
      DATABASE_URL,
      DIRECT_URL: DATABASE_URL,
      JWT_SECRET: 'test-secret-for-vitest-only-0123456789',
      DEV_SHOW_OTP: 'true',
      RAZORPAY_KEY_ID: '',
      RAZORPAY_KEY_SECRET: '',
      RESEND_API_KEY: '',
      SMS_PROVIDER_API_KEY: '',
    },
    fileParallelism: false, // tests share one seeded schema
  },
});
