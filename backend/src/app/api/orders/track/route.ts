import { z } from 'zod';
import { db } from '@/lib/db';
import { HttpError, ok, parseBody, route, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';

const schema = z.object({
  orderNo: z.string().trim().toUpperCase().min(4).max(30),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter the 10-digit mobile number used for the order'),
});

// POST /api/orders/track — public tracking by order number + phone.
// Returns status only: no address or contact details.
export const POST = route(async (req) => {
  rateLimit(`track:${clientIp(req)}`, 15, 10 * 60_000);
  const { orderNo, phone } = await parseBody(req, schema);
  const order = await db.order.findUnique({
    where: { orderNo },
    include: { items: { select: { title: true, colour: true, size: true, qty: true, image: true } }, events: { orderBy: { createdAt: 'asc' } } },
  });
  if (!order || order.phone !== phone) throw new HttpError(404, 'We could not find an order with that number and phone.');
  return ok({
    orderNo: order.orderNo,
    status: order.status,
    paymentMethod: order.paymentMethod,
    courier: order.courier,
    awb: order.awb,
    createdAt: order.createdAt,
    items: order.items,
    events: order.events.map((e) => ({ status: e.status, note: e.note, createdAt: e.createdAt })),
  });
});
