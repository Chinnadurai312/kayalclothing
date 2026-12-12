import { z } from 'zod';
import { ok, parseBody, route } from '@/lib/http';
import { requireAdmin } from '@/lib/auth';
import { importCsv } from '@/lib/admin-products';

// POST /api/admin/products/import { csv: "..." }
export const POST = route(async (req) => {
  await requireAdmin(req);
  const { csv } = await parseBody(req, z.object({ csv: z.string().min(1).max(2_000_000) }));
  const results = await importCsv(csv);
  return ok({
    results,
    created: results.filter((r) => r.status === 'created').length,
    updated: results.filter((r) => r.status === 'updated').length,
    errors: results.filter((r) => r.status === 'error').length,
  });
});
