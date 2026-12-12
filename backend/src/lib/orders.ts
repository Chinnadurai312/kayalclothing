import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { STORE } from './config';
import { db } from './db';
import { HttpError } from './http';
import { priceCart, type CouponRule } from './pricing';
import { deliveryInfo, isValidPincode } from './pincode';

export const cartLineSchema = z.object({
  variantId: z.string().min(1),
  qty: z.number().int().min(1).max(10),
});

export const addressSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
  line1: z.string().trim().min(3).max(160),
  line2: z.string().trim().max(160).optional().nullable(),
  landmark: z.string().trim().max(120).optional().nullable(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().trim().refine(isValidPincode, 'Enter a valid 6-digit pincode'),
});

export type CartLineInput = z.infer<typeof cartLineSchema>;

/** Loads variants for cart lines and returns priced lines with product info. */
export async function resolveCart(lines: CartLineInput[]) {
  const ids = [...new Set(lines.map((l) => l.variantId))];
  const variants = await db.variant.findMany({
    where: { id: { in: ids } },
    include: { product: { include: { images: { orderBy: { position: 'asc' } } } } },
  });
  const byId = new Map(variants.map((v) => [v.id, v]));
  const resolved = [];
  const problems: string[] = [];
  for (const line of lines) {
    const v = byId.get(line.variantId);
    if (!v || !v.product.active) {
      problems.push('An item in your bag is no longer available and was removed.');
      continue;
    }
    const img = v.product.images.find((i) => i.colour === v.colour) ?? v.product.images[0];
    resolved.push({
      variantId: v.id,
      productId: v.productId,
      productSlug: v.product.slug,
      sku: v.sku,
      title: v.product.title,
      colour: v.colour,
      size: v.size,
      price: v.product.price,
      mrp: v.product.mrp,
      qty: line.qty,
      stock: v.stock,
      image: img?.url ?? '',
    });
  }
  return { lines: resolved, problems };
}

export async function findCoupon(code?: string | null): Promise<CouponRule | null> {
  if (!code?.trim()) return null;
  const c = await db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!c) throw new HttpError(404, 'That coupon code was not found.');
  return c;
}

export async function isFirstOrder(email?: string | null, phone?: string | null, userId?: string | null) {
  const or = [
    ...(userId ? [{ userId }] : []),
    ...(email ? [{ email: email.toLowerCase() }] : []),
    ...(phone ? [{ phone }] : []),
  ];
  if (!or.length) return true;
  const count = await db.order.count({ where: { OR: or, status: { not: 'CANCELLED' } } });
  return count === 0;
}

