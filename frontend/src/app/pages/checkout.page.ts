import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { ApiService, errorMessage } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { SeoService } from '../core/seo.service';
import { SiteService } from '../core/site.service';
import { AnalyticsService } from '../core/analytics.service';
import { RazorpayService } from '../core/razorpay.service';
import { INDIAN_STATES, type Address, type PincodeInfo, type PlaceOrderResponse } from '../core/models';
import { InrPipe } from '../shared/pipes';
import { OrderSummaryComponent } from '../shared/order-summary.component';
import { MockPaymentDialogComponent } from './mock-payment.dialog';

const PHONE = /^[6-9]\d{9}$/;
const PIN = /^[1-9]\d{5}$/;

@Component({
  selector: 'k-checkout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, DatePipe, InrPipe, OrderSummaryComponent],
  styles: `
    .step { background: #fff; border: 1px solid var(--k-sand); border-radius: var(--k-radius); padding: 1.25rem; margin-bottom: 1rem; }
    .step h2 { font-size: 1.35rem; display: flex; align-items: center; gap: .6rem; margin-bottom: 1rem; }
    .num { width: 28px; height: 28px; border-radius: 50%; background: var(--k-teal); color: #fff; font-family: var(--k-font-body); font-size: .85rem; display: inline-flex; align-items: center; justify-content: center; }
    .addr { border: 1px solid var(--k-sand); border-radius: 4px; padding: .75rem; cursor: pointer; display: block; }
    .addr:has(input:checked), .pay:has(input:checked) { border-color: var(--k-teal); background: var(--k-teal-tint); }
    .pay { border: 1px solid var(--k-sand); border-radius: 4px; padding: .9rem; display: flex; gap: .75rem; align-items: flex-start; cursor: pointer; }
    .pay.disabled { opacity: .55; cursor: not-allowed; }
    input[type=radio] { accent-color: var(--k-teal); margin-top: .3rem; }
    .item { display: flex; gap: .6rem; align-items: center; font-size: .9rem; padding: .35rem 0; }
    .item img { width: 44px; height: 58px; object-fit: cover; border-radius: 3px; }
  `,
  template: `
    <div class="container py-4">
      <nav aria-label="Breadcrumb" class="small mb-2"><a routerLink="/cart">Bag</a> / <span aria-current="page">Checkout</span></nav>
      <h1 class="mb-3">Checkout</h1>

      @if (cart.isEmpty() && !placing()) {
        <div class="text-center py-5"><p class="fs-5">Your bag is empty.</p><a routerLink="/collections/all" class="btn btn-primary">Shop now</a></div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="placeOrder()" novalidate>
          <div class="row g-4">
            <div class="col-lg-7">
              <!-- 1. Contact -->
              <section class="step" aria-labelledby="s1">
                <h2 id="s1"><span class="num" aria-hidden="true">1</span>Contact</h2>
                @if (!auth.isLoggedIn()) { <p class="small">Have an account? <a routerLink="/login" [queryParams]="{ returnUrl: '/checkout' }">Log in</a> for faster checkout. Or continue as a guest.</p> }
                <div class="row g-3">
                  <div class="col-sm-6">
                    <label class="form-label" for="email">Email</label>
                    <input id="email" class="form-control" type="email" autocomplete="email" formControlName="email" [class.is-invalid]="bad('email')" />
                    @if (bad('email')) { <div class="invalid-feedback">Enter a valid email for your order updates.</div> }
                  </div>
                  <div class="col-sm-6">
                    <label class="form-label" for="phone">Mobile number</label>
                    <div class="input-group"><span class="input-group-text">+91</span>
                      <input id="phone" class="form-control" type="tel" inputmode="numeric" maxlength="10" autocomplete="tel-national" formControlName="phone" [class.is-invalid]="bad('phone')" />
                    </div>
                    @if (bad('phone')) { <div class="invalid-feedback">Enter a 10-digit mobile number.</div> }
                  </div>
                </div>
              </section>

              <!-- 2. Address -->
              <section class="step" aria-labelledby="s2">
                <h2 id="s2"><span class="num" aria-hidden="true">2</span>Delivery address</h2>
                @if (saved().length) {
                  <div class="d-grid gap-2 mb-3" role="radiogroup" aria-label="Saved addresses">
                    @for (a of saved(); track a.id) {
                      <label class="addr">
                        <input type="radio" name="savedAddr" class="me-2" [checked]="chosenId() === a.id" (change)="useSaved(a)" />
                        <strong>{{ a.name }}</strong> · {{ a.phone }}<br />
                        <span class="small">{{ a.line1 }}{{ a.line2 ? ', ' + a.line2 : '' }}, {{ a.city }}, {{ a.state }} {{ a.pincode }}</span>
                      </label>
                    }
                    <label class="addr"><input type="radio" name="savedAddr" class="me-2" [checked]="chosenId() === 'new'" (change)="useNew()" /> Use a new address</label>
                  </div>
                }
                @if (!saved().length || chosenId() === 'new') {
                  <div class="row g-3" formGroupName="address">
                    <div class="col-sm-6">
                      <label class="form-label" for="a-name">Full name</label>
                      <input id="a-name" class="form-control" autocomplete="name" formControlName="name" [class.is-invalid]="bad('address.name')" />
                    </div>
                    <div class="col-sm-6">
                      <label class="form-label" for="a-phone">Phone for delivery</label>
                      <input id="a-phone" class="form-control" type="tel" inputmode="numeric" maxlength="10" formControlName="phone" [class.is-invalid]="bad('address.phone')" />
                    </div>
                    <div class="col-sm-4">
                      <label class="form-label" for="a-pin">Pincode</label>
                      <input id="a-pin" class="form-control" inputmode="numeric" maxlength="6" autocomplete="postal-code" formControlName="pincode" (input)="onPincode()" [class.is-invalid]="bad('address.pincode') || pinError()" />
                      @if (pinError()) { <div class="invalid-feedback">{{ pinError() }}</div> }
                    </div>
                    <div class="col-sm-4">
                      <label class="form-label" for="a-city">City / District</label>
                      <input id="a-city" class="form-control" autocomplete="address-level2" formControlName="city" [class.is-invalid]="bad('address.city')" />
                    </div>
                    <div class="col-sm-4">
                      <label class="form-label" for="a-state">State</label>
                      <select id="a-state" class="form-select" autocomplete="address-level1" formControlName="state" [class.is-invalid]="bad('address.state')">
                        <option value="">Select</option>
                        @for (s of states; track s) { <option [value]="s">{{ s }}</option> }
                      </select>
                    </div>
                    <div class="col-12">
                      <label class="form-label" for="a-l1">House / flat no., building, street</label>
                      <input id="a-l1" class="form-control" autocomplete="address-line1" formControlName="line1" [class.is-invalid]="bad('address.line1')" />
                    </div>
                    <div class="col-sm-6">
                      <label class="form-label" for="a-l2">Area / locality <span class="k-muted fw-normal">(optional)</span></label>
                      <input id="a-l2" class="form-control" autocomplete="address-line2" formControlName="line2" />
                    </div>
                    <div class="col-sm-6">
                      <label class="form-label" for="a-lm">Landmark <span class="k-muted fw-normal">(optional)</span></label>
                      <input id="a-lm" class="form-control" formControlName="landmark" />
                    </div>
                    @if (auth.isLoggedIn()) {
                      <div class="col-12"><label class="small"><input type="checkbox" formControlName="saveAddress" class="me-1" /> Save this address to my account</label></div>
                    }
                  </div>
                }
              </section>

              <!-- 3. Delivery -->
              <section class="step" aria-labelledby="s3">
                <h2 id="s3"><span class="num" aria-hidden="true">3</span>Delivery</h2>
                <div aria-live="polite">
                  @if (pinInfo(); as info) {
                    @if (info.serviceable) {
                      <p class="mb-0">🚚 Standard delivery to {{ info.city ?? info.state }}: arrives <strong>{{ info.estimatedFrom | date: 'EEE d MMM' }} – {{ info.estimatedTo | date: 'EEE d MMM' }}</strong>
                        · {{ (cart.totals()?.shipping ?? 0) ? (cart.totals()!.shipping | inr) : 'FREE' }}</p>
                    } @else {
                      <p class="mb-0 text-danger">Sorry, we don't deliver to {{ info.pincode }} yet.</p>
                    }
                  } @else {
                    <p class="mb-0 k-muted">Enter your pincode to see the delivery date.</p>
                  }
                </div>
              </section>

              <!-- 4. Payment -->
              <section class="step" aria-labelledby="s4">
                <h2 id="s4"><span class="num" aria-hidden="true">4</span>Payment</h2>
                <div class="d-grid gap-2" role="radiogroup" aria-label="Payment method">
                  <label class="pay">
                    <input type="radio" formControlName="paymentMethod" value="RAZORPAY" />
                    <span><strong>Pay online</strong><br /><span class="small k-muted">UPI, debit/credit cards, net banking and wallets via Razorpay</span></span>
                  </label>
                  <label class="pay" [class.disabled]="!codAllowed()">
                    <input type="radio" formControlName="paymentMethod" value="COD" [attr.disabled]="codAllowed() ? null : true" />
                    <span><strong>Cash on Delivery</strong> <span class="small">(+{{ codFee() | inr }})</span><br />
                      <span class="small k-muted">{{ codAllowed() ? 'Pay in cash or UPI when your order arrives' : codReason() }}</span></span>
                  </label>
                </div>
              </section>
            </div>

            <!-- Summary -->
            <div class="col-lg-5">
              <div class="step" style="position:sticky;top:calc(var(--k-header-h) + 1rem)">
                <h2 class="h4">Order summary</h2>
                @for (l of cart.priced()?.lines ?? []; track l.variantId) {
                  <div class="item"><img [src]="l.image" alt="" /><span class="flex-fill">{{ l.title }}<br /><span class="k-muted small">{{ l.colour }} / {{ l.size }} × {{ l.qty }}</span></span><span>{{ l.lineTotal | inr }}</span></div>
                }
                <hr />
                <k-order-summary [totals]="cart.totals()" />
                @if (submitError()) { <p class="text-danger mt-2" role="alert">{{ submitError() }}</p> }
                <button type="submit" class="btn btn-primary w-100 mt-3 py-2 fs-6" [disabled]="placing() || cart.loading()">
                  {{ placing() ? 'Placing order…' : (form.value.paymentMethod === 'COD' ? 'Place order' : 'Pay ' + ((cart.totals()?.total ?? 0) | inr)) }}
                </button>
                <p class="small k-muted text-center mt-2 mb-0">🔒 We never store your card details.</p>
              </div>
            </div>
          </div>
        </form>
      }
    </div>
  `,
})
export class CheckoutPage {
  private fb = inject(NonNullableFormBuilder);
  private api = inject(ApiService);
  private router = inject(Router);
  private dialog = inject(MatDialog);
  private razorpay = inject(RazorpayService);
  private analytics = inject(AnalyticsService);
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  readonly states = INDIAN_STATES;

