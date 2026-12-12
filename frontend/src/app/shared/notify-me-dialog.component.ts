import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import type { ProductCard } from '../core/models';
import { ApiService, errorMessage } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

/** "Notify me" for sold-out sizes. */
@Component({
  selector: 'k-notify-me',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, FormsModule],
  template: `
    <h2 mat-dialog-title>Notify me when it's back</h2>
    <form (ngSubmit)="submit()">
      <mat-dialog-content>
        <p class="small k-muted">{{ data.product.title }}</p>
        <label class="form-label" for="nm-variant">Colour and size</label>
        <select id="nm-variant" class="form-select mb-3" [(ngModel)]="variantId" name="variant" required>
          @for (v of soldOut(); track v.id) { <option [value]="v.id">{{ v.colour }} / {{ v.size }}</option> }
        </select>
        <label class="form-label" for="nm-email">Email</label>
        <input id="nm-email" class="form-control" type="email" autocomplete="email" [(ngModel)]="email" name="email" required />
        @if (error()) { <p class="text-danger small mt-2" role="alert">{{ error() }}</p> }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button type="button" class="btn btn-link" mat-dialog-close>Cancel</button>
        <button type="submit" class="btn btn-primary" [disabled]="busy()">Notify me</button>
      </mat-dialog-actions>
    </form>
  `,
})
export class NotifyMeDialogComponent {
  readonly data = inject<{ product: ProductCard; variantId?: string }>(MAT_DIALOG_DATA);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private ref = inject(MatDialogRef<NotifyMeDialogComponent>);

  readonly soldOut = computed(() => this.data.product.variants.filter((v) => v.stock === 0));
  variantId = this.data.variantId ?? this.soldOut()[0]?.id ?? '';
  email = inject(AuthService).user()?.email ?? '';
  readonly busy = signal(false);
  readonly error = signal('');

  async submit() {
    this.busy.set(true);
    this.error.set('');
    try {
      const res = await this.api.post<{ message: string }>('/stock-alerts', { variantId: this.variantId, email: this.email });
      this.toast.ok(res.message);
      this.ref.close();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
