import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, output, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { A11yModule } from '@angular/cdk/a11y';
import { ApiService } from '../core/api.service';
import { InrPipe } from '../shared/pipes';

interface Suggest {
  query: string;
  total: number;
  products: { slug: string; title: string; price: number; mrp: number; image?: { url: string; alt: string } }[];
  popular: string[];
}

/** Instant search with suggestions, thumbnails and popular searches. Typo-tolerant on the server. */
@Component({
  selector: 'k-search-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, InrPipe, A11yModule],
  styles: `
    .wrap { position: fixed; inset: 0; z-index: 1070; background: rgba(20,20,20,.45); }
    .panel { background: var(--k-ivory); padding: 1.25rem 0 1.5rem; box-shadow: var(--k-shadow-lg); animation: drop .18s ease-out; }
    @keyframes drop { from { transform: translateY(-12px); opacity: 0; } to { transform: none; opacity: 1; } }
    .input { font-size: 1.15rem; border: 0; border-bottom: 2px solid var(--k-teal); border-radius: 0; background: transparent; padding: .5rem 0; width: 100%; }
    .input:focus { outline: none; box-shadow: none; }
    .hit { display: flex; gap: .75rem; align-items: center; padding: .5rem; border-radius: 4px; text-decoration: none; color: var(--k-charcoal); }
    .hit:hover, .hit:focus { background: #fff; }
    .hit img { width: 48px; height: 64px; object-fit: cover; border-radius: 3px; background: #f3ece0; }
    .chip { border: 1px solid var(--k-sand); background: #fff; border-radius: 16px; padding: .25rem .8rem; font-size: .85rem; }
  `,
  template: `
    <div class="wrap" (click)="closed.emit()">
      <div class="panel" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" aria-label="Search" cdkTrapFocus (keydown.escape)="closed.emit()">
        <div class="container" style="max-width:820px">
          <form role="search" class="d-flex align-items-center gap-2" (submit)="$event.preventDefault(); goSearch(q())">
            <label for="site-search" class="visually-hidden">Search products</label>
            <input #box id="site-search" class="input" type="search" placeholder="Search kurtas, sarees, fabrics…" autocomplete="off"
              [value]="q()" (input)="onInput($any($event.target).value)" />
            <button type="button" class="btn-icon" (click)="closed.emit()" aria-label="Close search">✕</button>
          </form>
          <div class="mt-3" aria-live="polite">
            @if (result(); as r) {
              @if (r.products.length) {
                <p class="small k-muted mb-1">Products</p>
                @for (p of r.products; track p.slug) {
                  <a class="hit" [routerLink]="['/products', p.slug]" (click)="closed.emit()">
                    <img [src]="p.image?.url" [alt]="p.image?.alt ?? ''" />
                    <span class="flex-fill">{{ p.title }}</span>
                    <span class="k-price">{{ p.price | inr }}</span>
                  </a>
                }
                <button type="button" class="btn btn-link px-0" (click)="goSearch(q())">See all {{ r.total }} results for “{{ q() }}”</button>
              } @else if (q().trim().length >= 2) {
                <p>No matches for “{{ q() }}”. Try a fabric like “cotton” or “chanderi”.</p>
              }
              @if (!q().trim()) {
                <p class="small k-muted mb-2">Popular searches</p>
                <div class="d-flex flex-wrap gap-2">
                  @for (s of r.popular; track s) { <button type="button" class="chip" (click)="goSearch(s)">{{ s }}</button> }
                </div>
              }
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class SearchOverlayComponent {
  private api = inject(ApiService);
  private router = inject(Router);
  readonly closed = output<void>();
  readonly q = signal('');
  readonly result = signal<Suggest | null>(null);
  private box = viewChild<ElementRef<HTMLInputElement>>('box');
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => this.box()?.nativeElement.focus());
    void this.fetch('');
  }

  onInput(v: string) {
    this.q.set(v);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.fetch(v), 220);
  }

  private async fetch(q: string) {
    try {
      const r = await this.api.get<Suggest>('/search/suggest', { q });
      if (r.query === this.q() || !q) this.result.set(r);
    } catch {
      /* ignore */
    }
  }

  goSearch(term: string) {
    if (!term.trim()) return;
    this.closed.emit();
    void this.router.navigate(['/search'], { queryParams: { q: term.trim() } });
  }
}
