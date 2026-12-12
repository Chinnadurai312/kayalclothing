import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { SeoService } from '../core/seo.service';

@Component({
  selector: 'k-admin-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  styles: `
    .shell { display: grid; grid-template-columns: 220px 1fr; min-height: 100vh; }
    @media (max-width: 991px) { .shell { grid-template-columns: 1fr; } aside { display: none; } aside.open { display: block; position: fixed; inset: 0 auto 0 0; width: 240px; z-index: 1050; } }
    aside { background: #1d2b2c; color: #d9d3c7; padding: 1.25rem .75rem; }
    .logo { font-family: var(--k-font-display); font-size: 1.5rem; letter-spacing: .4em; color: #fff; padding: 0 .5rem 1rem; }
    aside a { display: block; color: #d9d3c7; text-decoration: none; padding: .55rem .75rem; border-radius: 4px; font-weight: 600; font-size: .92rem; }
    aside a:hover { background: #2a3b3c; color: #fff; }
    aside a.active { background: var(--k-teal); color: #fff; }
    .top { background: #fff; border-bottom: 1px solid var(--k-sand); padding: .6rem 1.25rem; }
    .content { padding: 1.5rem; min-width: 0; }
    @media print { .shell { display: block; } .content { padding: 0; } }
  `,
  template: `
    <div class="shell">
      <aside class="no-print" [class.open]="open()" aria-label="Admin navigation">
        <div class="logo">KAYAL</div>
        <nav>
          <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" (click)="open.set(false)">Dashboard</a>
          <a routerLink="/admin/orders" routerLinkActive="active" (click)="open.set(false)">Orders</a>
          <a routerLink="/admin/products" routerLinkActive="active" (click)="open.set(false)">Products</a>
          <a routerLink="/admin/customers" routerLinkActive="active" (click)="open.set(false)">Customers</a>
          <a routerLink="/admin/coupons" routerLinkActive="active" (click)="open.set(false)">Coupons</a>
          <a routerLink="/admin/reviews" routerLinkActive="active" (click)="open.set(false)">Reviews</a>
          <a routerLink="/admin/content" routerLinkActive="active" (click)="open.set(false)">Storefront content</a>
        </nav>
      </aside>
      <div>
        <div class="top d-flex align-items-center justify-content-between no-print">
          <button type="button" class="btn-icon d-lg-none" (click)="open.set(!open())" aria-label="Toggle admin menu">☰</button>
          <span class="small k-muted">Signed in as {{ auth.user()?.email ?? auth.user()?.phone }}</span>
          <span class="d-flex gap-2"><a routerLink="/" class="btn btn-sm btn-outline-primary">View store</a><button type="button" class="btn btn-sm btn-link" (click)="auth.logout()">Log out</button></span>
        </div>
        <main class="content" id="main"><router-outlet /></main>
      </div>
    </div>
  `,
})
export class AdminLayout {
  readonly auth = inject(AuthService);
  readonly open = signal(false);
  constructor() {
    inject(SeoService).set({ title: 'Admin', noindex: true });
  }
}