  readonly form = this.fb.group({
    email: [this.auth.user()?.email ?? '', [Validators.required, Validators.email]],
    phone: [this.auth.user()?.phone ?? '', [Validators.required, Validators.pattern(PHONE)]],
    address: this.fb.group({
      name: [this.auth.user()?.name ?? '', [Validators.required, Validators.minLength(2)]],
      phone: ['', [Validators.required, Validators.pattern(PHONE)]],
      pincode: [localStorage.getItem('kayal.pincode') ?? '', [Validators.required, Validators.pattern(PIN)]],
      city: ['', Validators.required],
      state: ['', Validators.required],
      line1: ['', [Validators.required, Validators.minLength(3)]],
      line2: [''],
      landmark: [''],
      saveAddress: [true],
    }),
    paymentMethod: ['RAZORPAY' as 'RAZORPAY' | 'COD'],
  });

  readonly saved = signal<Address[]>([]);
  readonly chosenId = signal<string>('new');
  readonly pinInfo = signal<PincodeInfo | null>(null);
  readonly pinError = signal('');
  readonly placing = signal(false);
  readonly submitError = signal('');
  private site = inject(SiteService);
  readonly codFee = computed(() => this.site.data()?.rules.codFee ?? 49);
  readonly codAllowed = computed(() => this.cart.totals()?.codAllowed ?? true);
  readonly codReason = computed(() => this.cart.totals()?.codReason ?? '');

