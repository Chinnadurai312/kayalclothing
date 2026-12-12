import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService, errorMessage } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { INDIAN_STATES, type Address, type PincodeInfo } from '../../core/models';

@Component({
  selector: 'k-addresses',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <div class="row g-3">
      @for (a of addresses(); track a.id) {
        <div class="col-md-6">
          <div class="k-card p-3 h-100">
            @if (a.isDefault) { <span class="k-badge k-badge-new mb-2">Default</span> }
            <address class="mb-2"><strong>{{ a.name }}</strong><br />{{ a.line1 }}@if (a.line2) {, {{ a.line2 }}}<br />{{ a.city }}, {{ a.state }} {{ a.pincode }}<br />📞 {{ a.phone }}</address>
            <div class="d-flex gap-3">
              @if (!a.isDefault) { <button type="button" class="btn btn-link btn-sm p-0" (click)="makeDefault(a)">Make default</button> }
              <button type="button" class="btn btn-link btn-sm p-0 text-danger" (click)="remove(a)">Delete</button>
            </div>
          </div>
        </div>
      }
      <div class="col-md-6">
        @if (!adding()) {
          <button type="button" class="k-card p-3 w-100 h-100 text-center border-2" style="border-style:dashed;min-height:140px" (click)="adding.set(true)">+ Add a new address</button>
        } @else {
          <form class="k-card p-3" [formGroup]="form" (ngSubmit)="save()">
            <div class="row g-2">
              <div class="col-12"><label class="form-label" for="ad-name">Full name</label><input id="ad-name" class="form-control" formControlName="name" autocomplete="name" /></div>
              <div class="col-6"><label class="form-label" for="ad-phone">Phone</label><input id="ad-phone" class="form-control" formControlName="phone" inputmode="numeric" maxlength="10" /></div>
              <div class="col-6"><label class="form-label" for="ad-pin">Pincode</label><input id="ad-pin" class="form-control" formControlName="pincode" inputmode="numeric" maxlength="6" (input)="lookup()" /></div>
              <div class="col-12"><label class="form-label" for="ad-l1">House, building, street</label><input id="ad-l1" class="form-control" formControlName="line1" /></div>
              <div class="col-12"><label class="form-label" for="ad-l2">Area / locality</label><input id="ad-l2" class="form-control" formControlName="line2" /></div>
              <div class="col-6"><label class="form-label" for="ad-city">City</label><input id="ad-city" class="form-control" formControlName="city" /></div>
              <div class="col-6"><label class="form-label" for="ad-state">State</label>
                <select id="ad-state" class="form-select" formControlName="state"><option value="">Select</option>@for (s of states; track s) { <option [value]="s">{{ s }}</option> }</select></div>
            </div>
            @if (error()) { <p class="text-danger small mt-2" role="alert">{{ error() }}</p> }
            <div class="mt-3 d-flex gap-2"><button type="submit" class="btn btn-primary" [disabled]="form.invalid">Save address</button><button type="button" class="btn btn-link" (click)="adding.set(false)">Cancel</button></div>
          </form>
        }
      </div>
    </div>
  `,
})
export class AddressesPage {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly states = INDIAN_STATES;
  readonly addresses = signal<Address[]>([]);
  readonly adding = signal(false);
  readonly error = signal('');
  readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    pincode: ['', [Validators.required, Validators.pattern(/^[1-9]\d{5}$/)]],
    line1: ['', Validators.required],
    line2: [''],
    city: ['', Validators.required],
    state: ['', Validators.required],
  });

  constructor() {
    void this.load();
  }

  async load() {
    this.addresses.set((await this.api.get<{ addresses: Address[] }>('/addresses')).addresses);
  }

  async lookup() {
    const pin = this.form.controls.pincode.value;
    if (!/^[1-9]\d{5}$/.test(pin)) return;
    try {
      const info = await this.api.get<PincodeInfo>(`/pincode/${pin}`);
      if (info.city) this.form.controls.city.setValue(info.city);
      if (info.state) this.form.controls.state.setValue(INDIAN_STATES.find((s) => s.toLowerCase() === info.state!.toLowerCase()) ?? info.state);
    } catch {
      /* customer can type it */
    }
  }

  async save() {
    this.error.set('');
    try {
      const v = this.form.getRawValue();
      await this.api.post('/addresses', { ...v, line2: v.line2 || null });
      this.form.reset();
      this.adding.set(false);
      this.toast.ok('Address saved');
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }

  async makeDefault(a: Address) {
    await this.api.patch(`/addresses/${a.id}`, {});
    await this.load();
  }

  async remove(a: Address) {
    if (!confirm('Delete this address?')) return;
    await this.api.delete(`/addresses/${a.id}`);
    await this.load();
  }
}