export function orderNumber(): string {
  const d = new Date();
  const ymd = `${d.getFullYear() % 100}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(Math.random() * 1_000_000)
    .toString()
    .padStart(6, '0');
  return `KY${ymd}${rand}`;
}

export const checkoutSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
  address: addressSchema,
  saveAddress: z.boolean().optional(),
  lines: z.array(cartLineSchema).min(1, 'Your bag is empty').max(30),
  couponCode: z.string().trim().max(40).optional().nullable(),
  paymentMethod: z.enum(['COD', 'RAZORPAY']),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

/**
 * Creates an order: re-prices everything on the server, checks stock and
 * coupon rules, reserves stock and records the order in one transaction.
 */
export async function createOrder(input: CheckoutInput, userId: string | null) {
  const { lines, problems } = await resolveCart(input.lines);
  if (problems.length || !lines.length) throw new HttpError(409, problems[0] ?? 'Your bag is empty.');
  for (const l of lines) {
    if (l.stock < l.qty) {
      throw new HttpError(409, l.stock === 0 ? `${l.title} (${l.colour}, ${l.size}) just sold out.` : `Only ${l.stock} left of ${l.title} (${l.colour}, ${l.size}).`);
    }
  }

  const delivery = deliveryInfo(input.address.pincode);
  if (!delivery.serviceable) throw new HttpError(400, 'Sorry, we do not deliver to this pincode yet.');

  const coupon = await findCoupon(input.couponCode);
  const first = await isFirstOrder(input.email, input.phone, userId);
  const price = priceCart({
    lines,
    coupon,
    paymentMethod: input.paymentMethod,
    isFirstOrder: first,
    codAvailableForPincode: delivery.codAvailable,
  });
  if (price.couponError) throw new HttpError(400, price.couponError);
  if (input.paymentMethod === 'COD' && !price.codAllowed) throw new HttpError(400, price.codReason ?? 'COD is not available.');

  const a = input.address;
  const order = await db.$transaction(async (tx) => {
    for (const l of lines) {
      // Conditional decrement prevents overselling when two people buy the last piece at once.
      const updated = await tx.variant.updateMany({ where: { id: l.variantId, stock: { gte: l.qty } }, data: { stock: { decrement: l.qty } } });
      if (updated.count === 0) throw new HttpError(409, `${l.title} (${l.colour}, ${l.size}) just sold out.`);
    }
    if (price.couponApplied) {
      await tx.coupon.update({ where: { code: price.couponApplied }, data: { usedCount: { increment: 1 } } });
    }
    if (userId && input.saveAddress) {
      const existing = await tx.address.count({ where: { userId } });
      await tx.address.create({ data: { ...a, userId, isDefault: existing === 0 } });
    }
    return tx.order.create({
      data: {
        orderNo: orderNumber(),
        accessKey: crypto.randomBytes(18).toString('base64url'),
        userId,
        email: input.email,
        phone: input.phone,
        shipName: a.name,
        line1: a.line1,
        line2: a.line2 ?? null,
        landmark: a.landmark ?? null,
        city: a.city,
        state: a.state,
        pincode: a.pincode,
        subtotal: price.subtotal,
        discount: price.discount,
        shipping: price.shipping,
        codFee: price.codFee,
        gstIncluded: price.gstIncluded,
        total: price.total,
        couponCode: price.couponApplied,
        paymentMethod: input.paymentMethod,
        paymentStatus: 'PENDING',
        status: 'PLACED',
        items: {
          create: lines.map((l) => ({
            productId: l.productId,
            productSlug: l.productSlug,
            variantId: l.variantId,
            sku: l.sku,
            title: l.title,
            colour: l.colour,
            size: l.size,
            price: l.price,
            mrp: l.mrp,
            qty: l.qty,
            image: l.image,
          })),
        },
        events: { create: { status: 'PLACED', note: input.paymentMethod === 'COD' ? 'Order placed (Cash on Delivery)' : 'Awaiting payment' } },
      },
      include: { items: true },
    });
  });

  return order;
}

/** Puts stock back, e.g. when an online payment fails or an order is cancelled. */
export async function releaseStock(orderId: string) {
  const items = await db.orderItem.findMany({ where: { orderId } });
  await db.$transaction(items.map((i) => db.variant.update({ where: { id: i.variantId }, data: { stock: { increment: i.qty } } })));
}

export async function markSold(orderId: string) {
  const items = await db.orderItem.findMany({ where: { orderId } });
  await db.$transaction(items.map((i) => db.product.update({ where: { id: i.productId }, data: { salesCount: { increment: i.qty } } })));
}

export const orderInclude = { items: true, events: { orderBy: { createdAt: 'asc' as const } }, returns: true };

type OrderWithAll = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

/** Full order view for its owner (never includes the access key or payment ids). */
export function toOrderView(o: OrderWithAll) {
  const { accessKey: _k, razorpayOrderId: _r, userId: _u, ...rest } = o;
  return {
    ...rest,
    returns: o.returns.map((r) => ({ ...r, photos: JSON.parse(r.photos) as string[] })),
    canRequestReturn: canRequestReturn(o),
  };
}

export function canRequestReturn(o: { status: string; deliveredAt: Date | null; returns: unknown[] }) {
  if (o.status !== 'DELIVERED' || !o.deliveredAt || o.returns.length) return false;
  return Date.now() - o.deliveredAt.getTime() <= STORE.returnWindowDays * 86_400_000;
}

/** After payment succeeds (or a COD order is placed): mark sold and notify the customer. */
export async function finaliseOrder(orderId: string) {
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
  await markSold(order.id);
  const { sendOrderConfirmation } = await import('./notify');
  await sendOrderConfirmation(order).catch((e) => console.error('[notify] order confirmation failed', e));
}
