import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WishlistService } from '../core/wishlist.service';
import { AuthService } from '../core/auth.service';
import { SeoService } from '../core/seo.service';
import type { ProductCard } from '../core/models';
import { ProductCardComponent } from '../shared/product-card.component';
import { SkeletonGridComponent } from '../shared/product-carousel.component';

@Component({
  selector: 'k-wishlist',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ProductCardComponent, SkeletonGridComponent],
  template: `
    <div class="container py-4">
      <h1>Wishlist</h1>
      @if (!auth.isLoggedIn() && wishlist.count()) {
        <p class="k-muted"><a routerLink="/login" [queryParams]="{ returnUrl: '/wishlist' }">Log in</a> to keep your wishlist across devices.</p>
      }
      @if (loading()) {
        <k-skeleton-grid [count]="4" />
      } @else if (!products().length) {
        <div class="text-center py-5">
          <p class="k-display fs-3">Nothing saved yet</p>
          <p class="k-muted">Tap the ♡ on anything you love to save it here.</p>
          <a routerLink="/collections/all" class="btn btn-primary">Browse the collection</a>
        </div>
      } @else {
        <div class="k-grid">@for (p of products(); track p.id) { <k-product-card [product]="p" /> }</div>
      }
    </div>
  `,
})
export class WishlistPage {
  readonly wishlist = inject(WishlistService);
  readonly auth = inject(AuthService);
  readonly products = signal<ProductCard[]>([]);
  readonly loading = signal(true);

  constructor() {
    inject(SeoService).set({ title: 'Wishlist', noindex: true });
    effect(() => {
      const slugs = this.wishlist.slugs();
      untracked(() => void this.load(slugs));
    });
  }

  private async load(slugs: string[]) {
    // Removing an item only needs a local filter, not a refetch.
    const have = this.products();
    if (have.length && slugs.every((s) => have.some((p) => p.slug === s))) {
      this.products.set(have.filter((p) => slugs.includes(p.slug)));
      return;
    }
    this.loading.set(true);
    try {
      this.products.set(await this.wishlist.products());
    } finally {
      this.loading.set(false);
    }
  }
}
