import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { InrPipe } from '../shared/pipes';

interface Stats {
  days: number;
  revenue: number;
  orders: number;
  aov: number;
  codShare: number;
  series: { date: string; revenue: number; orders: number }[];
  topProducts: { title: string; slug: string; qty: number; revenue: number }[];
  lowStock: { productId: string; title: string; colour: string; size: string; sku: string; stock: number }[];
  pendingReviews: number;
  openReturns: number;
  toShip: number;
}

// Single-series bar colour: brand teal stepped up for mark legibility
// (passes the lightness band and 3:1 contrast on white).
const BAR = '#00838A';

@Component({
  selector: 'k-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, InrPipe],
  styles: `
    .tile { background: #fff; border: 1px solid var(--k-sand); border-radius: var(--k-radius); padding: 1rem 1.1rem; height: 100%; }
    .tile .label { font-size: .8rem; color: var(--k-muted); font-weight: 600; }
    .tile .value { font-size: 1.7rem; font-weight: 700; font-family: var(--k-font-body); color: var(--k-charcoal); }
    .chart { position: relative; height: 220px; display: flex; align-items: flex-end; gap: 2px; border-bottom: 1px solid #d8d0c2; padding-top: 1rem; }
    .bar-wrap { flex: 1; height: 100%; display: flex; align-items: flex-end; position: relative; cursor: default; }
    .bar { width: 100%; min-height: 0; border-radius: 4px 4px 0 0; }
    .bar-wrap:hover .bar, .bar-wrap:focus .bar { opacity: .8; }
    .grid { position: absolute; left: 0; right: 0; border-top: 1px dashed #ece5d8; pointer-events: none; }
    .grid span { position: absolute; left: 0; top: -.65rem; font-size: .68rem; color: var(--k-muted); background: #fff; padding-right: 4px; }
    .tip { position: absolute; bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%); background: var(--k-charcoal); color: #fff; font-size: .75rem; padding: .35rem .5rem; border-radius: 4px; white-space: nowrap; z-index: 2; pointer-events: none; }
    .attn { display: flex; justify-content: space-between; align-items: center; padding: .6rem 0; border-bottom: 1px solid var(--k-sand); text-decoration: none; color: inherit; }
  `,
  template: `
    <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
      <h1 class="h2 mb-0">Dashboard</h1>
      <div class="btn-group btn-group-sm" role="group" aria-label="Date range">
        @for (d of ranges; track d) {
          <button type="button" class="btn" [class.btn-primary]="days() === d" [class.btn-outline-primary]="days() !== d" [attr.aria-pressed]="days() === d" (click)="days.set(d)">{{ d }} days</button>
        }
      </div>
    </div>

    @if (stats(); as s) {
      <div class="row g-3 mb-4">
        <div class="col-6 col-xl-3"><div class="tile"><div class="label">Revenue</div><div class="value">{{ s.revenue | inr }}</div></div></div>
        <div class="col-6 col-xl-3"><div class="tile"><div class="label">Orders</div><div class="value">{{ s.orders }}</div></div></div>
        <div class="col-6 col-xl-3"><div class="tile"><div class="label">Average order value</div><div class="value">{{ s.aov | inr }}</div></div></div>
        <div class="col-6 col-xl-3"><div class="tile"><div class="label">Cash on Delivery share</div><div class="value">{{ s.codShare }}%</div></div></div>
      </div>

      <div class="row g-3">
        <div class="col-xl-8">
          <section class="tile" aria-labelledby="rev-h">
            <div class="d-flex justify-content-between align-items-center">
              <h2 id="rev-h" class="h5 mb-0">Revenue per day</h2>
              <button type="button" class="btn btn-link btn-sm" (click)="showTable.set(!showTable())">{{ showTable() ? 'Show chart' : 'Show as table' }}</button>
            </div>
            @if (!showTable()) {
              <div class="chart mt-2" role="img" [attr.aria-label]="'Revenue per day for the last ' + s.days + ' days. Peak ' + (maxRevenue() | inr) + '. Use Show as table for exact values.'">
                @for (g of gridLines(); track g.value) {
                  <div class="grid" [style.bottom.%]="g.pct"><span>{{ g.value | inr }}</span></div>
                }
                @for (p of s.series; track p.date; let i = $index) {
                  <div class="bar-wrap" tabindex="0" (mouseenter)="hover.set(i)" (mouseleave)="hover.set(-1)" (focus)="hover.set(i)" (blur)="hover.set(-1)" [attr.aria-label]="(p.date | date: 'd MMM') + ': ' + (p.revenue | inr) + ', ' + p.orders + ' orders'">
                    <div class="bar" [style.height.%]="maxRevenue() ? (p.revenue / maxRevenue()) * 100 : 0" [style.background]="bar"></div>
                    @if (hover() === i) { <div class="tip">{{ p.date | date: 'EEE d MMM' }}<br /><strong>{{ p.revenue | inr }}</strong> · {{ p.orders }} order{{ p.orders === 1 ? '' : 's' }}</div> }
                  </div>
                }
              </div>
              <div class="d-flex justify-content-between small k-muted mt-1"><span>{{ s.series[0]?.date | date: 'd MMM' }}</span><span>{{ s.series[s.series.length - 1]?.date | date: 'd MMM' }}</span></div>
            } @else {
              <div class="table-responsive mt-2" style="max-height:260px">
                <table class="k-table"><thead><tr><th>Date</th><th>Orders</th><th>Revenue</th></tr></thead>
                  <tbody>@for (p of s.series; track p.date) { <tr><td>{{ p.date | date: 'EEE d MMM' }}</td><td>{{ p.orders }}</td><td>{{ p.revenue | inr }}</td></tr> }</tbody></table>
              </div>
            }
          </section>

          <section class="tile mt-3" aria-labelledby="top-h">
            <h2 id="top-h" class="h5">Top products</h2>
            <table class="k-table"><thead><tr><th>Product</th><th>Units</th><th>Revenue</th></tr></thead>
              <tbody>
                @for (p of s.topProducts; track p.slug) { <tr><td><a [routerLink]="['/products', p.slug]" target="_blank">{{ p.title }}</a></td><td>{{ p.qty }}</td><td>{{ p.revenue | inr }}</td></tr> }
                @empty { <tr><td colspan="3" class="k-muted">No sales in this period.</td></tr> }
              </tbody></table>
          </section>
        </div>

        <div class="col-xl-4">
          <section class="tile mb-3" aria-labelledby="attn-h">
            <h2 id="attn-h" class="h5">Needs attention</h2>
            <a class="attn" routerLink="/admin/orders" [queryParams]="{ status: 'PLACED' }"><span>📦 Orders to pack &amp; ship</span><strong>{{ s.toShip }}</strong></a>
            <a class="attn" routerLink="/admin/reviews"><span>⭐ Reviews awaiting approval</span><strong>{{ s.pendingReviews }}</strong></a>
            <a class="attn" routerLink="/admin/orders"><span>↩️ Open return requests</span><strong>{{ s.openReturns }}</strong></a>
          </section>
          <section class="tile" aria-labelledby="low-h">
            <h2 id="low-h" class="h5">⚠️ Low stock</h2>
            @for (v of s.lowStock; track v.sku) {
              <a class="attn" [routerLink]="['/admin/products', v.productId]">
                <span class="small">{{ v.title }}<br /><span class="k-muted">{{ v.colour }} / {{ v.size }} · {{ v.sku }}</span></span>
                <span [class]="'k-status ' + (v.stock === 0 ? 'k-status-CANCELLED' : 'k-status-PENDING')">{{ v.stock === 0 ? 'Sold out' : v.stock + ' left' }}</span>
              </a>
            } @empty { <p class="k-muted small mb-0">All sizes are well stocked.</p> }
          </section>
        </div>
      </div>
    } @else {
      <div class="k-skeleton" style="height:400px"></div>
    }
  `,
})
export class DashboardPage {
  private api = inject(ApiService);
  readonly ranges = [7, 30, 90];
  readonly days = signal(30);
  readonly stats = signal<Stats | null>(null);
  readonly hover = signal(-1);
  readonly showTable = signal(false);
  readonly bar = BAR;
  readonly maxRevenue = computed(() => {
    const max = Math.max(0, ...(this.stats()?.series ?? []).map((p) => p.revenue));
    // Round the axis up to a tidy number.
    if (!max) return 0;
    const step = 10 ** Math.floor(Math.log10(max));
    return Math.ceil(max / step) * step;
  });
  readonly gridLines = computed(() => {
    const m = this.maxRevenue();
    return m ? [0.5, 1].map((f) => ({ value: m * f, pct: f * 100 })) : [];
  });

  constructor() {
    effect(() => {
      const d = this.days();
      untracked(() => void this.api.get<Stats>('/admin/stats', { days: d }).then((s) => this.stats.set(s)));
    });
  }
}
