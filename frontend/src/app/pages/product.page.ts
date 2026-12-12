import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatDialog } from '@angular/material/dialog';
import { A11yModule } from '@angular/cdk/a11y';
import { ApiService, errorMessage } from '../core/api.service';
import { CartService } from '../core/cart.service';
import { WishlistService } from '../core/wishlist.service';
import { RecentlyViewedService, SiteService } from '../core/site.service';
import { SeoService } from '../core/seo.service';
import { AnalyticsService } from '../core/analytics.service';
import { ToastService } from '../core/toast.service';
import type { PincodeInfo, ProductCard, ProductDetail } from '../core/models';
import { InrPipe } from '../shared/pipes';
import { StarRatingComponent } from '../shared/star-rating.component';
import { VariantPickerComponent } from '../shared/variant-picker.component';
import { ReviewListComponent } from '../shared/review-list.component';
import { ProductCarouselComponent } from '../shared/product-carousel.component';
import { NotifyMeDialogComponent } from '../shared/notify-me-dialog.component';
import { environment } from '../../environments/environment';

interface ProductResponse {
  product: ProductDetail;
  youMayAlsoLike: ProductCard[];
  completeTheLook: ProductCard[];
  whatsappNumber: string;
}

@Component({
  selector: 'k-product',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormsModule, DatePipe, MatExpansionModule, A11yModule, InrPipe, StarRatingComponent, VariantPickerComponent, ReviewListComponent, ProductCarouselComponent],
  styles: `
    .main { position: relative; aspect-ratio: 3/4; overflow: hidden; background: #f3ece0; border-radius: var(--k-radius); cursor: zoom-in; }
    .main img, .main video { width: 100%; height: 100%; object-fit: cover; transition: transform .15s ease-out; }
    .main.zoom img { transform: scale(2); }
    .thumbs { display: flex; gap: .5rem; overflow-x: auto; }
    @media (min-width: 768px) { .thumbs { flex-direction: column; overflow: visible; } }
    .thumb { width: 72px; flex: 0 0 72px; aspect-ratio: 3/4; border: 2px solid transparent; border-radius: 4px; padding: 0; overflow: hidden; background: #f3ece0; }
    .thumb.on { border-color: var(--k-teal); }
    .thumb img { width: 100%; height: 100%; object-fit: cover; }
    .qty { display: inline-flex; align-items: center; border: 1px solid #c9bfae; border-radius: 4px; background: #fff; }
    .qty button { width: 40px; height: 44px; border: 0; background: none; font-size: 1.2rem; }
    .qty span { min-width: 32px; text-align: center; font-weight: 700; }
    .wish { width: 48px; height: 48px; border: 1px solid #c9bfae; border-radius: 4px; background: #fff; font-size: 1.3rem; }
    .wish.on { color: var(--k-red); border-color: var(--k-red); }
    .info-box { background: #fff; border: 1px solid var(--k-sand); border-radius: var(--k-radius); padding: 1rem; }
    .fullscreen { position: fixed; inset: 0; z-index: 1080; background: #111; display: flex; align-items: center; justify-content: center; }
    .fullscreen img { max-width: 100%; max-height: 100%; object-fit: contain; touch-action: pinch-zoom; }
    .fullscreen .close { position: absolute; top: 12px; right: 12px; color: #fff; background: rgba(255,255,255,.15); }
    .fullscreen .nav { position: absolute; top: 50%; color: #fff; background: rgba(255,255,255,.15); font-size: 1.6rem; }
    .sticky-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 1025; background: #fff; border-top: 1px solid var(--k-sand); padding: .6rem .9rem; box-shadow: 0 -4px 16px rgba(0,0,0,.06); }
    .wa { color: #1f8f4e; font-weight: 700; text-decoration: none; }
  `,
  template: `
    @if (error()) {
      <div class="container py-5 text-center">
        <h1>Product not found</h1>
        <p class="k-muted">{{ error() }}</p>
        <a routerLink="/collections/all" class="btn btn-primary">Continue shopping</a>
      </div>
    } @else if (data(); as d) {
      @let p = d.product;
      <div class="container py-3">
        <nav aria-label="Breadcrumb" class="small mb-3">
          <a routerLink="/">Home</a> / <a [routerLink]="['/collections', p.category]">{{ categoryName() }}</a> / <span aria-current="page">{{ p.title }}</span>
        </nav>
        <div class="row g-4 g-lg-5">
          <!-- Gallery -->
          <div class="col-md-7">
            <div class="row g-2 flex-md-row-reverse">
              <div class="col-md-10">
                <div class="main" [class.zoom]="zoom()" (mousemove)="moveZoom($event)" (mouseenter)="zoom.set(true)" (mouseleave)="zoom.set(false)"
                  (click)="fullscreen.set(true)" role="button" tabindex="0" (keydown.enter)="fullscreen.set(true)" aria-label="Open full-screen image">
                  @if (showVideo() && p.videoUrl) {
                    <video [src]="p.videoUrl" controls autoplay muted playsinline [attr.aria-label]="p.title + ' video'"></video>
                  } @else {
                    <img [src]="currentImage()?.url" [alt]="currentImage()?.alt ?? p.title" [style.transform-origin]="origin()" fetchpriority="high" />
                  }
                </div>
              </div>
              <div class="col-md-2">
                <div class="thumbs" role="list" aria-label="Product images">
                  @for (img of images(); track img.url; let i = $index) {
                    <button type="button" role="listitem" class="thumb" [class.on]="i === imageIndex() && !showVideo()" (click)="imageIndex.set(i); showVideo.set(false)" [attr.aria-label]="'Show image ' + (i + 1)">
                      <img [src]="img.url" [alt]="''" loading="lazy" />
                    </button>
                  }
                  @if (p.videoUrl) {
                    <button type="button" class="thumb d-flex align-items-center justify-content-center fs-4" (click)="showVideo.set(true)" aria-label="Play product video">▶</button>
                  }
                </div>
              </div>
            </div>
          </div>

          <!-- Details -->
          <div class="col-md-5">
            @if (p.isBestseller) { <span class="k-badge k-badge-best mb-2">Bestseller</span> }
            <h1 class="h2 mb-1">{{ p.title }}</h1>
            @if (p.ratingCount) {
              <a href="#reviews" class="text-decoration-none text-reset d-inline-block mb-2"><k-stars [value]="p.ratingAvg" [count]="p.ratingCount" /></a>
            }
            <div class="mb-1">
              <span class="k-price fs-3">{{ p.price | inr }}</span>
              @if (p.mrp > p.price) { <span class="k-mrp fs-6">MRP {{ p.mrp | inr }}</span> }
            </div>
            @if (p.mrp > p.price) { <p class="mb-0 fw-semibold" style="color:var(--k-red)">You save {{ p.mrp - p.price | inr }} ({{ p.discountPercent }}%)</p> }
            <p class="small k-muted">Inclusive of all taxes</p>

            <div class="my-3">
              <k-variant-picker [product]="p" [(colour)]="colour" [(size)]="size" />
            </div>

            @if (selected()?.stock === 0) {
              <button type="button" class="btn btn-outline-primary w-100 mb-3" (click)="notify()">Notify me when {{ size() }} is back</button>
            } @else {
              <div class="d-flex gap-2 align-items-center mb-2">
                <div class="qty" role="group" aria-label="Quantity">
                  <button type="button" (click)="qty.set(Math.max(1, qty() - 1))" aria-label="Decrease quantity">−</button>
                  <span aria-live="polite">{{ qty() }}</span>
                  <button type="button" (click)="qty.set(Math.min(maxQty(), qty() + 1))" [disabled]="qty() >= maxQty()" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="btn btn-primary flex-fill py-2" (click)="addToCart()" [disabled]="p.soldOut || adding()">{{ p.soldOut ? 'Sold out' : 'Add to bag' }}</button>
                <button type="button" class="wish" [class.on]="wished()" (click)="toggleWish()" [attr.aria-label]="wished() ? 'Remove from wishlist' : 'Add to wishlist'" [attr.aria-pressed]="wished()">{{ wished() ? '♥' : '♡' }}</button>
              </div>
              <button type="button" class="btn btn-gold w-100 py-2 mb-2" (click)="buyNow()" [disabled]="p.soldOut || adding()">Buy it now</button>
            }
            @if (pickError()) { <p class="text-danger small" role="alert">{{ pickError() }}</p> }

            <!-- Pincode checker -->
            <div class="info-box my-3">
              <form class="d-flex gap-2" (ngSubmit)="checkPincode()">
                <label for="pin" class="visually-hidden">Delivery pincode</label>
                <input id="pin" class="form-control" inputmode="numeric" maxlength="6" placeholder="Enter pincode for delivery date" [(ngModel)]="pincode" name="pincode" autocomplete="postal-code" />
                <button type="submit" class="btn btn-outline-primary" [disabled]="pinBusy()">Check</button>
              </form>
              <div aria-live="polite">
                @if (pinInfo(); as info) {
                  @if (info.serviceable) {
                    <p class="small mb-0 mt-2">🚚 Delivery to <strong>{{ info.city ?? info.state }}</strong> by <strong>{{ info.estimatedTo | date: 'EEE, d MMM' }}</strong>
                      <br />{{ info.codAvailable ? '✓ Cash on Delivery available' : '✕ Cash on Delivery not available here' }}</p>
                  } @else {
                    <p class="small mb-0 mt-2 text-danger">Sorry, we don't deliver to {{ info.pincode }} yet.</p>
                  }
                }
                @if (pinError()) { <p class="small mb-0 mt-2 text-danger">{{ pinError() }}</p> }
              </div>
              <p class="small k-muted mb-0 mt-2">Free shipping above {{ site.freeShippingThreshold() | inr }} · Easy 7-day exchange</p>
            </div>

            <a class="wa d-inline-block mb-3" [href]="whatsappLink()" target="_blank" rel="noopener">💬 Ask about this product on WhatsApp</a>

            <mat-accordion multi>
              <mat-expansion-panel expanded>
                <mat-expansion-panel-header><mat-panel-title>Description</mat-panel-title></mat-expansion-panel-header>
                @for (para of paragraphs(); track $index) { <p>{{ para }}</p> }
                <ul class="small mb-0">
                  <li>Fabric: {{ p.fabric }}</li>
                  <li>Occasion: {{ p.occasion }}</li>
                  @if (p.sleeve) { <li>Sleeve: {{ p.sleeve }}</li> }
                  @if (p.neck) { <li>Neck: {{ p.neck }}</li> }
                </ul>
              </mat-expansion-panel>
              <mat-expansion-panel>
                <mat-expansion-panel-header><mat-panel-title>Fabric &amp; care</mat-panel-title></mat-expansion-panel-header>
                <p class="mb-0">{{ p.careInfo }}</p>
              </mat-expansion-panel>
              <mat-expansion-panel>
                <mat-expansion-panel-header><mat-panel-title>What's in the set</mat-panel-title></mat-expansion-panel-header>
                <p class="mb-0">{{ p.setContents }} ({{ p.setType }})</p>
              </mat-expansion-panel>
              <mat-expansion-panel>
                <mat-expansion-panel-header><mat-panel-title>Fit notes</mat-panel-title></mat-expansion-panel-header>
                <p class="mb-0">{{ p.fitNotes }}</p>
              </mat-expansion-panel>
              <mat-expansion-panel>
                <mat-expansion-panel-header><mat-panel-title>Shipping &amp; returns</mat-panel-title></mat-expansion-panel-header>
                <p>Ships in 1–2 working days. Free shipping above {{ site.freeShippingThreshold() | inr }}; otherwise {{ (site.data()?.rules?.shippingFee ?? 79) | inr }}.</p>
                <p class="mb-0">Exchange or return within 7 days of delivery if unused with tags. <a routerLink="/returns">Read the full policy</a>.</p>
              </mat-expansion-panel>
            </mat-accordion>
          </div>
        </div>

        <div id="reviews" class="k-section">
          <k-review-list [slug]="p.slug" />
        </div>

        @if (d.completeTheLook.length) {
          <div class="pb-5"><k-product-carousel heading="Complete the look" [products]="d.completeTheLook" /></div>
        }
        @if (d.youMayAlsoLike.length) {
          <div class="pb-5"><k-product-carousel heading="You may also like" [products]="d.youMayAlsoLike" /></div>
        }
        @if (recent().length) {
          <div class="pb-5"><k-product-carousel heading="Recently viewed" [products]="recent()" /></div>
        }
      </div>

      @if (fullscreen()) {
        <div class="fullscreen" role="dialog" aria-modal="true" aria-label="Product images" cdkTrapFocus [cdkTrapFocusAutoCapture]="true" (keydown.escape)="fullscreen.set(false)" (keydown.arrowRight)="stepImage(1)" (keydown.arrowLeft)="stepImage(-1)">
          <img [src]="currentImage()?.url" [alt]="currentImage()?.alt ?? ''" />
          <button type="button" class="btn-icon close" (click)="fullscreen.set(false)" aria-label="Close">✕</button>
          <button type="button" class="btn-icon nav" style="left:12px" (click)="stepImage(-1)" aria-label="Previous image">‹</button>
          <button type="button" class="btn-icon nav" style="right:12px" (click)="stepImage(1)" aria-label="Next image">›</button>
        </div>
      }

      <!-- Sticky add-to-bag on mobile -->
      @if (!p.soldOut) {
        <div class="sticky-bar d-md-none d-flex align-items-center gap-2">
          <div class="flex-fill"><div class="k-price">{{ p.price | inr }}</div><div class="small k-muted">{{ size() ? colour() + ' / ' + size() : 'Choose a size' }}</div></div>
          <button type="button" class="btn btn-primary px-4" (click)="addToCart()" [disabled]="adding()">Add to bag</button>
        </div>
      }
    } @else {
      <div class="container py-4">
        <div class="row g-4"><div class="col-md-7"><div class="k-skeleton" style="aspect-ratio:3/4"></div></div>
        <div class="col-md-5"><div class="k-skeleton mb-3" style="height:40px"></div><div class="k-skeleton mb-3" style="height:24px;width:40%"></div><div class="k-skeleton" style="height:200px"></div></div></div>
      </div>
    }
  `,
})
export class ProductPage {
  private api = inject(ApiService);
  private cart = inject(CartService);
  private wishlist = inject(WishlistService);
  private recentSvc = inject(RecentlyViewedService);
  private seo = inject(SeoService);
  private analytics = inject(AnalyticsService);
  private toast = inject(ToastService);
  private dialog = inject(MatDialog);
  private router = inject(Router);
  readonly site = inject(SiteService);
  readonly Math = Math;

