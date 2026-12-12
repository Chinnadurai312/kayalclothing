import { z } from 'zod';
import { db } from '@/lib/db';
import { HttpError, ok, parseBody, route } from '@/lib/http';
import { requireAdmin } from '@/lib/auth';

type Ctx = { params: Promise<{ id: string }> };

/** Keeps the product's average rating in step with its approved reviews. */
async function refreshRating(productId: string) {
  const agg = await db.review.aggregate({ where: { productId, status: 'APPROVED' }, _avg: { rating: true }, _count: true });
  await db.product.update({ where: { id: productId }, data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count } });
}

export const PATCH = route<Ctx>(async (req, { params }) => {
  await requireAdmin(req);
  const { id } = await params;
  const { status } = await parseBody(req, z.object({ status: z.enum(['APPROVED', 'REJECTED', 'PENDING']) }));
  const review = await db.review.findUnique({ where: { id } });
  if (!review) throw new HttpError(404, 'Review not found.');
  await db.review.update({ where: { id }, data: { status } });
  await refreshRating(review.productId);
  return ok({ updated: true });
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  await requireAdmin(req);
  const { id } = await params;
  const review = await db.review.findUnique({ where: { id } });
  if (!review) throw new HttpError(404, 'Review not found.');
  await db.review.delete({ where: { id } });
  await refreshRating(review.productId);
  return ok({ deleted: true });
});
