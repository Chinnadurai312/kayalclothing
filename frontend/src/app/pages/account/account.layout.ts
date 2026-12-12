import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { SeoService } from '../../core/seo.service';

@Component({
  selector: 'k-account-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  styles: `
    .tabs a { padding: .6rem 1rem; text-decoration: none; color: var(--k-charcoal); font-weight: 600; border-bottom: 2px solid transparent; white-space: nowrap; }
    .tabs a.active { color: var(--k-teal); border-bottom-color: var(--k-teal); }
  `,
  template: `
    <div class="container py-4">
      <div class="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-3">
        <div>
          <div class="k-eyebrow">My account</div>
          <h1 class="mb-0">Vanakkam{{ auth.user()?.name ? ', ' + auth.user()!.name!.split(' ')[0] : '' }}</h1>
        </div>
        <button type="button" class="btn btn-outline-primary btn-sm" (click)="auth.logout()">Log out</button>
      </div>
      <nav class="tabs d-flex gap-1 border-bottom mb-4 overflow-auto" aria-label="Account sections">
        <a routerLink="orders" routerLinkActive="active">Orders</a>
        <a routerLink="/wishlist">Wishlist</a>
        <a routerLink="addresses" routerLinkActive="active">Addresses</a>
        <a routerLink="profile" routerLinkActive="active">Profile</a>
      </nav>
      <router-outlet />
    </div>
  `,
})
export class AccountLayout {
  readonly auth = inject(AuthService);
  constructor() {
    inject(SeoService).set({ title: 'My account', noindex: true });
    void this.auth.refreshUser();
  }
}
