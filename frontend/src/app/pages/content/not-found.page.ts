import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/seo.service';

@Component({
  selector: 'k-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="container py-5 text-center">
      <div class="k-eyebrow">404</div>
      <h1>This page swam away</h1>
      <p class="k-muted">The page you're looking for doesn't exist or has moved.</p>
      <a routerLink="/" class="btn btn-primary me-2">Go home</a>
      <a routerLink="/collections/all" class="btn btn-outline-primary">Shop all</a>
    </div>
  `,
})
export class NotFoundPage {
  constructor() {
    inject(SeoService).set({ title: 'Page not found', noindex: true });
  }
}
