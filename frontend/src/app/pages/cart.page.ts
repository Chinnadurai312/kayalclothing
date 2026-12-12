import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { SiteService } from '../core/site.service';
import { SeoService } from '../core/seo.service';
import { CartLineComponent } from '../shared/cart-drawer.component';
import { OrderSummaryComponent } from '../shared/order-summary.component';
import { InrPipe } from '../shared/pipes';

@Component({
  selector: 'k-cart-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CartLineComponent, OrderSummaryComponent, InrPipe],
  template: `
    <div class="container py-4">
      <h1 class="mb-3">Your bag</h1>
      @if (cart.isEmpty()) {
        <div class="text-center py-5">
          <p class="k-display fs-3">Your bag is empty</p>
          <a routerLink="/collections/all" class="btn btn-primary">Start shopping</a>
        </div>
      } @else {
        <div class="row g-4">
          <div class="col-lg-8">
            @if (cart.totals(); as t) {
              <div class="k-card p-3 mb-3" role="status">
                @if (t.freeShippingRemaining > 0) {
                  <p class="mb-1">Add <strong>{{ t.freeShippingRemaining | inr }}</strong> more for <strong>free shipping</strong></p>
                } @else {
                  <p class="mb-1">🎉 You've unlocked <strong>free shipping</strong></p>
                }
                <div class="k-progress" aria-hidden="true"><span [style.width.%]="progress()"></span></div>
              </div>
            }
            @if (cart.error()) { <p class="text-danger" role="alert">{{ cart.error() }}</p> }
            <div class="k-card px-3">
              @for (l of cart.priced()?.lines ?? []; track l.variantId) { <k-cart-line [line]="l" /> }
            </div>
            <a routerLink="/collections/all" class="btn btn-link px-0 mt-2">← Continue shopping</a>
          </div>
          <div class="col-lg-4">
            <div class="k-card p-3" style="position:sticky;top:calc(var(--k-header-h) + 1rem)">
              <h2 class="h4">Order summary</h2>
              <k-order-summary [totals]="cart.totals()" />
              <a routerLink="/checkout" class="btn btn-primary w-100 mt-3 py-2" [class.disabled]="cart.loading() || hasStockProblem()">Proceed to checkout</a>
              @if (hasStockProblem()) { <p class="small text-danger mt-2 mb-0">Please fix the quantities marked above.</p> }
              <p class="small k-muted text-center mt-2 mb-0">🔒 Secure checkout · UPI, cards, net banking or COD</p>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class CartPage {
  readonly cart = inject(CartService);
  private site = inject(SiteService);
  readonly progress = computed(() => Math.min(100, ((this.cart.totals()?.subtotal ?? 0) / this.site.freeShippingThreshold()) * 100));
  readonly hasStockProblem = computed(() => (this.cart.priced()?.lines ?? []).some((l) => !l.available));

  constructor() {
    inject(SeoService).set({ title: 'Your bag', noindex: true });
    void this.cart.refresh();
  }
}
