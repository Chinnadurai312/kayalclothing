import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { SeoService } from '../core/seo.service';
import { SiteService } from '../core/site.service';
import type { HomeData } from '../core/models';
import { ProductCarouselComponent, SkeletonGridComponent } from '../shared/product-carousel.component';
import { ProductCardComponent } from '../shared/product-card.component';
import { StarRatingComponent } from '../shared/star-rating.component';
import { WaveDividerComponent } from '../shared/wave-divider.component';
import { environment } from '../../environments/environment';

@Component({
  selector: 'k-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ProductCarouselComponent, ProductCardComponent, SkeletonGridComponent, StarRatingComponent, WaveDividerComponent],
  styles: `
    .hero { position: relative; height: clamp(380px, 62vh, 560px); overflow: hidden; background: var(--k-teal); }
    .slide { position: absolute; inset: 0; opacity: 0; transition: opacity .7s ease; display: flex; align-items: center; }
    .slide.on { opacity: 1; z-index: 1; }
    .slide img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .slide .copy { position: relative; color: #fff; max-width: 560px; }
    .slide h1, .slide h2 { color: #fff; font-size: clamp(2rem, 5vw, 3.4rem); line-height: 1.1; }
    .dots { position: absolute; bottom: 18px; left: 50%; transform: translateX(-50%); z-index: 2; display: flex; gap: 8px; }
    .dots button { width: 10px; height: 10px; border-radius: 50%; border: 1px solid #fff; background: transparent; padding: 0; }
    .dots button.on { background: var(--k-gold); border-color: var(--k-gold); }
    .pause { position: absolute; bottom: 10px; right: 14px; z-index: 2; color: #fff; background: rgba(0,0,0,.3); border: 0; border-radius: 4px; font-size: .75rem; padding: .25rem .5rem; }
    .trust { background: #fff; border-bottom: 1px solid var(--k-sand); }
    .trust-item { display: flex; align-items: center; gap: .6rem; justify-content: center; font-weight: 600; font-size: .85rem; padding: .9rem .25rem; }
    .trust-item span:first-child { font-size: 1.3rem; color: var(--k-teal); }
    .cat { display: block; text-align: center; text-decoration: none; color: var(--k-charcoal); }
    .cat img { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 50%; border: 3px solid #fff; box-shadow: var(--k-shadow); transition: transform .3s; }
    .cat:hover img { transform: scale(1.04); }
    .cat span { display: block; margin-top: .6rem; font-weight: 700; }
    .occasion { position: relative; display: block; aspect-ratio: 4/5; border-radius: var(--k-radius); overflow: hidden; text-decoration: none; }
    .occasion .bg { position: absolute; inset: 0; }
    .occasion .label { position: absolute; left: 0; right: 0; bottom: 0; padding: 1rem; color: #fff; background: linear-gradient(transparent, rgba(0,0,0,.55)); font-family: var(--k-font-display); font-size: 1.5rem; font-weight: 700; }
    .testimonial { padding: 1.25rem; height: 100%; }
    .testimonial img { width: 56px; height: 56px; border-radius: 50%; object-fit: cover; }
    .reel { position: relative; display: block; aspect-ratio: 9/16; border-radius: 8px; overflow: hidden; background: #000; }
    .reel img, .reel video { width: 100%; height: 100%; object-fit: cover; }
    .reel .play { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 2.4rem; color: #fff; text-shadow: 0 2px 8px rgba(0,0,0,.5); }
    .reel .shop { position: absolute; left: 8px; right: 8px; bottom: 8px; }
    .story-img { aspect-ratio: 4/5; object-fit: cover; width: 100%; border-radius: var(--k-radius); }
    .pillar { text-align: center; padding: 1.5rem; }
    .pillar .icon { width: 64px; height: 64px; border-radius: 50%; background: var(--k-teal-tint); color: var(--k-teal); display: inline-flex; align-items: center; justify-content: center; font-size: 1.7rem; margin-bottom: .75rem; }
    .insta { display: block; aspect-ratio: 1; overflow: hidden; }
    .insta img { width: 100%; height: 100%; object-fit: cover; transition: transform .3s; }
    .insta:hover img { transform: scale(1.06); }
  `,
  template: `
    @let d = data();
    <!-- 3. Hero banner carousel -->
    <section class="hero" aria-roledescription="carousel" aria-label="Featured collections">
      @if (d) {
        @for (b of d.banners; track b.id; let i = $index) {
          <div class="slide" [class.on]="i === slide()" [attr.aria-hidden]="i !== slide()" role="group" aria-roledescription="slide" [attr.aria-label]="(i + 1) + ' of ' + d.banners.length">
            <img [src]="b.image" alt="" [attr.fetchpriority]="i === 0 ? 'high' : null" />
            <div class="container">
              <div class="copy">
                <div class="k-eyebrow" style="color:#f1dc94">Kayal Clothing</div>
                @if (i === 0) { <h1 class="my-2">{{ b.title }}</h1> } @else { <h2 class="my-2">{{ b.title }}</h2> }
                <p class="fs-5 mb-4" style="opacity:.92">{{ b.subtitle }}</p>
                <a [routerLink]="b.ctaLink" class="btn btn-gold btn-lg" [attr.tabindex]="i === slide() ? null : -1">{{ b.ctaLabel }}</a>
              </div>
            </div>
          </div>
        }
        @if (d.banners.length > 1) {
          <div class="dots">
            @for (b of d.banners; track b.id; let i = $index) {
              <button type="button" [class.on]="i === slide()" (click)="go(i)" [attr.aria-label]="'Show slide ' + (i + 1)" [attr.aria-current]="i === slide()"></button>
            }
          </div>
          <button type="button" class="pause" (click)="paused.set(!paused())">{{ paused() ? 'Play' : 'Pause' }}</button>
        }
      } @else {
        <div class="k-skeleton w-100 h-100" style="border-radius:0"></div>
      }
    </section>

    <!-- 4. Trust strip -->
    <section class="trust" aria-label="Why shop with us">
      <div class="container">
        <div class="row row-cols-2 row-cols-md-4 g-0">
          <div class="trust-item"><span aria-hidden="true">🚚</span><span>Fast Delivery</span></div>
          <div class="trust-item"><span aria-hidden="true">🌿</span><span>Homegrown in Tamil Nadu</span></div>
          <div class="trust-item"><span aria-hidden="true">🔒</span><span>Secure Payments</span></div>
          <div class="trust-item"><span aria-hidden="true">✓</span><span>Quality Checked</span></div>
        </div>
      </div>
    </section>

    <!-- 5. Shop by category -->
    <section class="k-section" aria-labelledby="cat-h">
      <div class="container">
        <div class="k-eyebrow text-center">Vanakkam</div>
        <h2 id="cat-h" class="k-section-title">Shop by Category</h2>
        <p class="k-section-sub">Find your kind of graceful.</p>
        <div class="row row-cols-3 row-cols-md-6 g-3 g-md-4">
          @for (c of d?.categories ?? []; track c.slug) {
            <div><a class="cat" [routerLink]="['/collections', c.slug]"><img [src]="c.image" alt="" loading="lazy" /><span>{{ c.title }}</span></a></div>
          } @empty {
            @for (i of [1, 2, 3, 4, 5, 6]; track i) { <div><div class="k-skeleton" style="aspect-ratio:1;border-radius:50%"></div></div> }
          }
        </div>
      </div>
    </section>
    <k-wave />

    <!-- 6. New arrivals -->
    <div class="container k-section">
      @if (d) {
        <k-product-carousel heading="Just In: New Arrivals" eyebrow="Fresh off the loom" [products]="d.newArrivals" viewAll="/collections/new-arrivals" />
      } @else {
        <k-skeleton-grid [count]="4" />
      }
    </div>

    <!-- 7. Best sellers -->
    <section class="container pb-5" aria-labelledby="best-h">
      <div class="d-flex justify-content-between align-items-end mb-3">
        <div><div class="k-eyebrow">Most loved</div><h2 id="best-h" class="mb-0">Best Sellers</h2></div>
        <a routerLink="/collections/all" [queryParams]="{ sort: 'best-selling' }" class="fw-semibold">View all</a>
      </div>
      @if (d) {
        <div class="k-grid">@for (p of d.bestSellers; track p.id) { <k-product-card [product]="p" /> }</div>
      } @else {
        <k-skeleton-grid [count]="8" />
      }
    </section>

    <!-- 8. Shop by occasion -->
    <section class="k-section" style="background:#fff" aria-labelledby="occ-h">
      <div class="container">
        <h2 id="occ-h" class="k-section-title">Shop by Occasion</h2>
        <p class="k-section-sub">From Monday meetings to Muhurtham mornings.</p>
        <div class="row row-cols-2 row-cols-md-4 g-3">
          @for (o of occasions; track o.label) {
            <div>
              <a class="occasion" [routerLink]="'/collections/all'" [queryParams]="{ occasions: o.value }">
                <img class="bg" [src]="o.image" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover" />
                <span class="label">{{ o.label }}</span>
              </a>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- 9. Customer love -->
    <section class="k-section" aria-labelledby="love-h">
      <div class="container">
        <h2 id="love-h" class="k-section-title">Customer Love</h2>
        @if (d) {
          <p class="k-section-sub"><k-stars [value]="d.rating.ratingAvg" /> <strong>{{ d.rating.ratingAvg }}</strong> from {{ d.rating.ratingCount }} reviews</p>
          <div class="k-carousel">
            @for (t of d.testimonials; track t.id) {
              <figure class="k-card testimonial m-0">
                <div class="d-flex align-items-center gap-3 mb-2">
                  @if (t.photo) { <img [src]="t.photo" alt="" loading="lazy" /> }
                  <div>
                    <strong>{{ t.name }}</strong>
                    <div class="small" style="color:#1e5b2c;font-weight:700">✓ Verified buyer</div>
                    <div class="small k-muted">{{ t.location }} · {{ t.tag }}</div>
                  </div>
                </div>
                <k-stars [value]="t.rating" />
                <blockquote class="mb-0 mt-2">“{{ t.quote }}”</blockquote>
              </figure>
            }
          </div>
        }
      </div>
    </section>

    <!-- 10. Watch & shop -->
    @if (d?.reels?.length) {
      <section class="k-section" style="background:#1d2b2c" aria-labelledby="reel-h">
        <div class="container">
          <h2 id="reel-h" class="k-section-title" style="color:#fff">Watch &amp; Shop</h2>
          <p class="k-section-sub" style="color:#d9d3c7">See how it moves before you buy.</p>
          <div class="k-carousel" style="grid-auto-columns:minmax(180px,22%)">
            @for (r of d!.reels; track r.id) {
              <div class="reel">
                @if (r.videoUrl) {
                  <video [src]="r.videoUrl" [poster]="r.poster" muted loop playsinline preload="none" (mouseenter)="$any($event.target).play()" (mouseleave)="$any($event.target).pause()" [attr.aria-label]="r.title"></video>
                } @else {
                  <img [src]="r.poster" [alt]="r.title" loading="lazy" />
                  <span class="play" aria-hidden="true">▶</span>
                }
                <a class="btn btn-light btn-sm shop" [routerLink]="['/products', r.productSlug]">Shop now</a>
              </div>
            }
          </div>
        </div>
      </section>
    }

    <!-- 11. Our story -->
    <section class="k-section" aria-labelledby="story-h">
      <div class="container">
        <div class="row g-5 align-items-center">
          <div class="col-md-5"><img class="story-img" [src]="storyImage" alt="Fabric swatches and a measuring tape on a tailor's table" loading="lazy" /></div>
          <div class="col-md-7">
            <div class="k-eyebrow">Our story</div>
            <h2 id="story-h">Born by the backwaters, sewn with care</h2>
            <p>Kayal began in 2023 at a dining table in Coimbatore, with two sisters, a borrowed sewing machine and a simple wish: clothes that feel like home. Clothes you can wear to the office, to a cousin's wedding and on a long bus ride home, without giving up comfort or grace.</p>
            <p>Today we work with small weaving clusters and partner tailors across Tamil Nadu. Every piece is checked by hand before it leaves us, because the kayal, the little fish that gives us our name, is a symbol of watchful eyes.</p>
            <a routerLink="/about" class="btn btn-outline-primary">Read more</a>
          </div>
        </div>
      </div>
    </section>

    <!-- 12. Why Kayal -->
    <section class="k-section" style="background:#fff" aria-labelledby="why-h">
      <div class="container">
        <h2 id="why-h" class="k-section-title mb-4">Why Kayal</h2>
        <div class="row g-3">
          <div class="col-md-4 pillar"><span class="icon" aria-hidden="true">❋</span><h3>Rooted in Tradition</h3><p class="k-muted">Handloom weaves and age-old prints from Indian clusters, cut for how you live today.</p></div>
          <div class="col-md-4 pillar"><span class="icon" aria-hidden="true">✓</span><h3>Quality Checked Before Dispatch</h3><p class="k-muted">Every piece is inspected for finish, colour-fastness and fit before it is packed.</p></div>
          <div class="col-md-4 pillar"><span class="icon" aria-hidden="true">🚚</span><h3>Delivered Across India</h3><p class="k-muted">Free shipping above {{ '₹' + freeShip() }} to every serviceable pincode, with COD.</p></div>
        </div>
      </div>
    </section>

    <!-- 13. Instagram -->
    <section class="k-section" aria-labelledby="ig-h">
      <div class="container">
        <h2 id="ig-h" class="k-section-title">Wear it, tag it</h2>
        <p class="k-section-sub"><a [href]="site.data()?.contact?.instagram" target="_blank" rel="noopener">@kayalclothing</a> on Instagram</p>
        <div class="row row-cols-3 row-cols-md-6 g-1">
          @for (img of instagram(); track img; let i = $index) {
            <div><a class="insta" [href]="site.data()?.contact?.instagram" target="_blank" rel="noopener" [attr.aria-label]="'Instagram post ' + (i + 1)"><img [src]="img" alt="" loading="lazy" /></a></div>
          }
        </div>
      </div>
    </section>
  `,
})
export class HomePage {
  private api = inject(ApiService);
  readonly site = inject(SiteService);
  readonly data = signal<HomeData | null>(null);
  readonly slide = signal(0);
  readonly paused = signal(false);
  readonly freeShip = computed(() => this.site.freeShippingThreshold());

