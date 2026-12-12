// Integration tests: call the real route handlers against the seeded test database.
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import { resetRateLimits } from '@/lib/rate-limit';
import { POST as placeOrder } from '@/app/api/orders/route';
import { POST as priceRoute } from '@/app/api/cart/price/route';
import { POST as mockPay } from '@/app/api/payments/mock/route';
import { POST as cancelPay } from '@/app/api/payments/cancel/route';
import { GET as listProductsRoute } from '@/app/api/products/route';

const call = async (handler: (req: Request, ctx: never) => Promise<Response>, body?: unknown, url = 'http://test/api') => {
  const res = await handler(new Request(url, body ? { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : undefined), {} as never);
  return { status: res.status, json: (await res.json()) as any };
};

const address = { name: 'Test Buyer', phone: '9123456780', line1: '1 Test Street', city: 'Coimbatore', state: 'Tamil Nadu', pincode: '641002' };

async function inStockVariant(minStock = 3) {
  return db.variant.findFirstOrThrow({ where: { stock: { gte: minStock }, product: { price: { lte: 2500 } } }, include: { product: true } });
}

beforeEach(() => resetRateLimits());
afterAll(() => db.$disconnect());

describe('catalogue', () => {
  it('filters a collection and keeps sold-out items last', async () => {
    const { json } = await call(listProductsRoute, undefined, 'http://test/api/products?collection=all&pageSize=48&sort=price-asc');
    expect(json.total).toBe(24);
    const soldOut = json.items.map((p: any) => p.soldOut);
    expect(soldOut.indexOf(true)).toBeGreaterThan(soldOut.lastIndexOf(false));
  });

  it('finds Chanderi with a misspelling', async () => {
    const { json } = await call(listProductsRoute, undefined, 'http://test/api/products?q=chandheri');
    expect(json.total).toBeGreaterThan(0);
    expect(json.items.every((p: any) => p.fabric === 'Chanderi' || /chanderi/i.test(p.title))).toBe(true);
  });

  it('filters by size and fabric', async () => {
    const { json } = await call(listProductsRoute, undefined, 'http://test/api/products?sizes=6XL&fabrics=Cotton');
    expect(json.items.length).toBeGreaterThan(0);
    for (const p of json.items) {
      expect(p.fabric).toBe('Cotton');
      expect(p.variants.some((v: any) => v.size === '6XL' && v.stock > 0)).toBe(true);
    }
  });
});

describe('cart pricing', () => {
  it('prices on the server, ignoring any client price', async () => {
    const v = await inStockVariant();
    const { json } = await call(priceRoute, { lines: [{ variantId: v.id, qty: 2, price: 1 }] });
    expect(json.totals.subtotal).toBe(v.product.price * 2);
  });

  it('applies FESTIVE15 only above ₹2,499', async () => {
    const v = await inStockVariant();
    const small = await call(priceRoute, { lines: [{ variantId: v.id, qty: 1 }], couponCode: 'FESTIVE15' });
    if (v.product.price < 2499) expect(small.json.totals.couponError).toBeTruthy();
    const big = await call(priceRoute, { lines: [{ variantId: v.id, qty: 3 }], couponCode: 'festive15' });
    expect(big.json.totals.couponApplied).toBe('FESTIVE15');
    expect(big.json.totals.discount).toBeGreaterThan(0);
  });

  it('reports an unknown coupon', async () => {
    const v = await inStockVariant();
    const { json } = await call(priceRoute, { lines: [{ variantId: v.id, qty: 1 }], couponCode: 'NOPE' });
    expect(json.totals.couponError).toMatch(/not found/);
  });
});

describe('checkout flow', () => {
  it('places a COD order, reserves stock and records sales', async () => {
    const v = await inStockVariant();
    const before = v.stock;
    const { status, json } = await call(placeOrder, { email: 'buyer@example.com', phone: '9123456780', address, lines: [{ variantId: v.id, qty: 2 }], paymentMethod: 'COD' });
    expect(status).toBe(201);
    expect(json.orderNo).toMatch(/^KY\d+/);
    const order = await db.order.findUniqueOrThrow({ where: { orderNo: json.orderNo } });
    expect(order.total).toBe(order.subtotal + order.shipping + order.codFee - order.discount);
    expect(order.codFee).toBe(49);
    expect((await db.variant.findUniqueOrThrow({ where: { id: v.id } })).stock).toBe(before - 2);
  });

  it('refuses to oversell', async () => {
    const v = await inStockVariant(1);
    const { status, json } = await call(placeOrder, { email: 'buyer@example.com', phone: '9123456780', address, lines: [{ variantId: v.id, qty: Math.min(10, v.stock + 1) }], paymentMethod: 'COD' });
    if (v.stock + 1 <= 10) {
      expect(status).toBe(409);
      expect(json.error).toMatch(/left|sold out/);
    }
  });

  it('rejects a first-order coupon for a returning customer', async () => {
    const v = await inStockVariant();
    // customer@kayalclothing.in already has seeded orders
    const { status, json } = await call(placeOrder, { email: 'customer@kayalclothing.in', phone: '9876500001', address, lines: [{ variantId: v.id, qty: 1 }], couponCode: 'VANAKKAM10', paymentMethod: 'COD' });
    expect(status).toBe(400);
    expect(json.error).toMatch(/first order/);
  });

  it('online payment: mock success marks the order paid', async () => {
    const v = await inStockVariant();
    const placed = await call(placeOrder, { email: 'new@example.com', phone: '9123456781', address, lines: [{ variantId: v.id, qty: 1 }], paymentMethod: 'RAZORPAY' });
    expect(placed.json.payment.mock).toBe(true);
    const paid = await call(mockPay, { orderNo: placed.json.orderNo, key: placed.json.accessKey, outcome: 'success' });
    expect(paid.json.paymentStatus).toBe('PAID');
    const order = await db.order.findUniqueOrThrow({ where: { orderNo: placed.json.orderNo } });
    expect(order.paymentStatus).toBe('PAID');
  });

  it('online payment: cancelling releases the stock', async () => {
    const v = await inStockVariant();
    const before = v.stock;
    const placed = await call(placeOrder, { email: 'new2@example.com', phone: '9123456782', address, lines: [{ variantId: v.id, qty: 1 }], paymentMethod: 'RAZORPAY' });
    expect((await db.variant.findUniqueOrThrow({ where: { id: v.id } })).stock).toBe(before - 1);
    await call(cancelPay, { orderNo: placed.json.orderNo, key: placed.json.accessKey });
    expect((await db.variant.findUniqueOrThrow({ where: { id: v.id } })).stock).toBe(before);
    expect((await db.order.findUniqueOrThrow({ where: { orderNo: placed.json.orderNo } })).status).toBe('CANCELLED');
  });

  it('rejects a payment call with the wrong access key', async () => {
    const v = await inStockVariant();
    const placed = await call(placeOrder, { email: 'new3@example.com', phone: '9123456783', address, lines: [{ variantId: v.id, qty: 1 }], paymentMethod: 'RAZORPAY' });
    const res = await call(mockPay, { orderNo: placed.json.orderNo, key: 'wrong', outcome: 'success' });
    expect(res.status).toBe(404);
  });
});
