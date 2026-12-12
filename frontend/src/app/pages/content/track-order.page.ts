import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../../core/api.service';
import { SeoService } from '../../core/seo.service';
import type { OrderEvent } from '../../core/models';
import { OrderTimelineComponent } from '../../shared/order-timeline.component';
import { StatusLabelPipe } from '../../shared/pipes';

interface Tracked {
  orderNo: string;
  status: string;
  courier: string | null;
  awb: string | null;
  items: { title: string; colour: string; size: string; qty: number; image: string }[];
  events: OrderEvent[];
}

@Component({
  selector: 'k-track-order',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, OrderTimelineComponent, StatusLabelPipe],
  template: `
    <header class="k-page-head"><div class="container"><h1>Track your order</h1><p class="k-muted mb-0">Enter your order number and the mobile number used at checkout.</p></div></header>
    <div class="container py-4" style="max-width:760px">
      <form class="k-card p-3 row g-2 align-items-end mx-0" (ngSubmit)="track()">
        <div class="col-sm-5"><label class="form-label" for="t-no">Order number</label><input id="t-no" class="form-control text-uppercase" placeholder="KY2612…" [(ngModel)]="orderNo" name="orderNo" required /></div>
        <div class="col-sm-4"><label class="form-label" for="t-ph">Mobile number</label><input id="t-ph" class="form-control" inputmode="numeric" maxlength="10" [(ngModel)]="phone" name="phone" required /></div>
        <div class="col-sm-3"><button type="submit" class="btn btn-primary w-100" [disabled]="busy()">Track</button></div>
      </form>
      @if (error()) { <p class="text-danger mt-3" role="alert">{{ error() }}</p> }
      @if (result(); as r) {
        <section class="k-card p-3 mt-3" aria-live="polite">
          <div class="d-flex justify-content-between flex-wrap mb-3">
            <strong>Order {{ r.orderNo }}</strong>
            <span [class]="'k-status k-status-' + r.status">{{ r.status | statusLabel }}</span>
          </div>
          <k-order-timeline [status]="r.status" [events]="r.events" />
          @if (r.awb) { <p class="mt-3 mb-0">Shipped with <strong>{{ r.courier }}</strong>, tracking number <strong>{{ r.awb }}</strong>.</p> }
          <ul class="mt-3 mb-0 small">@for (i of r.items; track $index) { <li>{{ i.title }}: {{ i.colour }} / {{ i.size }} × {{ i.qty }}</li> }</ul>
        </section>
      }
    </div>
  `,
})
export class TrackOrderPage {
  private api = inject(ApiService);
  orderNo = '';
  phone = '';
  readonly busy = signal(false);
  readonly error = signal('');
  readonly result = signal<Tracked | null>(null);

  constructor() {
    inject(SeoService).set({ title: 'Track your order', description: 'Track your Kayal Clothing order with your order number and mobile number.' });
  }

  async track() {
    this.busy.set(true);
    this.error.set('');
    this.result.set(null);
    try {
      this.result.set(await this.api.post<Tracked>('/orders/track', { orderNo: this.orderNo.trim(), phone: this.phone.trim() }));
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
