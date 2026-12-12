import { z } from 'zod';
import { ok, parseBody, route } from '@/lib/http';
import { markFailed, orderForBuyer } from '@/lib/payments';

const schema = z.object({ orderNo: z.string(), key: z.string() });

// POST /api/payments/cancel — the customer closed the payment window. Frees the reserved stock.
export const POST = route(async (req) => {
  const body = await parseBody(req, schema);
  const order = await orderForBuyer(body.orderNo, body.key);
  await markFailed(order.id, 'Payment cancelled by customer');
  return ok({ orderNo: order.orderNo });
});
