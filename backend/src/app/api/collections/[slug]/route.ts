import { db } from '@/lib/db';
import { HttpError, ok, route } from '@/lib/http';
import { VIRTUAL_COLLECTIONS } from '@/lib/catalog';

export const GET = route<{ params: Promise<{ slug: string }> }>(async (_req, { params }) => {
  const { slug } = await params;
  const virtual = VIRTUAL_COLLECTIONS[slug];
  if (virtual) return ok({ slug, ...virtual, image: '' });
  const col = await db.collection.findUnique({ where: { slug } });
  if (!col) throw new HttpError(404, 'Collection not found.');
  return ok({ slug: col.slug, title: col.title, description: col.description, image: col.image });
});
