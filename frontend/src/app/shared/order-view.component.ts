import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import type { Order } from '../core/models';
import { InrPipe, StatusLabelPipe } from './pipes';
import { OrderTimelineComponent } from './order-timeline.component';

/** Items, address, payment and totals for one order. Used by confirmation and account pages. */
@Component({
  selector: 'k-order-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, InrPipe, StatusLabelPipe, OrderTimelineComponent],
  styles: `
    .item { display: flex; gap: .75rem; padding: .6rem 0; border-bottom: 1px solid var(--k-sand); }
    .item img { width: 60px; height: 80px; object-fit: cover; border-radius: 4px; }
    .line { display: flex; justify-content: space-between; }
  `,
  template: `
    @let o = order();
    <div class="k-card p-3 mb-3">
      <div class="d-flex justify-content-between flex-wrap gap-2 mb-3">
        <div><strong>Order {{ o.orderNo }}</strong><br /><span class="small k-muted">Placed {{ o.createdAt | date: 'd MMM y, h:mm a' }}</span></div>
        <div class="text-end">
          <span class="k-status" [class]="'k-status k-status-' + o.status">{{ o.status | statusLabel }}</span>
          @if (o.awb) { <div class="small mt-1">{{ o.courier }} AWB: <strong>{{ o.awb }}</strong></div> }
        </div>
      </div>
      <k-order-timeline [status]="o.status" [events]="o.events" />
    </div>
    <div class="row g-3">
      <div class="col-md-7">
        <div class="k-card p-3 h-100">
          <h2 class="h5">Items</h2>
          @for (i of o.items; track i.id) {
            <div class="item">
              <img [src]="i.image" [alt]="i.title" />
              <div class="flex-fill">
                <a [routerLink]="['/products', i.productSlug]" class="fw-semibold text-reset">{{ i.title }}</a>
                <div class="small k-muted">{{ i.colour }} / {{ i.size }} × {{ i.qty }}</div>
              </div>
              <div class="fw-semibold">{{ i.price * i.qty | inr }}</div>
            </div>
          }
        </div>
      </div>
      <div class="col-md-5">
        <div class="k-card p-3 mb-3">
          <h2 class="h5">Delivery address</h2>
          <address class="mb-0 small">
            <strong>{{ o.shipName }}</strong><br />{{ o.line1 }}@if (o.line2) {, {{ o.line2 }}}<br />
            @if (o.landmark) { Near {{ o.landmark }}<br /> }
            {{ o.city }}, {{ o.state }} {{ o.pincode }}<br />📞 {{ o.phone }}
          </address>
        </div>
        <div class="k-card p-3">
          <h2 class="h5">Payment</h2>
          <p class="small mb-2">{{ o.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Paid online (Razorpay)' }} · <span [class]="'k-status k-status-' + o.paymentStatus">{{ o.paymentStatus | statusLabel }}</span></p>
          <div class="line small"><span>Subtotal</span><span>{{ o.subtotal | inr }}</span></div>
          @if (o.discount) { <div class="line small text-success"><span>Coupon {{ o.couponCode }}</span><span>−{{ o.discount | inr }}</span></div> }
          <div class="line small"><span>Shipping</span><span>{{ o.shipping ? (o.shipping | inr) : 'FREE' }}</span></div>
          @if (o.codFee) { <div class="line small"><span>COD fee</span><span>{{ o.codFee | inr }}</span></div> }
          <div class="line fw-bold mt-1 pt-1 border-top"><span>Total</span><span>{{ o.total | inr }}</span></div>
          <div class="line small k-muted"><span>Includes GST</span><span>{{ o.gstIncluded | inr }}</span></div>
        </div>
      </div>
    </div>
  `,
})
export class OrderViewComponent {
  readonly order = input.required<Order>();
}
