import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { A11yModule } from '@angular/cdk/a11y';
import { CartService } from '../core/cart.service';
import { SiteService } from '../core/site.service';
import { WishlistService } from '../core/wishlist.service';
import { ToastService } from '../core/toast.service';
import { ApiService } from '../core/api.service';
import type { PricedLine, ProductDetail } from '../core/models';
import { InrPipe } from './pipes';

/** Bag line with quantity and size editing. Shared by the drawer and the cart page. */
@Component({
  selector: 'k-cart-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, InrPipe],
  styles: `
    .line { display: grid; grid-template-columns: 84px 1fr; gap: .9rem; padding: .9rem 0; border-bottom: 1px solid var(--k-sand); }
    .line img { width: 84px; aspect-ratio: 3/4; object-fit: cover; border-radius: 4px; background: #f3ece0; }
    .qty { display: inline-flex; align-items: center; border: 1px solid #c9bfae; border-radius: 4px; }
    .qty button { width: 32px; height: 32px; border: 0; background: none; font-size: 1.1rem; }
    .qty span { min-width: 28px; text-align: center; font-weight: 600; }
    .title { font-weight: 600; color: var(--k-charcoal); text-decoration: none; }
    select { width: auto; padding: .2rem 1.8rem .2rem .5rem; font-size: .85rem; }
  `,
  template: `
    @let l = line();
    <div class="line">
      <img [src]="l.image" [alt]="l.title + ' in ' + l.colour" loading="lazy" />
      <div>
        <a class="title" [routerLink]="['/products', l.productSlug]" (click)="navigate()">{{ l.title }}</a>
        <div class="small k-muted mt-1 d-flex align-items-center gap-2 flex-wrap">
          <span>{{ l.colour }}</span>
          <label class="visually-hidden" [for]="'size-' + l.variantId">Size</label>
          <select class="form-select form-select-sm" [id]="'size-' + l.variantId" [value]="l.variantId" (focus)="loadSizes()" (change)="changeSize($event)">
            @for (s of sizeOptions(); track s.id) {
              <option [value]="s.id" [disabled]="s.stock === 0">{{ s.size }}{{ s.stock === 0 ? ' (sold out)' : '' }}</option>
            }
          </select>
        </div>
        <div class="d-flex align-items-center justify-content-between mt-2">
          <div class="qty" role="group" [attr.aria-label]="'Quantity of ' + l.title">
            <button type="button" (click)="cart.setQty(l.variantId, l.qty - 1)" aria-label="Decrease quantity">−</button>
            <span aria-live="polite">{{ l.qty }}</span>
            <button type="button" (click)="cart.setQty(l.variantId, l.qty + 1)" [disabled]="l.qty >= l.stock || l.qty >= 10" aria-label="Increase quantity">+</button>
          </div>
          <div class="text-end">
            <div class="k-price">{{ l.lineTotal | inr }}</div>
            @if (l.mrp > l.price) { <div class="k-mrp small">{{ l.mrp * l.qty | inr }}</div> }
          </div>
        </div>
        @if (!l.available) { <p class="text-danger small mb-0 mt-1" role="alert">Only {{ l.stock }} left. Please reduce the quantity.</p> }
        <div class="mt-1 d-flex gap-3">
          <button type="button" class="btn btn-link btn-sm p-0" (click)="cart.remove(l.variantId)">Remove</button>
          <button type="button" class="btn btn-link btn-sm p-0" (click)="moveToWishlist()">Move to wishlist</button>
        </div>
      </div>
    </div>
  `,
})
export class CartLineComponent {
  readonly cart = inject(CartService);
  private wishlist = inject(WishlistService);
  private toast = inject(ToastService);
  private api = inject(ApiService);

  readonly line = input.required<PricedLine>();
  private siblings = signal<{ id: string; size: string; stock: number }[] | null>(null);
  readonly sizeOptions = computed(() => this.siblings() ?? [{ id: this.line().variantId, size: this.line().size, stock: this.line().stock }]);

  async loadSizes() {
    if (this.siblings()) return;
    const { product } = await this.api.get<{ product: ProductDetail }>(`/products/${this.line().productSlug}`);
    this.siblings.set(product.variants.filter((v) => v.colour === this.line().colour).map((v) => ({ id: v.id, size: v.size, stock: v.stock })));
  }

