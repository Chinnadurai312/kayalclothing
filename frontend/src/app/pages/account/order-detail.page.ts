import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import type { Order } from '../../core/models';
import { OrderViewComponent } from '../../shared/order-view.component';
import { StatusLabelPipe } from '../../shared/pipes';

const REASONS = ['Size does not fit', 'Colour looks different', 'Quality not as expected', 'Received a damaged item', 'Received the wrong item', 'Changed my mind'];

@Component({
  selector: 'k-order-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormsModule, DatePipe, OrderViewComponent, StatusLabelPipe],
  template: `
    <a routerLink="/account/orders" class="small">← All orders</a>
    @if (order(); as o) {
      <div class="mt-2"><k-order-view [order]="o" /></div>

      <div class="k-card p-3 mt-3">
        <h2 class="h5">Returns &amp; exchanges</h2>
        @for (r of o.returns; track r.id) {
          <p class="mb-1">{{ r.type === 'EXCHANGE' ? 'Exchange' : 'Return' }} requested {{ r.createdAt | date: 'd MMM' }}: {{ r.reason }}
            · <span [class]="'k-status k-status-' + r.status">{{ r.status | statusLabel }}</span></p>
        }
        @if (o.canRequestReturn) {
          @if (!showForm()) {
            <p class="small k-muted">You can request a return or exchange within 7 days of delivery.</p>
            <button type="button" class="btn btn-outline-primary" (click)="showForm.set(true)">Request return or exchange</button>
          } @else {
            <form (ngSubmit)="submit()">
              <fieldset class="mb-3">
                <legend class="form-label">What would you like?</legend>
                <label class="me-3"><input type="radio" name="type" value="EXCHANGE" [(ngModel)]="type" /> Exchange (different size)</label>
                <label><input type="radio" name="type" value="RETURN" [(ngModel)]="type" /> Return for refund</label>
              </fieldset>
              <label class="form-label" for="rr-reason">Reason</label>
              <select id="rr-reason" class="form-select mb-3" [(ngModel)]="reason" name="reason" required>
                @for (r of reasons; track r) { <option [value]="r">{{ r }}</option> }
              </select>
              <label class="form-label" for="rr-details">Details <span class="k-muted fw-normal">(which item, size you need…)</span></label>
              <textarea id="rr-details" class="form-control mb-3" rows="3" [(ngModel)]="details" name="details"></textarea>
              <label class="form-label" for="rr-photo">Photos <span class="k-muted fw-normal">(helpful for damaged items)</span></label>
              <input id="rr-photo" type="file" class="form-control mb-2" accept="image/jpeg,image/png,image/webp" (change)="upload($event)" [disabled]="photos().length >= 4" />
              <div class="d-flex gap-2 mb-3">@for (p of photos(); track p) { <img [src]="p" alt="Uploaded photo" style="width:64px;height:64px;object-fit:cover;border-radius:4px" /> }</div>
              @if (formError()) { <p class="text-danger small" role="alert">{{ formError() }}</p> }
              <button type="submit" class="btn btn-primary" [disabled]="busy()">Submit request</button>
              <button type="button" class="btn btn-link" (click)="showForm.set(false)">Cancel</button>
            </form>
          }
        } @else if (!o.returns.length) {
          <p class="small k-muted mb-0">{{ o.status === 'DELIVERED' ? 'The 7-day return window for this order has closed.' : 'Returns open once your order is delivered.' }}</p>
        }
      </div>
    } @else if (error()) {
      <p class="text-danger mt-3">{{ error() }}</p>
    } @else {
      <div class="k-skeleton mt-3" style="height:300px"></div>
    }
  `,
})
export class OrderDetailPage {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly orderNo = input.required<string>();
  readonly order = signal<Order | null>(null);
  readonly error = signal('');
  readonly showForm = signal(false);
  readonly photos = signal<string[]>([]);
  readonly busy = signal(false);
  readonly formError = signal('');
  readonly reasons = REASONS;
  type: 'RETURN' | 'EXCHANGE' = 'EXCHANGE';
  reason = REASONS[0];
  details = '';

  constructor() {
    effect(() => {
      const no = this.orderNo();
      untracked(() => void this.load(no));
    });
  }

  private async load(no: string) {
    try {
      this.order.set((await this.api.get<{ order: Order }>(`/orders/${no}`)).order);
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }

  async upload(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const { url } = await this.api.upload(file);
      this.photos.update((p) => [...p, url]);
    } catch (e) {
      this.formError.set(errorMessage(e));
    }
    input.value = '';
  }

  async submit() {
    this.busy.set(true);
    this.formError.set('');
    try {
      await this.api.post(`/orders/${this.orderNo()}/return`, { type: this.type, reason: this.reason, details: this.details, photos: this.photos() });
      this.toast.ok('Request received. We will reply within one working day.');
      this.showForm.set(false);
      await this.load(this.orderNo());
    } catch (e) {
      this.formError.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
