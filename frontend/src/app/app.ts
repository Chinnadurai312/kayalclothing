import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { HeaderComponent } from './layout/header.component';
import { FooterComponent, NewsletterComponent, WhatsappFabComponent } from './layout/footer.component';
import { CartDrawerComponent } from './shared/cart-drawer.component';
import { AnalyticsService } from './core/analytics.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, HeaderComponent, FooterComponent, NewsletterComponent, WhatsappFabComponent, CartDrawerComponent],
  template: `
    @if (isAdmin()) {
      <router-outlet />
    } @else {
      <k-header />
      <main id="main" tabindex="-1">
        <router-outlet />
      </main>
      @if (!isCheckout()) { <k-newsletter /> }
      <k-footer />
      <k-whatsapp-fab />
      <k-cart-drawer />
    }
  `,
})
export class App {
  private router = inject(Router);
  private analytics = inject(AnalyticsService);
  private url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  readonly isAdmin = () => this.url().startsWith('/admin');
  readonly isCheckout = () => this.url().startsWith('/checkout');

  constructor() {
    this.analytics.init();
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => this.analytics.pageView(e.urlAfterRedirects));
  }
}