  constructor() {
    inject(SeoService).set({ title: 'Checkout', noindex: true });
    // Keep the delivery phone in step with the contact phone until the shopper changes it.
    this.form.controls.phone.valueChanges.subscribe((v) => {
      const ap = this.form.controls.address.controls.phone;
      if (!ap.dirty) ap.setValue(v);
    });
    this.form.controls.address.controls.phone.setValue(this.form.controls.phone.value);
    this.form.controls.paymentMethod.valueChanges.subscribe(() => void this.reprice());
    void this.init();
  }

  private async init() {
    await this.cart.refresh();
    const lines = this.cart.priced()?.lines ?? [];
    this.analytics.beginCheckout(this.cart.totals()?.total ?? 0, lines.map((l) => ({ slug: l.productSlug, title: l.title, price: l.price, qty: l.qty })));
    if (this.auth.isLoggedIn()) {
      try {
        const { addresses } = await this.api.get<{ addresses: Address[] }>('/addresses');
        this.saved.set(addresses);
        const def = addresses.find((a) => a.isDefault) ?? addresses[0];
        if (def) this.useSaved(def);
      } catch {
        /* ignore */
      }
    }
    if (PIN.test(this.form.controls.address.controls.pincode.value)) await this.lookupPin(false);
  }

  useSaved(a: Address) {
    this.chosenId.set(a.id!);
    this.form.controls.address.patchValue({ ...a, line2: a.line2 ?? '', landmark: a.landmark ?? '', saveAddress: false });
    void this.lookupPin(false);
  }

