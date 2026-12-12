import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { SiteService } from '../core/site.service';
import type { Order } from '../core/models';
import { InrPipe } from '../shared/pipes';

/**
 * Printable tax invoice and shipping label. "Print / Save as PDF" uses the
 * browser's print dialog, so no PDF library is needed.
 */
@Component({
  selector: 'k-order-print',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, InrPipe],
  styles: `
    .sheet { background: #fff; max-width: 800px; margin: 0 auto; padding: 2rem; border: 1px solid var(--k-sand); color: #000; }
    .label { max-width: 420px; border: 2px dashed #000; }
    table { width: 100%; border-collapse: collapse; font-size: .9rem; }
    th, td { border: 1px solid #ccc; padding: .4rem; text-align: left; }
    .r { text-align: right; }
    .brand { font-family: var(--k-font-display); font-size: 1.8rem; letter-spacing: .4em; color: var(--k-teal); }
    @media print { .sheet { border: 0; padding: 0; } .label { border: 2px dashed #000; padding: 1rem; } }
  `,
  template: `
    <div class="no-print d-flex gap-2 mb-3">
      <a [routerLink]="['/admin/orders', id()]" class="btn btn-sm btn-link">← Back to order</a>
      <button type="button" class="btn btn-sm btn-primary" (click)="print()">Print / Save as PDF</button>
    </div>
    @if (order(); as o) {
      @if (doc() === 'label') {
        <div class="sheet label">
          <div class="d-flex justify-content-between"><strong>{{ o.paymentMethod === 'COD' ? 'COD: COLLECT ' + (o.total | inr) : 'PREPAID' }}</strong><span>{{ o.courier ?? '' }}</span></div>
          <div class="fs-4 fw-bold my-2" style="letter-spacing:.1em">{{ o.awb ?? 'AWB: ____________' }}</div>
          <hr />
          <div class="small">SHIP TO</div>
          <div class="fs-5 fw-bold">{{ o.shipName }}</div>
          <div>{{ o.line1 }}@if (o.line2) {, {{ o.line2 }}}</div>
          @if (o.landmark) { <div>Near {{ o.landmark }}</div> }
          <div>{{ o.city }}, {{ o.state }}</div>
          <div class="fs-3 fw-bold">{{ o.pincode }}</div>
          <div>📞 {{ o.phone }}</div>
          <hr />
          <div class="small">FROM: Kayal Clothing, {{ site.data()?.contact?.address }} · {{ site.data()?.contact?.phone }}</div>
          <div class="small mt-1">Order {{ o.orderNo }} · {{ itemCount() }} item(s) · {{ o.createdAt | date: 'd MMM y' }}</div>
        </div>
      } @else {
        <div class="sheet">
          <div class="d-flex justify-content-between align-items-start mb-3">
            <div><div class="brand">KAYAL</div><div class="small">{{ site.data()?.contact?.address }}<br />GSTIN: 33XXXXXXXXXXXZX (set your GSTIN)</div></div>
            <div class="text-end"><h1 class="h4 mb-1" style="font-family:var(--k-font-body)">Tax Invoice</h1><div class="small">Invoice no: INV-{{ o.orderNo }}<br />Date: {{ o.createdAt | date: 'd MMM y' }}<br />Order: {{ o.orderNo }}</div></div>
          </div>
          <div class="row mb-3 small">
            <div class="col-6"><strong>Bill / ship to</strong><br />{{ o.shipName }}<br />{{ o.line1 }}@if (o.line2) {, {{ o.line2 }}}<br />{{ o.city }}, {{ o.state }} {{ o.pincode }}<br />{{ o.phone }} · {{ o.email }}</div>
            <div class="col-6 text-end"><strong>Payment</strong><br />{{ o.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online (Razorpay)' }}<br />Status: {{ o.paymentStatus }}<br />Place of supply: {{ o.state }}</div>
          </div>
          <table>
            <thead><tr><th>#</th><th>Item</th><th>SKU</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr></thead>
            <tbody>
              @for (i of o.items; track i.id; let n = $index) {
                <tr><td>{{ n + 1 }}</td><td>{{ i.title }} ({{ i.colour }}, {{ i.size }})<br /><span class="small">HSN 6204</span></td><td class="small">{{ i.sku }}</td><td class="r">{{ i.qty }}</td><td class="r">{{ i.price | inr }}</td><td class="r">{{ i.price * i.qty | inr }}</td></tr>
              }
            </tbody>
            <tfoot>
              <tr><td colspan="5" class="r">Subtotal</td><td class="r">{{ o.subtotal | inr }}</td></tr>
              @if (o.discount) { <tr><td colspan="5" class="r">Discount ({{ o.couponCode }})</td><td class="r">−{{ o.discount | inr }}</td></tr> }
              <tr><td colspan="5" class="r">Shipping</td><td class="r">{{ o.shipping | inr }}</td></tr>
              @if (o.codFee) { <tr><td colspan="5" class="r">COD fee</td><td class="r">{{ o.codFee | inr }}</td></tr> }
              <tr><td colspan="5" class="r"><strong>Total (incl. GST)</strong></td><td class="r"><strong>{{ o.total | inr }}</strong></td></tr>
              <tr><td colspan="5" class="r small">GST included ({{ o.state === 'Tamil Nadu' ? 'CGST + SGST' : 'IGST' }})</td><td class="r small">{{ o.gstIncluded | inr }}</td></tr>
            </tfoot>
          </table>
          <p class="small mt-3 mb-0">This is a computer-generated invoice. Thank you for shopping with Kayal Clothing.</p>
        </div>
      }
    }
  `,
})
export class OrderPrintPage {
  private api = inject(ApiService);
  readonly site = inject(SiteService);
  readonly id = input.required<string>();
  readonly doc = input<string>('invoice');
  readonly order = signal<Order | null>(null);
  readonly itemCount = computed(() => (this.order()?.items ?? []).reduce((n, i) => n + i.qty, 0));

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.api.get<{ order: Order }>(`/admin/orders/${id}`).then((r) => this.order.set(r.order)));
    });
  }

  print() {
    window.print();
  }
}
