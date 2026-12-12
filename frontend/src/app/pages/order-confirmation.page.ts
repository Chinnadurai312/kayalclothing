import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { SeoService } from '../core/seo.service';
import type { Order } from '../core/models';
import { OrderViewComponent } from '../shared/order-view.component';

@Component({
  selector: 'k-order-confirmation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, OrderViewComponent],
  template: `
    <div class="container py-4" style="max-width:980px">
      @if (order(); as o) {
        <div class="text-center mb-4">
          <div class="fs-1" aria-hidden="true">🌸</div>
          @if (o.paymentStatus === 'FAILED') {
            <h1>Payment not completed</h1>
            <p class="k-muted">This order was cancelled and you were not charged.</p>
          } @else {
            <h1>Nandri, {{ o.shipName.split(' ')[0] }}!</h1>
            <p class="fs-5 mb-1">Your order <strong>{{ o.orderNo }}</strong> is confirmed.</p>
            <p class="k-muted">We've sent the details to {{ o.email }} and by SMS to {{ o.phone }}.</p>
          }
        </div>
        <k-order-view [order]="o" />
        <div class="d-flex gap-2 justify-content-center mt-4 flex-wrap">
          <a routerLink="/collections/new-arrivals" class="btn btn-primary">Continue shopping</a>
          @if (auth.isLoggedIn()) { <a routerLink="/account/orders" class="btn btn-outline-primary">My orders</a> }
          @else { <a routerLink="/track-order" class="btn btn-outline-primary">Track this order</a> }
        </div>
        @if (!auth.isLoggedIn()) {
          <p class="text-center small k-muted mt-3">Tip: <a routerLink="/login">log in with {{ o.phone }}</a> to see this order in your account.</p>
        }
      } @else if (error()) {
        <div class="text-center py-5"><h1>Order not found</h1><p class="k-muted">{{ error() }}</p><a routerLink="/track-order" class="btn btn-primary">Track an order</a></div>
      } @else {
        <div class="k-skeleton" style="height:320px"></div>
      }
    </div>
  `,
})
export class OrderConfirmationPage {
  private api = inject(ApiService);
  readonly auth = inject(AuthService);
  readonly orderNo = input.required<string>();
  readonly key = input<string>('');
  readonly order = signal<Order | null>(null);
  readonly error = signal('');

  constructor() {
    inject(SeoService).set({ title: 'Order confirmed', noindex: true });
    effect(() => {
      const no = this.orderNo();
      const key = this.key() || localStorage.getItem(`kayal.order.${no}`) || '';
      untracked(() => void this.load(no, key));
    });
  }

  private async load(no: string, key: string) {
    try {
      const res = await this.api.get<{ order: Order }>(`/orders/${no}`, { key });
      this.order.set(res.order);
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }
}
