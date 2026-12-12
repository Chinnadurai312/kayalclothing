import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { ok, route } from '@/lib/http';
import { requireAdmin } from '@/lib/auth';

// GET /api/admin/orders?status=PLACED&payment=COD&q=KY25&from=2026-01-01&to=2026-12-31
export const GET = route(async (req) => {
  await requireAdmin(req);
  const p = new URL(req.url).searchParams;
  const where: Prisma.OrderWhereInput = {};
  if (p.get('status')) where.status = p.get('status')!;
  if (p.get('payment')) where.paymentMethod = p.get('payment')!;
  if (p.get('paymentStatus')) where.paymentStatus = p.get('paymentStatus')!;
  const from = p.get('from');
  const to = p.get('to');
  if (from || to) where.createdAt = { ...(from ? { gte: new Date(from) } : {}), ...(to ? { lte: new Date(`${to}T23:59:59`) } : {}) };
  const q = p.get('q')?.trim();
  if (q) {
    const has = { contains: q, mode: 'insensitive' as const };
    where.OR = [{ orderNo: has }, { phone: has }, { email: has }, { shipName: has }];
  }
  const orders = await db.order.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { items: { select: { qty: true } }, returns: { select: { status: true } } },
  });
  return ok({
    items: orders.map((o) => ({
      id: o.id,
      orderNo: o.orderNo,
      createdAt: o.createdAt,
      shipName: o.shipName,
      phone: o.phone,
      city: o.city,
      total: o.total,
      itemCount: o.items.reduce((n, i) => n + i.qty, 0),
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      status: o.status,
      awb: o.awb,
      hasReturn: o.returns.length > 0,
    })),
  });
});
