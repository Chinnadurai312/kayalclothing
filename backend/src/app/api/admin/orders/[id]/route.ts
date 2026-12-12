import { z } from 'zod';
import { db } from '@/lib/db';
import { HttpError, ok, parseBody, route } from '@/lib/http';
import { requireAdmin } from '@/lib/auth';
import { ORDER_STATUSES } from '@/lib/config';
import { releaseStock } from '@/lib/orders';
import { sendStatusUpdate } from '@/lib/notify';

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (req, { params }) => {
  await requireAdmin(req);
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: { items: true, events: { orderBy: { createdAt: 'asc' } }, returns: true, user: { select: { id: true, name: true, email: true, phone: true } } },
  });
  if (!order) throw new HttpError(404, 'Order not found.');
  return ok({ order: { ...order, returns: order.returns.map((r) => ({ ...r, photos: JSON.parse(r.photos) })) } });
});

const schema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  courier: z.string().trim().max(60).nullable().optional(),
  awb: z.string().trim().max(60).nullable().optional(),
  note: z.string().trim().max(300).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
  returnId: z.string().optional(),
  returnStatus: z.enum(['REQUESTED', 'APPROVED', 'REJECTED', 'COMPLETED']).optional(),
});

// The order a shipment normally moves through. Admins may only move forward (or cancel).
const FLOW = ['PLACED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export const PATCH = route<Ctx>(async (req, { params }) => {
  await requireAdmin(req);
  const { id } = await params;
  const body = await parseBody(req, schema);
  const order = await db.order.findUnique({ where: { id } });
  if (!order) throw new HttpError(404, 'Order not found.');

  const data: Record<string, unknown> = {};
  if (body.courier !== undefined) data.courier = body.courier;
  if (body.awb !== undefined) data.awb = body.awb;
  if (body.paymentStatus) data.paymentStatus = body.paymentStatus;

  const statusChanged = body.status && body.status !== order.status;
  if (statusChanged) {
    if (order.status === 'CANCELLED' || order.status === 'DELIVERED') throw new HttpError(400, `This order is already ${order.status.toLowerCase()}.`);
    if (body.status !== 'CANCELLED' && FLOW.indexOf(body.status!) < FLOW.indexOf(order.status)) throw new HttpError(400, 'Orders can only move forward.');
    if (body.status === 'SHIPPED' && !(body.awb ?? order.awb)) throw new HttpError(400, 'Add the AWB (tracking) number before marking as shipped.');
    data.status = body.status;
    if (body.status === 'DELIVERED') {
      data.deliveredAt = new Date();
      if (order.paymentMethod === 'COD') data.paymentStatus = 'PAID';
    }
  }

  await db.order.update({ where: { id }, data });
  if (statusChanged) {
    await db.orderEvent.create({ data: { orderId: id, status: body.status!, note: body.note ?? '' } });
    if (body.status === 'CANCELLED') await releaseStock(id);
    const fresh = await db.order.findUniqueOrThrow({ where: { id } });
    void sendStatusUpdate(fresh).catch((e) => console.error('[notify]', e));
  }
  if (body.returnId && body.returnStatus) {
    await db.returnRequest.updateMany({ where: { id: body.returnId, orderId: id }, data: { status: body.returnStatus } });
  }
  return ok({ updated: true });
});
