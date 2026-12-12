import { db } from '@/lib/db';
import { ok, route } from '@/lib/http';
import { listProducts, parseListQuery, productInclude, toCard } from '@/lib/catalog';

// GET /api/products?collection=cotton-salwars&sizes=M,L&sort=price-asc&page=1
// GET /api/products?slugs=a,b,c   (wishlist / recently viewed; keeps the given order)
export const GET = route(async (req) => {
  const url = new URL(req.url);
  const slugs = url.searchParams.get('slugs');
  if (slugs) {
    const list = slugs.split(',').filter(Boolean).slice(0, 50);
    const found = await db.product.findMany({ where: { slug: { in: list }, active: true }, include: productInclude });
    const bySlug = new Map(found.map((p) => [p.slug, p]));
    return ok({ items: list.map((s) => bySlug.get(s)).filter((p) => p != null).map(toCard) });
  }
  return ok(await listProducts(parseListQuery(url)));
});
