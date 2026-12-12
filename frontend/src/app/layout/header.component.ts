import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { A11yModule } from '@angular/cdk/a11y';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CartService } from '../core/cart.service';
import { WishlistService } from '../core/wishlist.service';
import { AuthService } from '../core/auth.service';
import { SiteService } from '../core/site.service';
import { SearchOverlayComponent } from './search-overlay.component';

@Component({
  selector: 'k-announcement-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: block; background: var(--k-teal-dark); color: #fff; font-size: .82rem; letter-spacing: .03em; }
    .bar { min-height: 34px; display: flex; align-items: center; justify-content: center; text-align: center; padding: .35rem 2.5rem; position: relative; }
    .msg { animation: fade .4s ease; }
    @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
    button { position: absolute; top: 50%; transform: translateY(-50%); background: none; border: 0; color: #fff; font-size: 1rem; }
  `,
  template: `
    @let msgs = messages();
    @if (msgs.length) {
      <div class="bar" role="region" aria-label="Store announcements" (mouseenter)="paused = true" (mouseleave)="paused = false">
        <button type="button" style="left:.5rem" (click)="step(-1)" aria-label="Previous announcement">‹</button>
        <span class="msg" aria-live="off">{{ msgs[index() % msgs.length] }}</span>
        <button type="button" style="right:.5rem" (click)="step(1)" aria-label="Next announcement">›</button>
      </div>
    }
  `,
})
export class AnnouncementBarComponent {
  private site = inject(SiteService);
  readonly index = signal(0);
  paused = false;
  messages = () => this.site.data()?.announcements ?? ['Free shipping above ₹999 · COD available · Easy 7-day exchange'];

  constructor() {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) {
      const id = setInterval(() => !this.paused && this.step(1), 4500);
      inject(DestroyRef).onDestroy(() => clearInterval(id));
    }
  }

  step(d: number) {
    const n = this.messages().length || 1;
    this.index.update((i) => (i + d + n) % n);
  }
}

@Component({
  selector: 'k-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, MatMenuModule, A11yModule, SearchOverlayComponent, AnnouncementBarComponent],
  styles: `
    :host { display: block; position: sticky; top: 0; z-index: 1030; }
    header { background: rgba(250, 246, 239, .97); backdrop-filter: blur(6px); border-bottom: 1px solid var(--k-sand); }
    .inner { height: var(--k-header-h); display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; }
    @media (min-width: 992px) { .inner { grid-template-columns: auto 1fr auto; gap: 2rem; } }
    .logo { font-family: var(--k-font-display); font-size: 1.75rem; font-weight: 700; letter-spacing: .45em; color: var(--k-teal); text-decoration: none; padding-left: .45em; white-space: nowrap; }
    .logo small { display: block; font-family: var(--k-font-body); font-size: .55rem; letter-spacing: .4em; color: var(--k-gold-dark); text-align: center; margin-top: -4px; }
    nav a, nav button.navlink { color: var(--k-charcoal); text-decoration: none; font-weight: 600; font-size: .92rem; padding: .5rem .7rem; border: 0; background: none; border-radius: 4px; }
    nav a:hover, nav button.navlink:hover, nav a.active { color: var(--k-teal); }
    nav a.sale { color: var(--k-red); }
    .icons { display: flex; justify-content: flex-end; gap: .15rem; }
    .count { position: absolute; top: 2px; right: 0; background: var(--k-red); color: #fff; font-size: .65rem; font-weight: 700; min-width: 17px; height: 17px; border-radius: 9px; display: flex; align-items: center; justify-content: center; padding: 0 4px; }
    .mobile-nav { position: fixed; inset: 0 auto 0 0; width: min(320px, 85vw); background: var(--k-ivory); z-index: 1060; padding: 1rem 1.25rem; overflow-y: auto; animation: slide .2s ease-out; box-shadow: var(--k-shadow-lg); }
    @keyframes slide { from { transform: translateX(-100%); } to { transform: none; } }
    .mobile-nav a { display: block; padding: .7rem 0; border-bottom: 1px solid var(--k-sand); color: var(--k-charcoal); text-decoration: none; font-weight: 600; }
    .mobile-nav .sub a { padding-left: 1rem; font-weight: 500; }
    .backdrop { position: fixed; inset: 0; background: rgba(20,20,20,.45); z-index: 1055; }
    svg { width: 22px; height: 22px; }
  `,
  template: `
    <a class="visually-hidden-focusable" href="#main">Skip to content</a>
    <k-announcement-bar />
    <header>
      <div class="container inner">
        <div class="d-flex align-items-center d-lg-none">
          <button type="button" class="btn-icon" (click)="menuOpen.set(true)" aria-label="Open menu" [attr.aria-expanded]="menuOpen()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
          </button>
          <button type="button" class="btn-icon" (click)="searchOpen.set(true)" aria-label="Search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          </button>
        </div>

        <a routerLink="/" class="logo text-center" aria-label="Kayal Clothing home">KAYAL<small>CLOTHING</small></a>

        <nav class="d-none d-lg-flex align-items-center" aria-label="Main">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Home</a>
          <button type="button" class="navlink" [matMenuTriggerFor]="shop" aria-haspopup="menu">Shop ▾</button>
          <mat-menu #shop="matMenu">
            <a mat-menu-item routerLink="/collections/all">All</a>
            @for (c of site.navCollections(); track c.slug) {
              <a mat-menu-item [routerLink]="['/collections', c.slug]">{{ c.title }}</a>
            }
          </mat-menu>
          <a routerLink="/collections/new-arrivals" routerLinkActive="active">New Arrivals</a>
          <a routerLink="/collections/sale" class="sale" routerLinkActive="active">Sale</a>
          <a routerLink="/about" routerLinkActive="active">About Us</a>
          <a routerLink="/contact" routerLinkActive="active">Contact</a>
        </nav>

        <div class="icons">
          <button type="button" class="btn-icon d-none d-lg-inline-flex" (click)="searchOpen.set(true)" aria-label="Search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          </button>
          <a routerLink="/wishlist" class="btn-icon d-none d-sm-inline-flex" [attr.aria-label]="'Wishlist, ' + wishlist.count() + ' items'">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9Z"/></svg>
            @if (wishlist.count()) { <span class="count" aria-hidden="true">{{ wishlist.count() }}</span> }
          </a>
          <a [routerLink]="auth.isAdmin() ? '/admin' : auth.isLoggedIn() ? '/account' : '/login'" class="btn-icon" [attr.aria-label]="auth.isLoggedIn() ? 'My account' : 'Log in'">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>
          </a>
          <button type="button" class="btn-icon" (click)="cart.drawerOpen.set(true)" [attr.aria-label]="'Bag, ' + cart.count() + ' items'">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>
            @if (cart.count()) { <span class="count" aria-hidden="true">{{ cart.count() }}</span> }
          </button>
        </div>
      </div>
    </header>

    @if (menuOpen()) {
      <div class="backdrop" (click)="menuOpen.set(false)" aria-hidden="true"></div>
      <nav class="mobile-nav" aria-label="Mobile" cdkTrapFocus [cdkTrapFocusAutoCapture]="true" (keydown.escape)="menuOpen.set(false)">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span class="logo" style="font-size:1.3rem">KAYAL</span>
          <button type="button" class="btn-icon" (click)="menuOpen.set(false)" aria-label="Close menu">✕</button>
        </div>
        <a routerLink="/">Home</a>
        <a routerLink="/collections/all">Shop all</a>
        <div class="sub">
          @for (c of site.navCollections(); track c.slug) { <a [routerLink]="['/collections', c.slug]">{{ c.title }}</a> }
        </div>
        <a routerLink="/collections/new-arrivals">New Arrivals</a>
        <a routerLink="/collections/sale" style="color:var(--k-red)">Sale</a>
        <a routerLink="/wishlist">Wishlist ({{ wishlist.count() }})</a>
        <a routerLink="/track-order">Track order</a>
        <a routerLink="/about">About Us</a>
        <a routerLink="/contact">Contact</a>
        <a [routerLink]="auth.isLoggedIn() ? '/account' : '/login'">{{ auth.isLoggedIn() ? 'My account' : 'Log in' }}</a>
      </nav>
    }

    @if (searchOpen()) {
      <k-search-overlay (closed)="searchOpen.set(false)" />
    }
  `,
})
export class HeaderComponent {
  readonly cart = inject(CartService);
  readonly wishlist = inject(WishlistService);
  readonly auth = inject(AuthService);
  readonly site = inject(SiteService);
  readonly menuOpen = signal(false);
  readonly searchOpen = signal(false);

  constructor() {
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => {
        this.menuOpen.set(false);
        this.searchOpen.set(false);
      });
  }
}