  readonly slug = input.required<string>();
  readonly data = signal<ProductResponse | null>(null);
  readonly error = signal('');
  readonly colour = signal('');
  readonly size = signal('');
  readonly qty = signal(1);
  readonly imageIndex = signal(0);
  readonly showVideo = signal(false);
  readonly zoom = signal(false);
  readonly origin = signal('50% 50%');
  readonly fullscreen = signal(false);
  readonly adding = signal(false);
  readonly pickError = signal('');
  readonly recent = signal<ProductCard[]>([]);

  pincode = localStorage.getItem('kayal.pincode') ?? '';
  readonly pinInfo = signal<PincodeInfo | null>(null);
  readonly pinError = signal('');
  readonly pinBusy = signal(false);

  readonly images = computed(() => {
    const p = this.data()?.product;
    if (!p) return [];
    const forColour = p.images.filter((i) => i.colour === this.colour());
    return forColour.length ? forColour : p.images;
  });
  readonly currentImage = computed(() => this.images()[this.imageIndex()] ?? this.images()[0]);
  readonly selected = computed(() => this.data()?.product.variants.find((v) => v.colour === this.colour() && v.size === this.size()));
  readonly maxQty = computed(() => Math.min(10, this.selected()?.stock ?? 10));
  readonly wished = computed(() => this.wishlist.slugs().includes(this.slug()));
  readonly paragraphs = computed(() => (this.data()?.product.description ?? '').split(/\n+/).filter(Boolean));
  readonly categoryName = computed(() => {
    const cat = this.data()?.product.category;
    return this.site.data()?.collections.find((c) => c.slug === cat)?.title ?? 'Shop';
  });
  readonly whatsappLink = computed(() => {
    const p = this.data()?.product;
    if (!p) return '#';
    const url = `${environment.siteUrl}/products/${p.slug}`;
    const sel = this.size() ? ` (${this.colour()}, size ${this.size()})` : '';
    return `https://wa.me/${this.data()!.whatsappNumber}?text=${encodeURIComponent(`Vanakkam! I have a question about ${p.title}${sel}: ${url}`)}`;
  });

