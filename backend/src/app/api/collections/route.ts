import { db } from '@/lib/db';
import { ok, route } from '@/lib/http';

export const GET = route(async () => {
  const collections = await db.collection.findMany({ orderBy: { sortOrder: 'asc' } });
  return ok({ collections });
});