  async changeSize(ev: Event) {
    const to = (ev.target as HTMLSelectElement).value;
    await this.cart.changeVariant(this.line().variantId, to);
    this.siblings.set(null);
  }

  async moveToWishlist() {
    const l = this.line();
    if (!this.wishlist.has(l.productSlug)) await this.wishlist.toggle(l.productSlug);
    await this.cart.remove(l.variantId);
    this.toast.ok('Moved to your wishlist');
  }

  navigate() {
    this.cart.drawerOpen.set(false);
  }
}

/** Slide-out bag. */
@Component({
  selector: 'k-cart-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, InrPipe, CartLineComponent, A11yModule],
  styles: `
    .backdrop { position: fixed; inset: 0; background: rgba(20, 20, 20, .45); z-index: 1050; }
    .k-drawer { position: fixed; top: 0; right: 0; z-index: 1060; }
  `,
  template: `
    @if (cart.drawerOpen()) {
      <div class="backdrop" (click)="close()" aria-hidden="true"></div>
      <aside class="k-drawer" role="dialog" aria-modal="true" aria-labelledby="bag-title" cdkTrapFocus [cdkTrapFocusAutoCapture]="true" (keydown.escape)="close()">
        <div class="k-drawer-head">
          <h2 id="bag-title">Your bag ({{ cart.count() }})</h2>
          <button type="button" class="btn-icon" (click)="close()" aria-label="Close bag">✕</button>
        </div>
        @if (cart.isEmpty()) {
          <div class="k-drawer-body text-center pt-5">
            <p class="k-display fs-3">Your bag is empty</p>
            <p class="k-muted">Vanakkam! Let's find something lovely.</p>
            <a routerLink="/collections/new-arrivals" class="btn btn-primary" (click)="close()">Shop new arrivals</a>
          </div>
        } @else {
          <div class="k-drawer-body">
            @if (cart.totals(); as t) {
              <div class="mb-2" role="status">
                @if (t.freeShippingRemaining > 0) {
                  <p class="small mb-1">Add <strong>{{ t.freeShippingRemaining | inr }}</strong> more for <strong>free shipping</strong></p>
                } @else {
                  <p class="small mb-1">🎉 You've unlocked <strong>free shipping</strong></p>
                }
                <div class="k-progress" aria-hidden="true"><span [style.width.%]="progress()"></span></div>
              </div>
            }
            @if (cart.error()) { <p class="text-danger small" role="alert">{{ cart.error() }}</p> }
            @for (l of cart.priced()?.lines ?? []; track l.variantId) {
              <k-cart-line [line]="l" />
            }
          </div>
          <div class="k-drawer-foot">
            @if (cart.totals(); as t) {
              <div class="d-flex justify-content-between"><span>Subtotal</span><strong>{{ t.subtotal | inr }}</strong></div>
              @if (t.productSavings > 0) { <div class="d-flex justify-content-between small text-success"><span>You save</span><span>{{ t.productSavings | inr }}</span></div> }
              <p class="small k-muted mb-2">Shipping and coupons are applied at checkout.</p>
            }
            <div class="d-grid gap-2">
              <button type="button" class="btn btn-primary" (click)="go('/checkout')" [disabled]="cart.loading()">Checkout</button>
              <button type="button" class="btn btn-outline-primary" (click)="go('/cart')">View bag</button>
            </div>
          </div>
        }
      </aside>
    }
  `,
})
export class CartDrawerComponent {
  readonly cart = inject(CartService);
  private site = inject(SiteService);
  private router = inject(Router);

  readonly progress = computed(() => {
    const t = this.cart.totals();
    if (!t) return 0;
    const threshold = this.site.freeShippingThreshold();
    return Math.min(100, (t.subtotal / threshold) * 100);
  });

  constructor() {
    // Lock page scroll while the drawer is open.
    effect(() => {
      document.body.style.overflow = this.cart.drawerOpen() ? 'hidden' : '';
    });
  }

  close() {
    this.cart.drawerOpen.set(false);
  }

  go(url: string) {
    this.close();
    void this.router.navigateByUrl(url);
  }
}
