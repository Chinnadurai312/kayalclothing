import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService, errorMessage } from '../core/api.service';
import { ToastService } from '../core/toast.service';

interface Coupon {
  id: string;
  code: string;
  description: string;
  type: 'PERCENT' | 'FLAT' | 'FREESHIP';
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  firstOrderOnly: boolean;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
  usageLimit: number | null;
  usedCount: number;
}

@Component({
  selector: 'k-coupons',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <h1 class="h2">Coupons</h1>
    <div class="row g-3">
      <div class="col-xl-8">
        <div class="table-responsive">
          <table class="k-table">
            <thead><tr><th>Code</th><th>Offer</th><th>Rules</th><th>Used</th><th>Status</th><th></th></tr></thead>
            <tbody>
              @for (c of rows(); track c.id) {
                <tr>
                  <td><strong>{{ c.code }}</strong><br /><span class="small k-muted">{{ c.description }}</span></td>
                  <td>{{ c.type === 'PERCENT' ? c.value + '%' : c.type === 'FLAT' ? '₹' + c.value : 'Free shipping' }}@if (c.maxDiscount) { <span class="small"> (max ₹{{ c.maxDiscount }})</span> }</td>
                  <td class="small">@if (c.minOrder) { Min ₹{{ c.minOrder }}<br /> }@if (c.firstOrderOnly) { First order only<br /> }@if (c.endsAt) { Ends {{ c.endsAt | date: 'd MMM y' }} }</td>
                  <td>{{ c.usedCount }}{{ c.usageLimit ? ' / ' + c.usageLimit : '' }}</td>
                  <td>{{ c.active ? 'Active' : 'Off' }}</td>
                  <td class="text-nowrap"><button type="button" class="btn btn-sm btn-link" (click)="edit(c)">Edit</button><button type="button" class="btn btn-sm btn-link text-danger" (click)="remove(c)">Delete</button></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
      <div class="col-xl-4">
        <form class="k-card p-3" [formGroup]="form" (ngSubmit)="save()">
          <h2 class="h5">{{ editingId() ? 'Edit coupon' : 'New coupon' }}</h2>
          <label class="form-label" for="cp-code">Code</label><input id="cp-code" class="form-control mb-2 text-uppercase" formControlName="code" />
          <label class="form-label" for="cp-desc">Description</label><input id="cp-desc" class="form-control mb-2" formControlName="description" />
          <div class="row g-2">
            <div class="col-6"><label class="form-label" for="cp-type">Type</label>
              <select id="cp-type" class="form-select" formControlName="type"><option value="PERCENT">Percent off</option><option value="FLAT">Flat ₹ off</option><option value="FREESHIP">Free shipping</option></select></div>
            <div class="col-6"><label class="form-label" for="cp-val">Value</label><input id="cp-val" type="number" min="0" class="form-control" formControlName="value" /></div>
            <div class="col-6"><label class="form-label" for="cp-min">Min order ₹</label><input id="cp-min" type="number" min="0" class="form-control" formControlName="minOrder" /></div>
            <div class="col-6"><label class="form-label" for="cp-max">Max discount ₹</label><input id="cp-max" type="number" min="0" class="form-control" formControlName="maxDiscount" /></div>
            <div class="col-6"><label class="form-label" for="cp-lim">Usage limit</label><input id="cp-lim" type="number" min="0" class="form-control" formControlName="usageLimit" /></div>
            <div class="col-6"><label class="form-label" for="cp-end">Ends on</label><input id="cp-end" type="date" class="form-control" formControlName="endsAt" /></div>
          </div>
          <label class="d-block mt-2"><input type="checkbox" formControlName="firstOrderOnly" /> First order only</label>
          <label class="d-block"><input type="checkbox" formControlName="active" /> Active</label>
          @if (error()) { <p class="text-danger small mt-2" role="alert">{{ error() }}</p> }
          <div class="mt-3 d-flex gap-2">
            <button type="submit" class="btn btn-primary">{{ editingId() ? 'Save' : 'Create coupon' }}</button>
            @if (editingId()) { <button type="button" class="btn btn-link" (click)="reset()">Cancel</button> }
          </div>
        </form>
      </div>
    </div>
  `,
})
export class CouponsPage {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly rows = signal<Coupon[]>([]);
  readonly editingId = signal<string | null>(null);
  readonly error = signal('');
  readonly form = inject(NonNullableFormBuilder).group({
    code: ['', Validators.required],
    description: [''],
    type: ['PERCENT' as Coupon['type']],
    value: [10],
    minOrder: [0],
    maxDiscount: [null as number | null],
    usageLimit: [null as number | null],
    endsAt: [''],
    firstOrderOnly: [false],
    active: [true],
  });

  constructor() {
    void this.load();
  }

  async load() {
    this.rows.set((await this.api.get<{ items: Coupon[] }>('/admin/content/coupons')).items);
  }

  edit(c: Coupon) {
    this.editingId.set(c.id);
    this.form.patchValue({ ...c, endsAt: c.endsAt ? c.endsAt.slice(0, 10) : '' });
  }

  reset() {
    this.editingId.set(null);
    this.form.reset();
  }

  async save() {
    this.error.set('');
    const v = this.form.getRawValue();
    const body = {
      ...v,
      value: Number(v.value) || 0,
      minOrder: Number(v.minOrder) || 0,
      maxDiscount: v.maxDiscount ? Number(v.maxDiscount) : null,
      usageLimit: v.usageLimit ? Number(v.usageLimit) : null,
      endsAt: v.endsAt ? `${v.endsAt}T23:59:59` : null,
    };
    try {
      if (this.editingId()) await this.api.put(`/admin/content/coupons/${this.editingId()}`, body);
      else await this.api.post('/admin/content/coupons', body);
      this.toast.ok('Coupon saved');
      this.reset();
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }

  async remove(c: Coupon) {
    if (!confirm(`Delete coupon ${c.code}?`)) return;
    await this.api.delete(`/admin/content/coupons/${c.id}`);
    await this.load();
  }
}
