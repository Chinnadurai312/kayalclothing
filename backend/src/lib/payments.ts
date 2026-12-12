import { db } from './db';
import { HttpError } from './http';
import { finaliseOrder, releaseStock } from './orders';

/** Finds an order by number and checks the buyer's access key. */
export async function orderForBuyer(orderNo: string, key: string) {
  const order = await db.order.findUnique({ where: { orderNo } });
  if (!order || order.accessKey !== key) throw new HttpError(404, 'Order not found.');
  return order;
}

/** Marks an order paid exactly once (safe to call from both the browser callback and the webhook). */
export async function markPaid(orderId: string, paymentId: string) {
  const updated = await db.order.updateMany({
    where: { id: orderId, paymentStatus: { not: 'PAID' } },
    data: { paymentStatus: 'PAID', razorpayPaymentId: paymentId },
  });
  if (updated.count === 0) return; // already handled
  await db.orderEvent.create({ data: { orderId, status: 'PLACED', note: 'Payment received' } });
  await finaliseOrder(orderId);
}

/** Payment failed or was abandoned: cancel the order and put the stock back. */
export async function markFailed(orderId: string, note: string) {
  const updated = await db.order.updateMany({
    where: { id: orderId, paymentStatus: 'PENDING', paymentMethod: 'RAZORPAY' },
    data: { paymentStatus: 'FAILED', status: 'CANCELLED' },
  });
  if (updated.count === 0) return;
  await releaseStock(orderId);
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId } });
  if (order.couponCode) await db.coupon.update({ where: { code: order.couponCode }, data: { usedCount: { decrement: 1 } } });
  await db.orderEvent.create({ data: { orderId, status: 'CANCELLED', note } });
}