  useNew() {
    this.chosenId.set('new');
    this.form.controls.address.reset({ name: this.auth.user()?.name ?? '', phone: this.form.controls.phone.value, pincode: '', city: '', state: '', line1: '', line2: '', landmark: '', saveAddress: true });
    this.pinInfo.set(null);
  }

  onPincode() {
    const pin = this.form.controls.address.controls.pincode.value;
    this.pinError.set('');
    if (PIN.test(pin)) void this.lookupPin(true);
    else this.pinInfo.set(null);
  }

  private async lookupPin(fill: boolean) {
    const ctrl = this.form.controls.address.controls;
    const pin = ctrl.pincode.value;
    try {
      const info = await this.api.get<PincodeInfo>(`/pincode/${pin}`);
      this.pinInfo.set(info);
      if (!info.serviceable) this.pinError.set('We do not deliver to this pincode yet.');
      if (fill && info.serviceable) {
        if (info.city) ctrl.city.setValue(info.city);
        if (info.state) ctrl.state.setValue(INDIAN_STATES.find((s) => s.toLowerCase() === info.state!.toLowerCase()) ?? info.state);
      }
      localStorage.setItem('kayal.pincode', pin);
      await this.reprice();
    } catch (e) {
      this.pinError.set(errorMessage(e));
    }
  }

  private async reprice() {
    await this.cart.refresh({
      pincode: this.form.controls.address.controls.pincode.value,
      paymentMethod: this.form.controls.paymentMethod.value,
      email: this.form.controls.email.value,
      phone: this.form.controls.phone.value,
    });
    // If COD became unavailable, switch back to online payment.
    if (this.form.controls.paymentMethod.value === 'COD' && !this.codAllowed()) {
      this.form.controls.paymentMethod.setValue('RAZORPAY');
    }
  }

  bad(path: string) {
    const c = this.form.get(path);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  async placeOrder() {
    this.submitError.set('');
    if (this.form.invalid || this.pinError()) {
      this.form.markAllAsTouched();
      this.submitError.set('Please check the highlighted fields.');
      document.querySelector('.is-invalid')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const v = this.form.getRawValue();
    const { saveAddress, ...address } = v.address;
    this.placing.set(true);
    try {
      const res = await this.api.post<PlaceOrderResponse>('/orders', {
        email: v.email,
        phone: v.phone,
        address: { ...address, line2: address.line2 || null, landmark: address.landmark || null },
        saveAddress: this.chosenId() === 'new' && saveAddress,
        lines: this.cart.lines(),
        couponCode: this.cart.couponCode(),
        paymentMethod: v.paymentMethod,
      });
      localStorage.setItem(`kayal.order.${res.orderNo}`, res.accessKey);
      const paid = await this.collectPayment(res, v);
      if (!paid) {
        this.submitError.set('Payment was not completed. Your order was cancelled and nothing was charged. You can try again.');
        await this.cart.refresh();
        return;
      }
      const lines = this.cart.priced()?.lines ?? [];
      this.analytics.purchase(res.orderNo, this.cart.totals()?.total ?? 0, lines.map((l) => ({ slug: l.productSlug, title: l.title, price: l.price, qty: l.qty })));
      this.cart.clear();
      await this.router.navigate(['/order', res.orderNo], { queryParams: { key: res.accessKey } });
    } catch (e) {
      this.submitError.set(errorMessage(e));
      await this.cart.refresh();
    } finally {
      this.placing.set(false);
    }
  }

  /** Returns true once the order is paid (or is COD). */
  private async collectPayment(res: PlaceOrderResponse, v: { email: string; phone: string; address: { name: string } }): Promise<boolean> {
    const p = res.payment;
    if (p.method === 'COD') return true;
    if (p.mock) {
      const outcome = await firstValueFrom(this.dialog.open(MockPaymentDialogComponent, { data: { amount: p.amount, orderNo: res.orderNo }, disableClose: true, width: '420px' }).afterClosed());
      if (outcome === 'success' || outcome === 'failure') {
        const r = await this.api.post<{ paymentStatus: string }>('/payments/mock', { orderNo: res.orderNo, key: res.accessKey, outcome });
        return r.paymentStatus === 'PAID';
      }
      await this.api.post('/payments/cancel', { orderNo: res.orderNo, key: res.accessKey });
      return false;
    }
    const result = await this.razorpay.pay({ keyId: p.keyId, razorpayOrderId: p.razorpayOrderId, amount: p.amount, currency: p.currency, orderNo: res.orderNo, prefill: { name: v.address.name, email: v.email, contact: v.phone } });
    if (!result) {
      await this.api.post('/payments/cancel', { orderNo: res.orderNo, key: res.accessKey });
      return false;
    }
    await this.api.post('/payments/razorpay/verify', { orderNo: res.orderNo, key: res.accessKey, ...result });
    return true;
  }
}
