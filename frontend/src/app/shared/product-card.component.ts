import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import type { ProductCard } from '../core/models';
import { WishlistService } from '../core/wishlist.service';
import { ToastService } from '../core/toast.service';
import { InrPipe } from './pipes';
import { StarRatingComponent } from './star-rating.component';
import { QuickViewDialogComponent } from './quick-view-dialog.component';
import { NotifyMeDialogComponent } from './notify-me-dialog.component';

@Component({
  selector: 'k-product-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, InrPipe, StarRatingComponent],
  styles: `
    :host { display: block; }
    .card-img { position: relative; aspect-ratio: 3 / 4; overflow: hidden; background: #f3ece0; border-radius: var(--k-radius); }
    .card-img img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: opacity .35s ease, transform .6s ease; }
    .card-img img.alt { opacity: 0; }
    .card-img:hover img.alt, .card-img:focus-within img.alt { opacity: 1; }
    .card-img:hover img.main.has-alt { opacity: 0; }
    .badges { position: absolute; top: 8px; left: 8px; display: flex; flex-direction: column; gap: 4px; align-items: flex-start; z-index: 1; }
    .heart { position: absolute; top: 6px; right: 6px; z-index: 1; background: rgba(255,255,255,.9); width: 36px; height: 36px; }
    .heart.on { color: var(--k-red); }
    .actions { position: absolute; left: 8px; right: 8px; bottom: 8px; display: flex; gap: 6px; z-index: 1; opacity: 0; transform: translateY(6px); transition: all .2s ease; }
    .card-img:hover .actions, .card-img:focus-within .actions { opacity: 1; transform: none; }
    @media (hover: none) { .actions { opacity: 1; transform: none; } .actions .qv { display: none; } }
    .actions .btn { flex: 1; padding: .45rem .5rem; font-size: .8rem; }
    .title { font-size: .95rem; font-weight: 600; color: var(--k-charcoal); text-decoration: none; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 2.6em; }
    .title:hover { color: var(--k-teal); }
    .soldout img { filter: grayscale(.35); }
  `,
  template: `
    @let p = product();
    <article [attr.aria-label]="p.title">
      <div class="card-img" [class.soldout]="p.soldOut">
        <a [routerLink]="['/products', p.slug]" tabindex="-1" aria-hidden="true">
          <img class="main" [class.has-alt]="!!altImage()" [src]="p.images[0]?.url" [alt]="p.images[0]?.alt ?? p.title" loading="lazy" decoding="async" width="600" height="800" />
          @if (altImage(); as alt) {
            <img class="alt" [src]="alt.url" alt="" loading="lazy" decoding="async" width="600" height="800" />
          }
        </a>
        <div class="badges">
          @if (p.soldOut) { <span class="k-badge k-badge-out">Sold out</span> }
          @else {
            @for (b of badges(); track b.cls) { <span class="k-badge" [class]="b.cls">{{ b.text }}</span> }
          }
        </div>
        <button type="button" class="btn-icon heart" [class.on]="wished()" (click)="toggleWish()"
          [attr.aria-label]="(wished() ? 'Remove from' : 'Add to') + ' wishlist: ' + p.title" [attr.aria-pressed]="wished()">
          <span aria-hidden="true">{{ wished() ? '♥' : '♡' }}</span>
        </button>
        <div class="actions">
          @if (p.soldOut) {
            <button type="button" class="btn btn-light" (click)="notify()">Notify me</button>
          } @else {
            <button type="button" class="btn btn-primary" (click)="quick('add')" [attr.aria-label]="'Quick add ' + p.title">Quick add</button>
            <button type="button" class="btn btn-light qv" (click)="quick('view')" [attr.aria-label]="'Quick view ' + p.title">Quick view</button>
          }
        </div>
      </div>
      <div class="pt-2">
        <a class="title" [routerLink]="['/products', p.slug]">{{ p.title }}</a>
        <div class="mt-1">
          <span class="k-price">{{ p.price | inr }}</span>
          @if (p.mrp > p.price) {
            <span class="k-mrp"><span class="visually-hidden">MRP </span>{{ p.mrp | inr }}</span>
            <span class="k-off">{{ p.discountPercent }}% off</span>
          }
        </div>
        <div class="d-flex align-items-center justify-content-between mt-1">
          <span class="d-flex gap-1" aria-label="Available colours">
            @for (c of p.colours; track c.name) {
              <span class="k-swatch small" [style.background]="c.hex" [title]="c.name"></span>
            }
          </span>
          @if (p.ratingCount) {
            <k-stars class="small" [value]="p.ratingAvg" [count]="p.ratingCount" />
          }
        </div>
      </div>
    </article>
  `,
})
export class ProductCardComponent {
  private wishlist = inject(WishlistService);
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);

  readonly product = input.required<ProductCard>();
  readonly wished = computed(() => this.wishlist.slugs().includes(this.product().slug));
  readonly altImage = computed(() => this.product().images[1] ?? null);
  /** At most two badges, most useful first; the discount is already shown beside the price. */
  readonly badges = computed(() => {
    const p = this.product();
    const all = [
      p.lowStock ? { cls: 'k-badge-low', text: `Only ${p.lowStock} left` } : null,
      p.isNew ? { cls: 'k-badge-new', text: 'New' } : null,
      p.isBestseller ? { cls: 'k-badge-best', text: 'Bestseller' } : null,
      p.discountPercent > 0 ? { cls: 'k-badge-sale', text: `Sale −${p.discountPercent}%` } : null,
    ];
    return all.filter((b) => b !== null).slice(0, 2);
  });
  readonly busy = signal(false);

  async toggleWish() {
    const added = await this.wishlist.toggle(this.product().slug);
    this.toast.ok(added ? 'Saved to your wishlist' : 'Removed from your wishlist');
  }

  quick(mode: 'add' | 'view') {
    this.dialog.open(QuickViewDialogComponent, {
      data: { slug: this.product().slug, product: this.product(), mode },
      width: mode === 'view' ? '880px' : '440px',
      maxWidth: '95vw',
      autoFocus: 'first-tabbable',
    });
  }

  notify() {
    this.dialog.open(NotifyMeDialogComponent, { data: { product: this.product() }, width: '420px', maxWidth: '95vw' });
  }
}
