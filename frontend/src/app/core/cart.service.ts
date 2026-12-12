import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { ApiService, errorMessage } from './api.service';
import { AnalyticsService } from './analytics.service';
import { addLine, countItems, parseStoredLines, removeLine, setLineQty, swapVariant } from './cart-lines';
import type { CartLine, PricedCart } from './models';

const LINES_KEY = 'kayal.cart';
const COUPON_KEY = 'kayal.coupon';

/**
 * The shopping bag. Lines live in localStorage; prices, stock and totals always
 * come from the server (POST /api/cart/price) so the browser is never trusted.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private api = inject(ApiService);
  private analytics = inject(AnalyticsService);

  readonly lines = signal<CartLine[]>(parseStoredLines(localStorage.getItem(LINES_KEY)));
  readonly couponCode = signal<string | null>(localStorage.getItem(COUPON_KEY));
  readonly priced = signal<PricedCart | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly drawerOpen = signal(false);

  readonly count = computed(() => countItems(this.lines()));
  readonly totals = computed(() => this.priced()?.totals ?? null);
  readonly isEmpty = computed(() => this.lines().length === 0);

  private requestId = 0;

  constructor() {
    effect(() => {
      localStorage.setItem(LINES_KEY, JSON.stringify(this.lines()));
      const c = this.couponCode();
      if (c) localStorage.setItem(COUPON_KEY, c);
      else localStorage.removeItem(COUPON_KEY);
    });
    // Keep bags in sync across browser tabs.
    window.addEventListener('storage', (e) => {
      if (e.key === LINES_KEY) {
        this.lines.set(parseStoredLines(e.newValue));
        void this.refresh();
      }
    });
    void this.refresh();
  }

  async add(variantId: string, qty = 1, maxStock?: number, analyticsItem?: { slug: string; title: string; price: number }) {
    this.lines.update((l) => addLine(l, variantId, qty, maxStock));
    if (analyticsItem) this.analytics.addToCart(analyticsItem, qty);
    await this.refresh();
    this.drawerOpen.set(true);
  }

  async setQty(variantId: string, qty: number) {
    this.lines.update((l) => setLineQty(l, variantId, qty));
    await this.refresh();
  }

  async remove(variantId: string) {
    this.lines.update((l) => removeLine(l, variantId));
    await this.refresh();
  }

  async changeVariant(fromId: string, toId: string) {
    this.lines.update((l) => swapVariant(l, fromId, toId));
    await this.refresh();
  }

  async applyCoupon(code: string): Promise<string | null> {
    this.couponCode.set(code.trim().toUpperCase() || null);
    await this.refresh();
    const err = this.totals()?.couponError ?? null;
    if (err) this.couponCode.set(null);
    return err;
  }

  async removeCoupon() {
    this.couponCode.set(null);
    await this.refresh();
  }

  clear() {
    this.lines.set([]);
    this.couponCode.set(null);
    this.priced.set(null);
  }

  /** Re-prices the bag. Extra context (pincode, payment method) is used by checkout. */
  async refresh(extra: { pincode?: string; paymentMethod?: 'COD' | 'RAZORPAY'; email?: string; phone?: string } = {}) {
    const id = ++this.requestId;
    if (!this.lines().length) {
      this.priced.set(null);
      return null;
    }
    this.loading.set(true);
    try {
      const res = await this.api.post<PricedCart>('/cart/price', { lines: this.lines(), couponCode: this.couponCode(), ...extra });
      if (id !== this.requestId) return res; // a newer request is in flight
      // Drop lines the server no longer recognises (deleted products).
      const known = new Set(res.lines.map((l) => l.variantId));
      if (res.problems.length) this.lines.update((l) => l.filter((x) => known.has(x.variantId)));
      this.priced.set(res);
      this.error.set(res.problems[0] ?? null);
      return res;
    } catch (e) {
      if (id === this.requestId) this.error.set(errorMessage(e));
      return null;
    } finally {
      if (id === this.requestId) this.loading.set(false);
    }
  }
}
