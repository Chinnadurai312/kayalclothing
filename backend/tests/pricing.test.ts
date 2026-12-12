import { describe, expect, it } from 'vitest';
import { couponProblem, discountPercent, formatINR, gstPortion, priceCart, type CouponRule } from '@/lib/pricing';

const coupon = (over: Partial<CouponRule> = {}): CouponRule => ({
  code: 'TEST',
  type: 'PERCENT',
  value: 10,
  minOrder: 0,
  maxDiscount: null,
  firstOrderOnly: false,
  active: true,
  startsAt: null,
  endsAt: null,
  usageLimit: null,
  usedCount: 0,
  ...over,
});

describe('priceCart', () => {
  it('adds shipping below the free-shipping threshold and shows how much is left', () => {
    const r = priceCart({ lines: [{ price: 799, mrp: 999, qty: 1 }] });
    expect(r.subtotal).toBe(799);
    expect(r.shipping).toBe(79);
    expect(r.total).toBe(878);
    expect(r.freeShippingRemaining).toBe(200);
    expect(r.productSavings).toBe(200);
  });

  it('ships free at exactly ₹999', () => {
    const r = priceCart({ lines: [{ price: 999, mrp: 999, qty: 1 }] });
    expect(r.shipping).toBe(0);
    expect(r.freeShippingRemaining).toBe(0);
  });

  it('returns zeros for an empty bag', () => {
    const r = priceCart({ lines: [] });
    expect(r.total).toBe(0);
    expect(r.shipping).toBe(0);
    expect(r.itemCount).toBe(0);
  });

  it('applies a percent coupon with a cap', () => {
    const r = priceCart({ lines: [{ price: 4000, mrp: 5000, qty: 2 }], coupon: coupon({ value: 15, maxDiscount: 1000 }) });
    expect(r.discount).toBe(1000); // 15% of 8000 = 1200, capped
    expect(r.total).toBe(7000);
    expect(r.couponApplied).toBe('TEST');
  });

  it('applies a flat coupon but never below zero', () => {
    const r = priceCart({ lines: [{ price: 300, mrp: 300, qty: 1 }], coupon: coupon({ type: 'FLAT', value: 500 }) });
    expect(r.discount).toBe(300);
  });

  it('free-shipping coupon removes the shipping fee', () => {
    const r = priceCart({ lines: [{ price: 500, mrp: 500, qty: 1 }], coupon: coupon({ type: 'FREESHIP', value: 0 }) });
    expect(r.shipping).toBe(0);
    expect(r.discount).toBe(0);
    expect(r.total).toBe(500);
  });

  it('reports a coupon error and charges full price when the minimum is not met', () => {
    const r = priceCart({ lines: [{ price: 1000, mrp: 1000, qty: 1 }], coupon: coupon({ minOrder: 2499 }) });
    expect(r.discount).toBe(0);
    expect(r.couponApplied).toBeNull();
    expect(r.couponError).toContain('₹1,499');
  });

  it('adds the COD fee only for COD', () => {
    const lines = [{ price: 1500, mrp: 1500, qty: 1 }];
    expect(priceCart({ lines, paymentMethod: 'COD' }).codFee).toBe(49);
    expect(priceCart({ lines, paymentMethod: 'COD' }).total).toBe(1549);
    expect(priceCart({ lines, paymentMethod: 'RAZORPAY' }).codFee).toBe(0);
  });

  it('blocks COD above the limit and for unserviceable pincodes', () => {
    expect(priceCart({ lines: [{ price: 4499, mrp: 4499, qty: 3 }] }).codAllowed).toBe(false);
    const r = priceCart({ lines: [{ price: 1000, mrp: 1000, qty: 1 }], codAvailableForPincode: false });
    expect(r.codAllowed).toBe(false);
    expect(r.codReason).toContain('pincode');
  });

  it('works out GST included in the price at 5% up to ₹2,500 and 18% above', () => {
    expect(priceCart({ lines: [{ price: 1050, mrp: 1050, qty: 1 }] }).gstIncluded).toBe(50);
    expect(priceCart({ lines: [{ price: 3540, mrp: 3540, qty: 1 }] }).gstIncluded).toBe(540);
  });
});

describe('couponProblem', () => {
  const now = new Date('2026-06-15');
  it('rejects inactive, expired, not-yet-started and used-up coupons', () => {
    expect(couponProblem(coupon({ active: false }), 1000, true, now)).toMatch(/no longer active/);
    expect(couponProblem(coupon({ endsAt: new Date('2026-06-01') }), 1000, true, now)).toMatch(/expired/);
    expect(couponProblem(coupon({ startsAt: new Date('2026-07-01') }), 1000, true, now)).toMatch(/not active yet/);
    expect(couponProblem(coupon({ usageLimit: 5, usedCount: 5 }), 1000, true, now)).toMatch(/usage limit/);
  });
  it('enforces first-order-only', () => {
    expect(couponProblem(coupon({ firstOrderOnly: true }), 1000, false, now)).toMatch(/first order/);
    expect(couponProblem(coupon({ firstOrderOnly: true }), 1000, true, now)).toBeNull();
  });
});

describe('helpers', () => {
  it('formats rupees the Indian way', () => {
    expect(formatINR(1399)).toBe('₹1,399');
    expect(formatINR(125000)).toBe('₹1,25,000');
  });
  it('rounds discount percent', () => {
    expect(discountPercent(4500, 3199)).toBe(29);
    expect(discountPercent(1000, 1000)).toBe(0);
  });
  it('gstPortion', () => {
    expect(gstPortion(105, 5)).toBe(5);
  });
});