  constructor() {
    effect(() => {
      const slug = this.slug();
      untracked(() => void this.load(slug));
    });
    // Reset the gallery when the colour changes.
    effect(() => {
      this.colour();
      untracked(() => this.imageIndex.set(0));
    });
    // Leave space for the sticky bar so the WhatsApp button does not cover it.
    document.body.classList.add('has-sticky-bar');
    inject(DestroyRef).onDestroy(() => {
      document.body.classList.remove('has-sticky-bar');
    });
    if (/^[1-9]\d{5}$/.test(this.pincode)) void this.checkPincode();
  }

  private async load(slug: string) {
    this.data.set(null);
    this.error.set('');
    this.size.set('');
    this.colour.set('');
    this.qty.set(1);
    try {
      const d = await this.api.get<ProductResponse>(`/products/${slug}`);
      this.data.set(d);
      this.afterLoad(d.product);
    } catch (e) {
      this.error.set(errorMessage(e));
      this.seo.set({ title: 'Product not found', noindex: true });
    }
  }

  private afterLoad(p: ProductDetail) {
    this.seo.set({
      title: p.seoTitle ?? p.title,
      description: p.seoDescription ?? p.description.slice(0, 160),
      image: p.images[0]?.url,
      path: `/products/${p.slug}`,
      type: 'product',
    });
    this.seo.setJsonLd('product', {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.title,
      description: p.description,
      image: p.images.map((i) => environment.siteUrl + i.url),
      sku: p.variants[0]?.sku,
      brand: { '@type': 'Brand', name: 'Kayal Clothing' },
      material: p.fabric,
      color: p.colours.map((c) => c.name).join(', '),
      offers: {
        '@type': 'Offer',
        url: `${environment.siteUrl}/products/${p.slug}`,
        priceCurrency: 'INR',
        price: p.price,
        availability: p.soldOut ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition',
      },
      ...(p.ratingCount ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.ratingAvg, reviewCount: p.ratingCount } } : {}),
    });
    this.seo.breadcrumb([
      { name: 'Home', path: '/' },
      { name: this.categoryName(), path: `/collections/${p.category}` },
      { name: p.title, path: `/products/${p.slug}` },
    ]);
    this.analytics.viewItem({ slug: p.slug, title: p.title, price: p.price });

    // Recently viewed (excluding this product).
    const others = this.recentSvc.slugs().filter((s) => s !== p.slug).slice(0, 8);
    this.recentSvc.add(p.slug);
    if (others.length) {
      void this.api.get<{ items: ProductCard[] }>('/products', { slugs: others.join(',') }).then((r) => this.recent.set(r.items));
    } else {
      this.recent.set([]);
    }
  }

  moveZoom(ev: MouseEvent) {
    const el = ev.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    this.origin.set(`${((ev.clientX - r.left) / r.width) * 100}% ${((ev.clientY - r.top) / r.height) * 100}%`);
  }

  stepImage(d: number) {
    const n = this.images().length;
    this.imageIndex.update((i) => (i + d + n) % n);
  }

  private pickedVariant() {
    const v = this.selected();
    if (!v) {
      this.pickError.set('Please choose a size.');
      document.querySelector('k-variant-picker')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return null;
    }
    this.pickError.set('');
    return v;
  }

  async addToCart() {
    const v = this.pickedVariant();
    const p = this.data()?.product;
    if (!v || !p) return;
    this.adding.set(true);
    await this.cart.add(v.id, this.qty(), v.stock, { slug: p.slug, title: p.title, price: p.price });
    this.adding.set(false);
  }

  async buyNow() {
    const v = this.pickedVariant();
    const p = this.data()?.product;
    if (!v || !p) return;
    this.adding.set(true);
    await this.cart.add(v.id, this.qty(), v.stock, { slug: p.slug, title: p.title, price: p.price });
    this.cart.drawerOpen.set(false);
    this.adding.set(false);
    void this.router.navigateByUrl('/checkout');
  }

  async toggleWish() {
    const added = await this.wishlist.toggle(this.slug());
    this.toast.ok(added ? 'Saved to your wishlist' : 'Removed from your wishlist');
  }

  notify() {
    const p = this.data()?.product;
    if (p) this.dialog.open(NotifyMeDialogComponent, { data: { product: p, variantId: this.selected()?.id }, width: '420px', maxWidth: '95vw' });
  }

  async checkPincode() {
    this.pinError.set('');
    this.pinInfo.set(null);
    if (!/^[1-9]\d{5}$/.test(this.pincode)) {
      this.pinError.set('Enter a valid 6-digit pincode.');
      return;
    }
    this.pinBusy.set(true);
    try {
      this.pinInfo.set(await this.api.get<PincodeInfo>(`/pincode/${this.pincode}`));
      localStorage.setItem('kayal.pincode', this.pincode);
    } catch (e) {
      this.pinError.set(errorMessage(e));
    } finally {
      this.pinBusy.set(false);
    }
  }
}
