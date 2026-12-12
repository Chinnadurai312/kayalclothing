import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/api.service';
import { SeoService } from '../core/seo.service';

/** Phone OTP login (default) plus email/password login and sign-up. */
@Component({
  selector: 'k-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, MatTabsModule],
  template: `
    <div class="container py-5" style="max-width:460px">
      <div class="text-center mb-3">
        <div class="k-eyebrow">Vanakkam</div>
        <h1>{{ admin() ? 'Admin login' : 'Log in or sign up' }}</h1>
      </div>
      <div class="k-card p-4">
        <mat-tab-group [selectedIndex]="admin() ? 1 : 0" mat-stretch-tabs animationDuration="150ms">
          <mat-tab label="Mobile OTP">
            <form class="pt-3" (ngSubmit)="otpStep() === 'phone' ? sendOtp() : verifyOtp()">
              @if (otpStep() === 'phone') {
                <label class="form-label" for="otp-phone">Mobile number</label>
                <div class="input-group mb-3"><span class="input-group-text">+91</span>
                  <input id="otp-phone" class="form-control" type="tel" inputmode="numeric" maxlength="10" autocomplete="tel-national" [(ngModel)]="phone" name="phone" required />
                </div>
                <button type="submit" class="btn btn-primary w-100" [disabled]="busy()">Send OTP</button>
                <p class="small k-muted mt-2 mb-0">New here? We'll create your account automatically.</p>
              } @else {
                <p class="small">We sent a 6-digit code to +91 {{ phone }}. <button type="button" class="btn btn-link btn-sm p-0" (click)="otpStep.set('phone')">Change</button></p>
                @if (devCode()) { <p class="small" style="background:#fff3d6;padding:.4rem .6rem;border-radius:4px">Development mode: your code is <strong>{{ devCode() }}</strong></p> }
                <label class="form-label" for="otp-code">Enter OTP</label>
                <input id="otp-code" class="form-control mb-3 text-center fs-4" style="letter-spacing:.5em" inputmode="numeric" maxlength="6" autocomplete="one-time-code" [(ngModel)]="code" name="code" required />
                <label class="form-label" for="otp-name">Your name <span class="k-muted fw-normal">(for new accounts)</span></label>
                <input id="otp-name" class="form-control mb-3" autocomplete="name" [(ngModel)]="name" name="name" />
                <button type="submit" class="btn btn-primary w-100" [disabled]="busy()">Verify &amp; continue</button>
                <button type="button" class="btn btn-link btn-sm w-100 mt-1" (click)="sendOtp()" [disabled]="busy()">Resend code</button>
              }
            </form>
          </mat-tab>
          <mat-tab label="Email">
            <form class="pt-3" (ngSubmit)="mode() === 'login' ? emailLogin() : register()">
              @if (mode() === 'register') {
                <label class="form-label" for="r-name">Full name</label>
                <input id="r-name" class="form-control mb-3" autocomplete="name" [(ngModel)]="name" name="rname" required />
              }
              <label class="form-label" for="e-email">Email</label>
              <input id="e-email" class="form-control mb-3" type="email" autocomplete="email" [(ngModel)]="email" name="email" required />
              <label class="form-label" for="e-pass">Password</label>
              <input id="e-pass" class="form-control mb-3" type="password" [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" [(ngModel)]="password" name="password" required minlength="8" />
              <button type="submit" class="btn btn-primary w-100" [disabled]="busy()">{{ mode() === 'login' ? 'Log in' : 'Create account' }}</button>
              <p class="small text-center mt-2 mb-0">
                @if (mode() === 'login') { New to Kayal? <button type="button" class="btn btn-link btn-sm p-0" (click)="mode.set('register')">Create an account</button> }
                @else { Already have an account? <button type="button" class="btn btn-link btn-sm p-0" (click)="mode.set('login')">Log in</button> }
              </p>
            </form>
          </mat-tab>
        </mat-tab-group>
        @if (error()) { <p class="text-danger small mt-3 mb-0" role="alert">{{ error() }}</p> }
      </div>
      <p class="text-center small k-muted mt-3">By continuing you agree to our <a routerLink="/terms">Terms</a> and <a routerLink="/privacy">Privacy policy</a>.</p>
    </div>
  `,
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly returnUrl = input<string>('');
  readonly admin = input<string>('');

  readonly otpStep = signal<'phone' | 'code'>('phone');
  readonly mode = signal<'login' | 'register'>('login');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly devCode = signal('');
  phone = '';
  code = '';
  name = '';
  email = '';
  password = '';

  constructor() {
    inject(SeoService).set({ title: 'Log in', noindex: true });
  }

  private async run(fn: () => Promise<void>) {
    this.busy.set(true);
    this.error.set('');
    try {
      await fn();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }

  sendOtp() {
    return this.run(async () => {
      if (!/^[6-9]\d{9}$/.test(this.phone)) throw new Error('Enter a 10-digit mobile number.');
      const res = await this.auth.requestOtp(this.phone);
      this.devCode.set(res.devCode ?? '');
      this.otpStep.set('code');
    });
  }

  verifyOtp() {
    return this.run(async () => {
      await this.auth.verifyOtp(this.phone, this.code, this.name || undefined);
      this.done();
    });
  }

  emailLogin() {
    return this.run(async () => {
      await this.auth.login(this.email, this.password);
      this.done();
    });
  }

  register() {
    return this.run(async () => {
      await this.auth.register(this.name, this.email, this.password);
      this.done();
    });
  }

  private done() {
    const fallback = this.auth.isAdmin() ? '/admin' : '/account';
    const target = this.returnUrl() && this.returnUrl().startsWith('/') && !this.returnUrl().startsWith('//') ? this.returnUrl() : fallback;
    void this.router.navigateByUrl(target);
  }
}
