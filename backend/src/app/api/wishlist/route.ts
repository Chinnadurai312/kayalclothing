import { z } from 'zod';
import { db } from '@/lib/db';
import { HttpError, ok, parseBody, route } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { productInclude, toCard } from '@/lib/catalog';

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const items = await db.wishlistItem.findMany({
    where: { userId: user.id },
    include: { product: { include: productInclude } },
    orderBy: { createdAt: 'desc' },
  });
  return ok({ items: items.map((i) => toCard(i.product)) });
});

const schema = z.object({ slugs: z.array(z.string()).min(1).max(100) });

// POST /api/wishlist { slugs: [...] } — adds products (also used to merge a guest wishlist on login).
export const POST = route(async (req) => {
  const user = await requireUser(req);
  const { slugs } = await parseBody(req, schema);
  const products = await db.product.findMany({ where: { slug: { in: slugs } }, select: { id: true } });
  if (!products.length) throw new HttpError(404, 'Product not found.');
  for (const p of products) {
    await db.wishlistItem.upsert({
      where: { userId_productId: { userId: user.id, productId: p.id } },
      create: { userId: user.id, productId: p.id },
      update: {},
    });
  }
  return ok({ added: products.length });
});
