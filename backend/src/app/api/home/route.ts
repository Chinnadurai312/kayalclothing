import { db } from '@/lib/db';
import { ok, route } from '@/lib/http';
import { productInclude, sortProducts, toCard, totalStock } from '@/lib/catalog';
import { getSettings } from '@/lib/site';

export const GET = route(async () => {
  const [banners, testimonials, reels, categories, products, settings] = await Promise.all([
    db.banner.findMany({ where: { active: true }, orderBy: { position: 'asc' } }),
    db.testimonial.findMany({ where: { active: true }, orderBy: { position: 'asc' } }),
    db.reel.findMany({ where: { active: true }, orderBy: { position: 'asc' } }),
    db.collection.findMany({ where: { isCategory: true }, orderBy: { sortOrder: 'asc' }, take: 6 }),
    db.product.findMany({ where: { active: true }, include: productInclude }),
    getSettings(),
  ]);
  const inStock = products.filter((p) => totalStock(p) > 0);
  return ok({
    banners,
    categories,
    newArrivals: sortProducts(inStock, 'newest').slice(0, 10).map(toCard),
    bestSellers: sortProducts(inStock, 'best-selling').slice(0, 8).map(toCard),
    testimonials,
    reels,
    rating: settings.stats,
  });
});
