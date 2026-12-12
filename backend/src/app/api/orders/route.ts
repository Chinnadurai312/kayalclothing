import { db } from '@/lib/db';
import { ok, parseBody, route, clientIp } from '@/lib/http';
import { getUser, requireUser } from '@/lib/auth';
import { checkoutSchema, createOrder, finaliseOrder, orderInclude, toOrderView } from '@/lib/orders';
import { razorpay, razorpayEnabled } from '@/lib/razorpay';
import { rateLimit } from '@/lib/rate-limit';

// POST /api/orders — place an order (guest or signed in).
export const POST = route(async (req) => {
  rateLimit(`order:${clientIp(req)}`, 10, 10 * 60_000);
  const user = await getUser(req);
  const input = await parseBody(req, checkoutSchema);
  const order = await createOrder(input, user?.id ?? null);

  if (input.paymentMethod === 'COD') {
    await finaliseOrder(order.id);
    return ok({ orderNo: order.orderNo, accessKey: order.accessKey, payment: { method: 'COD' } }, { status: 201 });
  }

  if (!razorpayEnabled()) {
    // Development: no Razorpay keys, so the storefront shows a simulated payment step.
    return ok({ orderNo: order.orderNo, accessKey: order.accessKey, payment: { method: 'RAZORPAY', mock: true, amount: order.total } }, { status: 201 });
  }

  const rzOrder = await razorpay().orders.create({
    amount: order.total * 100, // paise
    currency: 'INR',
    receipt: order.orderNo,
    notes: { orderNo: order.orderNo },
  });
  await db.order.update({ where: { id: order.id }, data: { razorpayOrderId: rzOrder.id } });
  return ok(
    {
      orderNo: order.orderNo,
      accessKey: order.accessKey,
      payment: {
        method: 'RAZORPAY',
        mock: false,
        keyId: process.env.RAZORPAY_KEY_ID,
        razorpayOrderId: rzOrder.id,
        amount: order.total * 100,
        currency: 'INR',
        prefill: { name: order.shipName, email: order.email, contact: order.phone },
      },
    },
    { status: 201 },
  );
});

// GET /api/orders — the signed-in customer's orders.
export const GET = route(async (req) => {
  const user = await requireUser(req);
  const orders = await db.order.findMany({ where: { userId: user.id }, include: orderInclude, orderBy: { createdAt: 'desc' } });
  return ok({ orders: orders.map(toOrderView) });
});
