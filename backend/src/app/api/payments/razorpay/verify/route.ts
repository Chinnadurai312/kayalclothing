import { z } from 'zod';
import { HttpError, ok, parseBody, route } from '@/lib/http';
import { verifyPaymentSignature } from '@/lib/razorpay';
import { markPaid, orderForBuyer } from '@/lib/payments';

const schema = z.object({
  orderNo: z.string(),
  key: z.string(),
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string(),
  razorpay_signature: z.string(),
});

// POST /api/payments/razorpay/verify — called by the storefront after Razorpay Checkout succeeds.
export const POST = route(async (req) => {
  const body = await parseBody(req, schema);
  const order = await orderForBuyer(body.orderNo, body.key);
  if (order.razorpayOrderId !== body.razorpay_order_id) throw new HttpError(400, 'Payment does not match this order.');
  if (!verifyPaymentSignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
    throw new HttpError(400, 'We could not verify this payment. If money was deducted, it will be refunded automatically.');
  }
  await markPaid(order.id, body.razorpay_payment_id);
  return ok({ orderNo: order.orderNo, paymentStatus: 'PAID' });
});