  readonly storyImage = '/api/img/tile?c=%230F5257&l=Our%20story';
  readonly occasions = [
    { label: 'Daily', value: 'Daily', image: '/api/img/tile?c=%232E3A87&l=Daily' },
    { label: 'Office', value: 'Office', image: '/api/img/tile?c=%238FB3D9&l=Office' },
    { label: 'Festive', value: 'Festive', image: '/api/img/tile?c=%23C9A227&l=Festive' },
    { label: 'Wedding guest', value: 'Wedding', image: '/api/img/tile?c=%239B111E&l=Wedding' },
  ];
  readonly instagram = computed(() => (this.data()?.newArrivals ?? []).slice(0, 6).map((p) => p.images[0]?.url).filter(Boolean));

  constructor() {
    inject(SeoService).set({
      title: 'Kayal Clothing | Women\'s Ethnic Wear from Tamil Nadu',
      description: 'Shop salwar suits, kurta sets, co-ords, long dresses and festive silks from Kayal Clothing. Homegrown in Tamil Nadu. Free shipping above ₹999, COD available.',
      path: '/',
    });
    inject(SeoService).setJsonLd('org', {
      '@context': 'https://schema.org',
      '@type': 'ClothingStore',
      name: 'Kayal Clothing',
      url: environment.siteUrl,
      logo: `${environment.siteUrl}/favicon.ico`,
      address: { '@type': 'PostalAddress', addressLocality: 'Coimbatore', addressRegion: 'Tamil Nadu', addressCountry: 'IN' },
    });
    void this.load();
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) this.paused.set(true);
    const timer = setInterval(() => {
      const n = this.data()?.banners.length ?? 0;
      if (!this.paused() && n > 1) this.slide.update((s) => (s + 1) % n);
    }, 6000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  async load() {
    try {
      this.data.set(await this.api.get<HomeData>('/home'));
    } catch {
      /* skeletons stay; retry on next visit */
    }
  }

  go(i: number) {
    this.slide.set(i);
    this.paused.set(true);
  }
}
