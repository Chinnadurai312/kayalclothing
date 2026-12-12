import { z } from 'zod';
import { db } from '@/lib/db';
import { HttpError, ok, parseBody, route } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { canRequestReturn } from '@/lib/orders';

const schema = z.object({
  type: z.enum(['RETURN', 'EXCHANGE']),
  reason: z.string().trim().min(3).max(120),
  details: z.string().trim().max(1000).default(''),
  photos: z.array(z.string().max(500)).max(4).default([]),
});

// POST /api/orders/:orderNo/return — within the return window after delivery.
export const POST = route<{ params: Promise<{ orderNo: string }> }>(async (req, { params }) => {
  const user = await requireUser(req);
  const { orderNo } = await params;
  const order = await db.order.findUnique({ where: { orderNo }, include: { returns: true } });
  if (!order || order.userId !== user.id) throw new HttpError(404, 'Order not found.');
  if (!canRequestReturn(order)) throw new HttpError(400, 'Returns and exchanges are available for 7 days after delivery.');
  const body = await parseBody(req, schema);
  const request = await db.returnRequest.create({
    data: { orderId: order.id, type: body.type, reason: body.reason, details: body.details, photos: JSON.stringify(body.photos) },
  });
  return ok({ request }, { status: 201 });
});
