import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'k-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <form class="k-card p-4" style="max-width:520px" [formGroup]="form" (ngSubmit)="save()">
      <label class="form-label" for="p-name">Name</label>
      <input id="p-name" class="form-control mb-3" formControlName="name" autocomplete="name" />
      <label class="form-label" for="p-email">Email</label>
      <input id="p-email" class="form-control mb-3" type="email" formControlName="email" autocomplete="email" />
      <label class="form-label" for="p-phone">Mobile number</label>
      <input id="p-phone" class="form-control mb-3" formControlName="phone" inputmode="numeric" maxlength="10" autocomplete="tel-national" />
      @if (error()) { <p class="text-danger small" role="alert">{{ error() }}</p> }
      <button type="submit" class="btn btn-primary" [disabled]="form.invalid || busy()">Save changes</button>
    </form>
  `,
})
export class ProfilePage {
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly form = inject(NonNullableFormBuilder).group({
    name: [this.auth.user()?.name ?? '', [Validators.required, Validators.minLength(2)]],
    email: [this.auth.user()?.email ?? '', Validators.email],
    phone: [this.auth.user()?.phone ?? '', Validators.pattern(/^[6-9]\d{9}$/)],
  });

  async save() {
    this.busy.set(true);
    this.error.set('');
    const v = this.form.getRawValue();
    try {
      await this.auth.updateProfile({ name: v.name, ...(v.email ? { email: v.email } : {}), ...(v.phone ? { phone: v.phone } : {}) });
      this.toast.ok('Profile updated');
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
