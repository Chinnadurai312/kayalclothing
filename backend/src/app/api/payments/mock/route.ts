import { z } from 'zod';
import { HttpError, ok, parseBody, route } from '@/lib/http';
import { razorpayEnabled } from '@/lib/razorpay';
import { markFailed, markPaid, orderForBuyer } from '@/lib/payments';

const schema = z.object({ orderNo: z.string(), key: z.string(), outcome: z.enum(['success', 'failure']) });

// POST /api/payments/mock — development only, used when Razorpay keys are not set.
export const POST = route(async (req) => {
  if (razorpayEnabled() || process.env.NODE_ENV === 'production') throw new HttpError(404, 'Not found.');
  const body = await parseBody(req, schema);
  const order = await orderForBuyer(body.orderNo, body.key);
  if (body.outcome === 'success') await markPaid(order.id, `mock_pay_${Date.now()}`);
  else await markFailed(order.id, 'Payment failed (test)');
  return ok({ orderNo: order.orderNo, paymentStatus: body.outcome === 'success' ? 'PAID' : 'FAILED' });
});
