import { ok, route } from '@/lib/http';
import { listProducts } from '@/lib/catalog';
import { rateLimit } from '@/lib/rate-limit';
import { clientIp } from '@/lib/http';

const POPULAR_SEARCHES = ['Cotton salwar', 'Chanderi', 'Festive silk', 'Co-ord set', 'Plus size', 'Anarkali'];

// GET /api/search/suggest?q=chandheri
export const GET = route(async (req) => {
  rateLimit(`suggest:${clientIp(req)}`, 120, 60_000);
  const q = (new URL(req.url).searchParams.get('q') ?? '').slice(0, 80);
  if (q.trim().length < 2) return ok({ query: q, products: [], popular: POPULAR_SEARCHES, total: 0 });
  const result = await listProducts({ q, sort: 'relevance', page: 1, pageSize: 6 });
  return ok({
    query: q,
    total: result.total,
    products: result.items.map((p) => ({ slug: p.slug, title: p.title, price: p.price, mrp: p.mrp, image: p.images[0] })),
    popular: POPULAR_SEARCHES,
  });
});
