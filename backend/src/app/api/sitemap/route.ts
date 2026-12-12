import { db } from '@/lib/db';

// GET /api/sitemap — XML sitemap. The storefront serves it at /sitemap.xml via a rewrite.
export async function GET(req: Request) {
  const origin = process.env.FRONTEND_ORIGIN || new URL(req.url).origin;
  const [products, collections] = await Promise.all([
    db.product.findMany({ where: { active: true }, select: { slug: true, updatedAt: true } }),
    db.collection.findMany({ select: { slug: true } }),
  ]);
  const pages = ['', '/collections/all', '/collections/new-arrivals', '/collections/sale', '/about', '/contact', '/faq', '/size-guide', '/shipping', '/returns'];
  const urls = [
    ...pages.map((p) => `<url><loc>${origin}${p}</loc></url>`),
    ...collections.map((c) => `<url><loc>${origin}/collections/${c.slug}</loc></url>`),
    ...products.map((p) => `<url><loc>${origin}/products/${p.slug}</loc><lastmod>${p.updatedAt.toISOString()}</lastmod></url>`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=3600' } });
}
