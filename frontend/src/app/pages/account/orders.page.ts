import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import type { Order } from '../../core/models';
import { InrPipe, StatusLabelPipe } from '../../shared/pipes';

@Component({
  selector: 'k-orders',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, InrPipe, StatusLabelPipe],
  styles: `
    .order { display: block; text-decoration: none; color: inherit; transition: box-shadow .2s; }
    .order:hover { box-shadow: var(--k-shadow-lg); }
    .thumbs img { width: 48px; height: 64px; object-fit: cover; border-radius: 3px; }
  `,
  template: `
    @if (orders() === null) {
      <div class="k-skeleton" style="height:120px"></div>
    } @else if (!orders()!.length) {
      <div class="text-center py-5"><p class="fs-5">No orders yet.</p><a routerLink="/collections/new-arrivals" class="btn btn-primary">Start shopping</a></div>
    } @else {
      <div class="d-grid gap-3">
        @for (o of orders(); track o.id) {
          <a class="order k-card p-3" [routerLink]="[o.orderNo]">
            <div class="d-flex justify-content-between flex-wrap gap-2">
              <div><strong>{{ o.orderNo }}</strong> <span class="small k-muted">· {{ o.createdAt | date: 'd MMM y' }}</span></div>
              <span [class]="'k-status k-status-' + o.status">{{ o.status | statusLabel }}</span>
            </div>
            <div class="d-flex justify-content-between align-items-end mt-2">
              <div class="thumbs d-flex gap-2">@for (i of o.items.slice(0, 4); track i.id) { <img [src]="i.image" [alt]="i.title" /> }</div>
              <div class="text-end"><div class="fw-bold">{{ o.total | inr }}</div><div class="small k-muted">{{ o.items.length }} item{{ o.items.length === 1 ? '' : 's' }}</div></div>
            </div>
          </a>
        }
      </div>
    }
  `,
})
export class OrdersPage {
  readonly orders = signal<Order[] | null>(null);
  constructor() {
    inject(ApiService)
      .get<{ orders: Order[] }>('/orders')
      .then((r) => this.orders.set(r.orders))
      .catch(() => this.orders.set([]));
  }
}
