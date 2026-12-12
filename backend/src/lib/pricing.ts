// Pure pricing and coupon logic. No database access here, so it is easy to test.
// The server always recomputes totals; prices sent by the browser are never trusted.
import { STORE } from './config';

export interface PricedLine {
  price: number; // unit selling price, rupees
  mrp: number; // unit MRP, rupees
  qty: number;
}

export interface CouponRule {
  code: string;
  type: 'PERCENT' | 'FLAT' | 'FREESHIP' | string;
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  firstOrderOnly: boolean;
  active: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
}

export interface PriceInput {
  lines: PricedLine[];
  coupon?: CouponRule | null;
  paymentMethod?: 'COD' | 'RAZORPAY';
  isFirstOrder?: boolean;
  codAvailableForPincode?: boolean;
  now?: Date;
}

export interface PriceBreakdown {
  itemCount: number;
  mrpTotal: number;
  subtotal: number;
  productSavings: number; // MRP minus selling price
  discount: number; // from coupon
  shipping: number;
  codFee: number;
  total: number;
  gstIncluded: number; // GST component already inside total
  freeShippingRemaining: number; // 0 when free shipping reached
  couponApplied: string | null;
  couponError: string | null;
  codAllowed: boolean;
  codReason: string | null;
}

/** Returns null when the coupon can be used, or a customer-friendly reason when it cannot. */
export function couponProblem(coupon: CouponRule, subtotal: number, isFirstOrder: boolean, now = new Date()): string | null {
  if (!coupon.active) return 'This coupon is no longer active.';
  if (coupon.startsAt && now < coupon.startsAt) return 'This coupon is not active yet.';
  if (coupon.endsAt && now > coupon.endsAt) return 'This coupon has expired.';
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) return 'This coupon has reached its usage limit.';
  if (coupon.firstOrderOnly && !isFirstOrder) return 'This coupon is only for your first order.';
  if (subtotal < coupon.minOrder) return `Add ${formatINR(coupon.minOrder - subtotal)} more to use this coupon.`;
  return null;
}

export function couponDiscount(coupon: CouponRule, subtotal: number): number {
  if (coupon.type === 'PERCENT') {
    const raw = Math.floor((subtotal * coupon.value) / 100);
    return coupon.maxDiscount != null ? Math.min(raw, coupon.maxDiscount) : raw;
  }
  if (coupon.type === 'FLAT') return Math.min(coupon.value, subtotal);
  return 0; // FREESHIP affects shipping, not the subtotal
}

/** GST already included in a GST-inclusive amount at the given rate. */
export function gstPortion(inclusiveAmount: number, ratePercent: number): number {
  return Math.round((inclusiveAmount * ratePercent) / (100 + ratePercent));
}

export function priceCart(input: PriceInput): PriceBreakdown {
  const lines = input.lines.filter((l) => l.qty > 0);
  const itemCount = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const mrpTotal = lines.reduce((n, l) => n + Math.max(l.mrp, l.price) * l.qty, 0);

  let discount = 0;
  let couponApplied: string | null = null;
  let couponError: string | null = null;
  let freeShipCoupon = false;

  if (input.coupon) {
    const problem = couponProblem(input.coupon, subtotal, input.isFirstOrder ?? false, input.now);
    if (problem) {
      couponError = problem;
    } else {
      discount = couponDiscount(input.coupon, subtotal);
      freeShipCoupon = input.coupon.type === 'FREESHIP';
      couponApplied = input.coupon.code;
    }
  }

  const freeShippingRemaining = Math.max(0, STORE.freeShippingThreshold - subtotal);
  const shipping = itemCount === 0 || freeShipCoupon || freeShippingRemaining === 0 ? 0 : STORE.shippingFee;

  const beforeCod = subtotal - discount + shipping;
  let codAllowed = true;
  let codReason: string | null = null;
  if (input.codAvailableForPincode === false) {
    codAllowed = false;
    codReason = 'Cash on Delivery is not available for this pincode.';
  } else if (beforeCod + STORE.codFee > STORE.codMaxOrder) {
    codAllowed = false;
    codReason = `Cash on Delivery is available for orders up to ${formatINR(STORE.codMaxOrder)}.`;
  }
  const codFee = input.paymentMethod === 'COD' && itemCount > 0 ? STORE.codFee : 0;
  const total = beforeCod + codFee;

  // GST: rate decided per item by its unit price; the coupon discount is spread
  // across lines in proportion to their value before working out the GST part.
  let gstIncluded = 0;
  for (const l of lines) {
    const lineValue = l.price * l.qty;
    const share = subtotal > 0 ? lineValue - (discount * lineValue) / subtotal : 0;
    const rate = l.price <= STORE.gst.thresholdPerItem ? STORE.gst.lowRate : STORE.gst.highRate;
    gstIncluded += gstPortion(share, rate);
  }

  return {
    itemCount,
    mrpTotal,
    subtotal,
    productSavings: mrpTotal - subtotal,
    discount,
    shipping,
    codFee,
    total,
    gstIncluded,
    freeShippingRemaining,
    couponApplied,
    couponError,
    codAllowed,
    codReason,
  };
}

export function discountPercent(mrp: number, price: number): number {
  if (mrp <= 0 || price >= mrp) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function formatINR(amount: number): string {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}
