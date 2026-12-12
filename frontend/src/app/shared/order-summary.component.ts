import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CartService } from '../core/cart.service';
import type { Totals } from '../core/models';
import { InrPipe } from './pipes';

/** Coupon field + price breakdown, shared by the cart and checkout pages. */
@Component({
  selector: 'k-order-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, InrPipe],
  styles: `
    .row-line { display: flex; justify-content: space-between; padding: .25rem 0; }
    .total { border-top: 1px solid var(--k-sand); margin-top: .5rem; padding-top: .6rem; font-size: 1.15rem; font-weight: 700; }
    .applied { background: var(--k-teal-tint); border-radius: 4px; padding: .5rem .75rem; }
  `,
  template: `
    @let t = totals();
    <div class="mb-3">
      @if (cart.couponCode() && t?.couponApplied) {
        <div class="applied d-flex justify-content-between align-items-center">
          <span>🏷️ <strong>{{ t!.couponApplied }}</strong> applied</span>
          <button type="button" class="btn btn-link btn-sm p-0" (click)="cart.removeCoupon()">Remove</button>
        </div>
      } @else {
        <form class="d-flex gap-2" (ngSubmit)="apply()">
          <label for="coupon" class="visually-hidden">Coupon code</label>
          <input id="coupon" class="form-control text-uppercase" placeholder="Coupon code" [(ngModel)]="code" name="code" autocomplete="off" />
          <button type="submit" class="btn btn-outline-primary" [disabled]="!code.trim() || busy()">Apply</button>
        </form>
        @if (couponError()) { <p class="text-danger small mt-1 mb-0" role="alert">{{ couponError() }}</p> }
        <p class="small k-muted mt-1 mb-0">First order? Try <strong>VANAKKAM10</strong>.</p>
      }
    </div>
    @if (t) {
      <div class="row-line"><span>Bag total (MRP)</span><span>{{ t.mrpTotal | inr }}</span></div>
      @if (t.productSavings) { <div class="row-line text-success"><span>Discount on MRP</span><span>−{{ t.productSavings | inr }}</span></div> }
      <div class="row-line"><span>Subtotal</span><span>{{ t.subtotal | inr }}</span></div>
      @if (t.discount) { <div class="row-line text-success"><span>Coupon ({{ t.couponApplied }})</span><span>−{{ t.discount | inr }}</span></div> }
      <div class="row-line"><span>Shipping</span><span>{{ t.shipping ? (t.shipping | inr) : 'FREE' }}</span></div>
      @if (t.codFee) { <div class="row-line"><span>Cash on Delivery fee</span><span>{{ t.codFee | inr }}</span></div> }
      <div class="row-line total"><span>Total</span><span>{{ t.total | inr }}</span></div>
      <div class="row-line small k-muted"><span>Includes GST</span><span>{{ t.gstIncluded | inr }}</span></div>
      @if (t.productSavings + t.discount > 0) {
        <p class="small fw-semibold text-success mb-0 mt-1">You save {{ t.productSavings + t.discount | inr }} on this order</p>
      }
    }
  `,
})
export class OrderSummaryComponent {
  readonly cart = inject(CartService);
  readonly totals = input<Totals | null>(null);
  code = '';
  readonly couponError = signal('');
  readonly busy = signal(false);

  async apply() {
    this.busy.set(true);
    const err = await this.cart.applyCoupon(this.code);
    this.couponError.set(err ?? '');
    if (!err) this.code = '';
    this.busy.set(false);
  }
}
