import { db } from '@/lib/db';
import { verifyWebhookSignature } from '@/lib/razorpay';
import { markFailed, markPaid } from '@/lib/payments';

// POST /api/payments/razorpay/webhook — set this URL in the Razorpay dashboard
// with events payment.captured and payment.failed.
export async function POST(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get('x-razorpay-signature') ?? '';
  if (!verifyWebhookSignature(raw, signature)) return new Response('invalid signature', { status: 400 });

  const event = JSON.parse(raw) as {
    event: string;
    payload?: { payment?: { entity?: { id: string; order_id: string; error_description?: string } } };
  };
  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id) return new Response('ignored', { status: 200 });

  const order = await db.order.findUnique({ where: { razorpayOrderId: payment.order_id } });
  if (!order) return new Response('unknown order', { status: 200 });

  if (event.event === 'payment.captured' || event.event === 'order.paid') await markPaid(order.id, payment.id);
  else if (event.event === 'payment.failed') await markFailed(order.id, payment.error_description ?? 'Payment failed');

  return new Response('ok', { status: 200 });
}
