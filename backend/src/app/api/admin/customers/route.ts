import { db } from '@/lib/db';
import { ok, route } from '@/lib/http';
import { requireAdmin } from '@/lib/auth';

export const GET = route(async (req) => {
  await requireAdmin(req);
  const q = new URL(req.url).searchParams.get('q')?.trim();
  const has = { contains: q, mode: 'insensitive' as const };
  const users = await db.user.findMany({
    where: q ? { OR: [{ name: has }, { email: has }, { phone: has }] } : {},
    include: { orders: { select: { total: true, status: true } } },
    orderBy: { createdAt: 'desc' },
    take: 300,
  });
  return ok({
    items: users.map((u) => {
      const valid = u.orders.filter((o) => o.status !== 'CANCELLED');
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        createdAt: u.createdAt,
        orderCount: valid.length,
        totalSpent: valid.reduce((n, o) => n + o.total, 0),
      };
    }),
  });
});
