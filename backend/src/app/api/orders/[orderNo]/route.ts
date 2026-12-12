import { db } from '@/lib/db';
import { HttpError, ok, route } from '@/lib/http';
import { getUser } from '@/lib/auth';
import { orderInclude, toOrderView } from '@/lib/orders';

// GET /api/orders/:orderNo — for the owner (signed in) or a guest holding the order's access key.
export const GET = route<{ params: Promise<{ orderNo: string }> }>(async (req, { params }) => {
  const { orderNo } = await params;
  const key = new URL(req.url).searchParams.get('key');
  const order = await db.order.findUnique({ where: { orderNo }, include: orderInclude });
  const user = await getUser(req);
  const allowed = order && ((user && (order.userId === user.id || user.role === 'ADMIN')) || (key && key === order.accessKey));
  if (!order || !allowed) throw new HttpError(404, 'Order not found.');
  return ok({ order: toOrderView(order) });
});
