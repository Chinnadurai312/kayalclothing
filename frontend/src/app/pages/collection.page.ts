import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { ApiService } from '../core/api.service';
import { SeoService } from '../core/seo.service';
import type { CollectionInfo, ProductCard, ProductList } from '../core/models';
import { ProductCardComponent } from '../shared/product-card.component';
import { SkeletonGridComponent } from '../shared/product-carousel.component';
import { EMPTY_FILTERS, FilterDrawerComponent, FilterPanelComponent, activeChips, removeChip, type Filters } from '../shared/filter-drawer.component';

const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'best-selling', label: 'Best selling' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'discount', label: 'Biggest discount' },
  { value: 'title-asc', label: 'Name: A–Z' },
  { value: 'title-desc', label: 'Name: Z–A' },
];

const LIST_KEYS = ['sizes', 'colours', 'fabrics', 'occasions', 'setTypes'] as const;

@Component({
  selector: 'k-collection',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ProductCardComponent, SkeletonGridComponent, FilterPanelComponent],
  styles: `
    .chip { display: inline-flex; align-items: center; gap: .35rem; background: #fff; border: 1px solid var(--k-sand); border-radius: 16px; padding: .2rem .4rem .2rem .75rem; font-size: .85rem; }
    .chip button { border: 0; background: none; width: 22px; height: 22px; border-radius: 50%; line-height: 1; }
    .chip button:hover { background: var(--k-sand); }
    .toolbar { position: sticky; top: var(--k-header-h); z-index: 5; background: var(--k-ivory); padding: .6rem 0; }
    aside { position: sticky; top: calc(var(--k-header-h) + 1rem); max-height: calc(100vh - var(--k-header-h) - 2rem); overflow-y: auto; padding-right: .5rem; }
  `,
  template: `
    <header class="k-page-head">
      <div class="container">
        <nav aria-label="Breadcrumb" class="small mb-2"><a routerLink="/">Home</a> / <span aria-current="page">{{ heading() }}</span></nav>
        <h1 class="mb-1">{{ heading() }}</h1>
        @if (info()?.description && !isSearch()) { <p class="k-muted mb-1">{{ info()!.description }}</p> }
        <p class="small k-muted mb-0" aria-live="polite">{{ result() ? result()!.total + ' product' + (result()!.total === 1 ? '' : 's') : 'Loading…' }}</p>
      </div>
    </header>

    <div class="container pb-5">
      <div class="row g-4">
        @if (result(); as r) {
          <aside class="col-lg-3 d-none d-lg-block pt-3" aria-label="Filters">
            <div class="d-flex justify-content-between align-items-center">
              <h2 class="h5 mb-0">Filters</h2>
              @if (chips().length) { <button type="button" class="btn btn-link btn-sm" (click)="setFilters(empty)">Clear all</button> }
            </div>
            <k-filter-panel [facets]="r.facets" [value]="filters()" (changed)="setFilters($event)" />
          </aside>
        }
        <div class="col-lg-9" [class.col-lg-12]="!result()">
          <div class="toolbar d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <button type="button" class="btn btn-outline-primary btn-sm d-lg-none" (click)="openFilters()" [disabled]="!result()">
              Filters @if (chips().length) { ({{ chips().length }}) }
            </button>
            <div class="d-flex align-items-center gap-2 ms-auto">
              <label for="sort" class="small fw-semibold text-nowrap">Sort by</label>
              <select id="sort" class="form-select form-select-sm" [value]="sort()" (change)="setSort($any($event.target).value)">
                @for (s of sorts; track s.value) { <option [value]="s.value">{{ s.label }}</option> }
              </select>
            </div>
          </div>

          @if (chips().length) {
            <div class="d-flex flex-wrap gap-2 mb-3" aria-label="Active filters">
              @for (c of chips(); track c.key + c.value) {
                <span class="chip">{{ c.label }} <button type="button" (click)="setFilters(remove(c.key, c.value))" [attr.aria-label]="'Remove filter ' + c.label">✕</button></span>
              }
              <button type="button" class="btn btn-link btn-sm" (click)="setFilters(empty)">Clear all</button>
            </div>
          }

          @if (loading() && !items().length) {
            <k-skeleton-grid [count]="8" />
          } @else if (!items().length) {
            <div class="text-center py-5">
              <p class="k-display fs-3">No products match</p>
              <p class="k-muted">Try removing a filter{{ isSearch() ? ' or searching for a fabric like “cotton”' : '' }}.</p>
              <button type="button" class="btn btn-primary" (click)="setFilters(empty)">Clear filters</button>
            </div>
          } @else {
            <div class="k-grid" aria-live="polite">
              @for (p of items(); track p.id) { <k-product-card [product]="p" /> }
            </div>
            @if (result()?.hasMore) {
              <div class="text-center mt-4">
                <p class="small k-muted">Showing {{ items().length }} of {{ result()!.total }}</p>
                <button type="button" class="btn btn-outline-primary px-5" (click)="loadMore()" [disabled]="loading()">{{ loading() ? 'Loading…' : 'Load more' }}</button>
              </div>
            }
          }
        </div>
      </div>
    </div>
  `,
})
export class CollectionPage {
  private api = inject(ApiService);
  private seo = inject(SeoService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private sheet = inject(MatBottomSheet);

  readonly slug = input<string>('all');
  private query = toSignal(this.route.queryParamMap, { requireSync: true });
  readonly isSearch = computed(() => this.route.snapshot.data['search'] === true);

  readonly info = signal<CollectionInfo | null>(null);
  readonly result = signal<ProductList | null>(null);
  readonly items = signal<ProductCard[]>([]);
  readonly loading = signal(false);
  readonly page = signal(1);
  readonly sorts = SORTS;
  readonly empty = EMPTY_FILTERS;

  readonly q = computed(() => this.query().get('q') ?? '');
  readonly sort = computed(() => this.query().get('sort') ?? 'featured');
  readonly filters = computed<Filters>(() => {
    const p = this.query();
    const list = (k: string) => (p.get(k) ? p.get(k)!.split(',').filter(Boolean) : []);
    const num = (k: string) => (p.get(k) ? Number(p.get(k)) : undefined);
    const availability = p.get('availability');
    return {
      availability: availability === 'in' || availability === 'out' ? availability : undefined,
      minPrice: num('minPrice'),
      maxPrice: num('maxPrice'),
      minDiscount: num('minDiscount'),
      sizes: list('sizes'),
      colours: list('colours'),
      fabrics: list('fabrics'),
      occasions: list('occasions'),
      setTypes: list('setTypes'),
    };
  });
  readonly chips = computed(() => activeChips(this.filters()));
  readonly heading = computed(() => (this.isSearch() ? `Results for “${this.q()}”` : (this.info()?.title ?? '')));

  constructor() {
    // Collection details (title, description) when the slug changes.
    effect(() => {
      const slug = this.slug();
      if (this.isSearch()) return;
      untracked(() => void this.loadInfo(slug));
    });
    // Products whenever slug, search term, filters or sort change.
    effect(() => {
      const slug = this.isSearch() ? undefined : this.slug();
      const key = { slug, q: this.q(), sort: this.sort(), filters: this.filters() };
      untracked(() => void this.loadProducts(key, 1));
    });
    effect(() => {
      if (this.isSearch()) this.seo.set({ title: `Search: ${this.q()}`, noindex: true });
    });
  }

  private async loadInfo(slug: string) {
    try {
      const info = await this.api.get<CollectionInfo>(`/collections/${slug}`);
      this.info.set(info);
      this.seo.set({ title: info.title, description: `${info.description} Shop ${info.title.toLowerCase()} at Kayal Clothing. Free shipping above ₹999.`, path: `/collections/${slug}` });
      this.seo.breadcrumb([{ name: 'Home', path: '/' }, { name: info.title, path: `/collections/${slug}` }]);
    } catch {
      this.info.set({ slug, title: 'Collection not found', description: '', image: '' });
    }
  }

  private async loadProducts(key: { slug?: string; q: string; sort: string; filters: Filters }, page: number) {
    this.loading.set(true);
    const f = key.filters;
    try {
      const res = await this.api.get<ProductList>('/products', {
        collection: key.slug,
        q: key.q,
        sort: key.sort,
        page,
        pageSize: 12,
        availability: f.availability,
        minPrice: f.minPrice,
        maxPrice: f.maxPrice,
        minDiscount: f.minDiscount,
        sizes: f.sizes.join(','),
        colours: f.colours.join(','),
        fabrics: f.fabrics.join(','),
        occasions: f.occasions.join(','),
        setTypes: f.setTypes.join(','),
      });
      this.result.set(res);
      this.items.set(page === 1 ? res.items : [...this.items(), ...res.items]);
      this.page.set(page);
    } finally {
      this.loading.set(false);
    }
  }

  loadMore() {
    const slug = this.isSearch() ? undefined : this.slug();
    void this.loadProducts({ slug, q: this.q(), sort: this.sort(), filters: this.filters() }, this.page() + 1);
  }

  setSort(sort: string) {
    void this.router.navigate([], { queryParams: { sort: sort === 'featured' ? null : sort }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  setFilters(f: Filters) {
    const qp: Record<string, string | number | null> = {
      availability: f.availability ?? null,
      minPrice: f.minPrice ?? null,
      maxPrice: f.maxPrice ?? null,
      minDiscount: f.minDiscount ?? null,
    };
    for (const k of LIST_KEYS) qp[k] = f[k].length ? f[k].join(',') : null;
    void this.router.navigate([], { queryParams: qp, queryParamsHandling: 'merge', replaceUrl: true });
  }

  remove(key: keyof Filters, value: string) {
    return removeChip(this.filters(), key, value);
  }

  openFilters() {
    const r = this.result();
    if (!r) return;
    this.sheet.open(FilterDrawerComponent, {
      data: {
        facets: () => this.result()!.facets,
        value: this.filters,
        total: () => this.result()?.total ?? 0,
        apply: (f: Filters) => this.setFilters(f),
      },
      panelClass: 'k-filter-sheet',
    });
  }
}
