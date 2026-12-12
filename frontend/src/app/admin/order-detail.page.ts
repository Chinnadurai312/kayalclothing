import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { ToastService } from '../core/toast.service';
import { ORDER_FLOW, type Order } from '../core/models';
import { OrderViewComponent } from '../shared/order-view.component';
import { StatusLabelPipe } from '../shared/pipes';

@Component({
  selector: 'k-admin-order-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormsModule, DatePipe, OrderViewComponent, StatusLabelPipe],
  template: `
    <a routerLink="/admin/orders" class="small">← Orders</a>
    @if (order(); as o) {
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 my-2">
        <h1 class="h2 mb-0">Order {{ o.orderNo }}</h1>
        <div class="d-flex gap-2">
          <a [routerLink]="['print', 'invoice']" class="btn btn-sm btn-outline-primary">Invoice</a>
          <a [routerLink]="['print', 'label']" class="btn btn-sm btn-outline-primary">Shipping label</a>
        </div>
      </div>
      <p class="small k-muted">{{ o.email }} · {{ o.phone }} @if (o.user) { · Registered customer }</p>

      <div class="k-card p-3 mb-3">
        <h2 class="h5">Update fulfilment</h2>
        <div class="row g-2 align-items-end">
          <div class="col-md-3"><label class="form-label small" for="od-s">Status</label>
            <select id="od-s" class="form-select form-select-sm" [(ngModel)]="status" [disabled]="locked()">
              @for (s of nextStatuses(); track s) { <option [value]="s">{{ s | statusLabel }}</option> }
            </select></div>
          <div class="col-md-3"><label class="form-label small" for="od-c">Courier</label><input id="od-c" class="form-control form-control-sm" [(ngModel)]="courier" placeholder="Delhivery, DTDC…" /></div>
          <div class="col-md-3"><label class="form-label small" for="od-a">AWB / tracking no.</label><input id="od-a" class="form-control form-control-sm" [(ngModel)]="awb" /></div>
          <div class="col-md-3"><label class="form-label small" for="od-n">Note to customer</label><input id="od-n" class="form-control form-control-sm" [(ngModel)]="note" /></div>
        </div>
        @if (error()) { <p class="text-danger small mt-2" role="alert">{{ error() }}</p> }
        <button type="button" class="btn btn-sm btn-primary mt-2" (click)="update()" [disabled]="busy()">Save &amp; notify customer</button>
        @if (o.paymentMethod === 'RAZORPAY' && o.razorpayPaymentId) { <span class="small k-muted ms-2">Razorpay payment {{ o.razorpayPaymentId }}</span> }
      </div>

      @if (o.returns.length) {
        <div class="k-card p-3 mb-3">
          <h2 class="h5">Return / exchange requests</h2>
          @for (r of o.returns; track r.id) {
            <div class="border-bottom py-2">
              <strong>{{ r.type === 'EXCHANGE' ? 'Exchange' : 'Return' }}</strong> · {{ r.createdAt | date: 'd MMM' }} · {{ r.reason }}
              <span [class]="'k-status k-status-' + r.status">{{ r.status | statusLabel }}</span>
              @if (r.details) { <p class="small mb-1">{{ r.details }}</p> }
              <div class="d-flex gap-2 mb-1">@for (p of r.photos; track p) { <a [href]="p" target="_blank"><img [src]="p" alt="Customer photo" style="width:56px;height:56px;object-fit:cover;border-radius:3px" /></a> }</div>
              <div class="d-flex gap-2">
                @for (s of ['APPROVED', 'REJECTED', 'COMPLETED']; track s) {
                  <button type="button" class="btn btn-sm btn-outline-primary" (click)="setReturn(r.id, s)" [disabled]="r.status === s">{{ s | statusLabel }}</button>
                }
              </div>
            </div>
          }
        </div>
      }

      <k-order-view [order]="o" />
    } @else {
      <div class="k-skeleton mt-3" style="height:300px"></div>
    }
  `,
})
export class AdminOrderDetailPage {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly id = input.required<string>();
  readonly order = signal<Order | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  status = '';
  courier = '';
  awb = '';
  note = '';

  readonly locked = computed(() => ['DELIVERED', 'CANCELLED'].includes(this.order()?.status ?? ''));
  readonly nextStatuses = computed(() => {
    const cur = this.order()?.status ?? 'PLACED';
    if (cur === 'CANCELLED') return ['CANCELLED'];
    const i = ORDER_FLOW.indexOf(cur as never);
    return [...ORDER_FLOW.slice(i), ...(cur === 'DELIVERED' ? [] : ['CANCELLED'])];
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.load(id));
    });
  }

  private async load(id: string) {
    const { order } = await this.api.get<{ order: Order }>(`/admin/orders/${id}`);
    this.order.set(order);
    this.status = order.status;
    this.courier = order.courier ?? '';
    this.awb = order.awb ?? '';
    this.note = '';
  }

  async update() {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.patch(`/admin/orders/${this.id()}`, { status: this.status, courier: this.courier || null, awb: this.awb || null, note: this.note || undefined });
      this.toast.ok('Order updated and customer notified');
      await this.load(this.id());
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }

  async setReturn(returnId: string, returnStatus: string) {
    await this.api.patch(`/admin/orders/${this.id()}`, { returnId, returnStatus });
    await this.load(this.id());
  }
}
