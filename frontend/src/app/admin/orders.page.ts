import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ORDER_FLOW } from '../core/models';
import { InrPipe, StatusLabelPipe } from '../shared/pipes';

interface Row {
  id: string;
  orderNo: string;
  createdAt: string;
  shipName: string;
  phone: string;
  city: string;
  total: number;
  itemCount: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  awb: string | null;
  hasReturn: boolean;
}

@Component({
  selector: 'k-admin-orders',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormsModule, DatePipe, InrPipe, StatusLabelPipe],
  template: `
    <h1 class="h2">Orders</h1>
    <form class="row g-2 mb-3 align-items-end" (ngSubmit)="load()">
      <div class="col-md-3"><label class="form-label small" for="of-q">Search</label><input id="of-q" class="form-control form-control-sm" placeholder="Order no, phone, email, name" [(ngModel)]="q" name="q" /></div>
      <div class="col-md-2"><label class="form-label small" for="of-s">Status</label>
        <select id="of-s" class="form-select form-select-sm" [(ngModel)]="status" name="status" (change)="load()"><option value="">All</option>@for (s of statuses; track s) { <option [value]="s">{{ s | statusLabel }}</option> }</select></div>
      <div class="col-md-2"><label class="form-label small" for="of-p">Payment</label>
        <select id="of-p" class="form-select form-select-sm" [(ngModel)]="payment" name="payment" (change)="load()"><option value="">All</option><option value="COD">COD</option><option value="RAZORPAY">Online</option></select></div>
      <div class="col-md-2"><label class="form-label small" for="of-f">From</label><input id="of-f" type="date" class="form-control form-control-sm" [(ngModel)]="from" name="from" /></div>
      <div class="col-md-2"><label class="form-label small" for="of-t">To</label><input id="of-t" type="date" class="form-control form-control-sm" [(ngModel)]="to" name="to" /></div>
      <div class="col-md-1"><button type="submit" class="btn btn-sm btn-primary w-100">Filter</button></div>
    </form>
    <div class="table-responsive">
      <table class="k-table">
        <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>AWB</th></tr></thead>
        <tbody>
          @for (o of rows(); track o.id) {
            <tr>
              <td><a [routerLink]="[o.id]" class="fw-semibold">{{ o.orderNo }}</a> @if (o.hasReturn) { <span class="k-status k-status-PENDING">Return</span> }</td>
              <td class="text-nowrap">{{ o.createdAt | date: 'd MMM, h:mm a' }}</td>
              <td>{{ o.shipName }}<br /><span class="small k-muted">{{ o.phone }} · {{ o.city }}</span></td>
              <td>{{ o.itemCount }}</td>
              <td>{{ o.total | inr }}</td>
              <td>{{ o.paymentMethod === 'COD' ? 'COD' : 'Online' }} <span [class]="'k-status k-status-' + o.paymentStatus">{{ o.paymentStatus | statusLabel }}</span></td>
              <td><span [class]="'k-status k-status-' + o.status">{{ o.status | statusLabel }}</span></td>
              <td class="small">{{ o.awb ?? '—' }}</td>
            </tr>
          } @empty { <tr><td colspan="8" class="k-muted">No orders match.</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class AdminOrdersPage {
  private api = inject(ApiService);
  readonly statusParam = input<string>('', { alias: 'status' });
  readonly statuses = [...ORDER_FLOW, 'CANCELLED'];
  readonly rows = signal<Row[]>([]);
  q = '';
  status = '';
  payment = '';
  from = '';
  to = '';

  constructor() {
    effect(() => {
      const s = this.statusParam();
      untracked(() => {
        this.status = s ?? '';
        void this.load();
      });
    });
  }

  async load() {
    const r = await this.api.get<{ items: Row[] }>('/admin/orders', { q: this.q, status: this.status, payment: this.payment, from: this.from, to: this.to });
    this.rows.set(r.items);
  }
}
