import { z } from 'zod';
import { db } from '@/lib/db';
import { HttpError, ok, parseBody, route } from '@/lib/http';
import { getUser, requireUser } from '@/lib/auth';

type Ctx = { params: Promise<{ slug: string }> };

async function findProduct(slug: string) {
  const p = await db.product.findUnique({ where: { slug }, select: { id: true } });
  if (!p) throw new HttpError(404, 'Product not found.');
  return p;
}

/** True when this user has a delivered order containing the product. */
async function hasBought(userId: string, productId: string) {
  const count = await db.orderItem.count({ where: { productId, order: { userId, status: 'DELIVERED' } } });
  return count > 0;
}

// GET /api/products/:slug/reviews?rating=5
export const GET = route<Ctx>(async (req, { params }) => {
  const { slug } = await params;
  const product = await findProduct(slug);
  const rating = Number(new URL(req.url).searchParams.get('rating') ?? 0);
  const approved = await db.review.findMany({
    where: { productId: product.id, status: 'APPROVED' },
    orderBy: { createdAt: 'desc' },
  });
  const breakdown = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: approved.filter((r) => r.rating === stars).length }));
  const avg = approved.length ? approved.reduce((n, r) => n + r.rating, 0) / approved.length : 0;

  const user = await getUser(req);
  let canReview = false;
  if (user) {
    const already = await db.review.count({ where: { productId: product.id, userId: user.id } });
    canReview = already === 0 && (await hasBought(user.id, product.id));
  }

  return ok({
    average: Math.round(avg * 10) / 10,
    count: approved.length,
    breakdown,
    canReview,
    reviews: approved
      .filter((r) => !rating || r.rating === rating)
      .map((r) => ({
        id: r.id,
        authorName: r.authorName,
        rating: r.rating,
        title: r.title,
        body: r.body,
        photos: JSON.parse(r.photos) as string[],
        verified: r.verified,
        createdAt: r.createdAt,
      })),
  });
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).default(''),
  body: z.string().trim().min(10, 'Please write at least 10 characters').max(2000),
  photos: z.array(z.string().max(500)).max(4).default([]),
});

// POST /api/products/:slug/reviews — verified buyers only; goes to moderation.
export const POST = route<Ctx>(async (req, { params }) => {
  const { slug } = await params;
  const user = await requireUser(req);
  const product = await findProduct(slug);
  if (!(await hasBought(user.id, product.id))) throw new HttpError(403, 'Only customers who received this product can review it.');
  if (await db.review.count({ where: { productId: product.id, userId: user.id } })) throw new HttpError(409, 'You have already reviewed this product.');
  const body = await parseBody(req, reviewSchema);
  await db.review.create({
    data: {
      productId: product.id,
      userId: user.id,
      authorName: user.name?.split(' ')[0] || 'Kayal customer',
      rating: body.rating,
      title: body.title,
      body: body.body,
      photos: JSON.stringify(body.photos),
      verified: true,
      status: 'PENDING',
    },
  });
  return ok({ message: 'Thank you! Your review will appear once it is approved.' }, { status: 201 });
});
