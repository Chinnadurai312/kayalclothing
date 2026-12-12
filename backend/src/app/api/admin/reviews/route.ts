import { db } from '@/lib/db';
import { ok, route } from '@/lib/http';
import { requireAdmin } from '@/lib/auth';

export const GET = route(async (req) => {
  await requireAdmin(req);
  const status = new URL(req.url).searchParams.get('status') ?? 'PENDING';
  const reviews = await db.review.findMany({
    where: status === 'ALL' ? {} : { status },
    include: { product: { select: { title: true, slug: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return ok({ items: reviews.map((r) => ({ ...r, photos: JSON.parse(r.photos) as string[] })) });
});
