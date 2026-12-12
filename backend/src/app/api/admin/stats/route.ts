import { db } from '@/lib/db';
import { ok, route } from '@/lib/http';
import { requireAdmin } from '@/lib/auth';
import { STORE } from '@/lib/config';

// GET /api/admin/stats?days=30 — sales overview for the dashboard.
export const GET = route(async (req) => {
  await requireAdmin(req);
  const days = Math.min(365, Math.max(1, Number(new URL(req.url).searchParams.get('days') ?? 30)));
  const since = new Date(Date.now() - days * 86_400_000);
  since.setHours(0, 0, 0, 0);

  // Count an order as a sale once it is paid online or placed as COD (and not cancelled).
  const orders = await db.order.findMany({
    where: { createdAt: { gte: since }, status: { not: 'CANCELLED' }, OR: [{ paymentMethod: 'COD' }, { paymentStatus: 'PAID' }] },
    include: { items: true },
  });
  const revenue = orders.reduce((n, o) => n + o.total, 0);

  const byDay = new Map<string, { date: string; revenue: number; orders: number }>();
  for (let i = 0; i < days; i++) {
    const d = new Date(since.getTime() + i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    byDay.set(key, { date: key, revenue: 0, orders: 0 });
  }
  for (const o of orders) {
    const key = o.createdAt.toISOString().slice(0, 10);
    const e = byDay.get(key);
    if (e) {
      e.revenue += o.total;
      e.orders++;
    }
  }

  const productTotals = new Map<string, { title: string; slug: string; qty: number; revenue: number }>();
  for (const o of orders)
    for (const i of o.items) {
      const e = productTotals.get(i.productId) ?? { title: i.title, slug: i.productSlug, qty: 0, revenue: 0 };
      e.qty += i.qty;
      e.revenue += i.price * i.qty;
      productTotals.set(i.productId, e);
    }

  const lowStock = await db.variant.findMany({
    where: { stock: { lte: STORE.lowStockThreshold }, product: { active: true } },
    include: { product: { select: { title: true, id: true } } },
    orderBy: { stock: 'asc' },
    take: 25,
  });

  const [pendingReviews, openReturns, toShip] = await Promise.all([
    db.review.count({ where: { status: 'PENDING' } }),
    db.returnRequest.count({ where: { status: 'REQUESTED' } }),
    db.order.count({ where: { status: { in: ['PLACED', 'PACKED'] }, OR: [{ paymentMethod: 'COD' }, { paymentStatus: 'PAID' }] } }),
  ]);

  return ok({
    days,
    revenue,
    orders: orders.length,
    aov: orders.length ? Math.round(revenue / orders.length) : 0,
    codShare: orders.length ? Math.round((orders.filter((o) => o.paymentMethod === 'COD').length / orders.length) * 100) : 0,
    series: [...byDay.values()],
    topProducts: [...productTotals.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 8),
    lowStock: lowStock.map((v) => ({ productId: v.product.id, title: v.product.title, colour: v.colour, size: v.size, sku: v.sku, stock: v.stock })),
    pendingReviews,
    openReturns,
    toShip,
  });
});
