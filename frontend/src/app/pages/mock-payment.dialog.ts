import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { InrPipe } from '../shared/pipes';

/**
 * Development stand-in for Razorpay Checkout, shown only when the backend has no
 * Razorpay keys. Lets you test both payment outcomes without real money.
 */
@Component({
  selector: 'k-mock-payment',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, InrPipe],
  template: `
    <h2 mat-dialog-title>Test payment</h2>
    <mat-dialog-content>
      <p class="mb-1">Order <strong>{{ data.orderNo }}</strong></p>
      <p class="fs-4 fw-bold mb-2">{{ data.amount | inr }}</p>
      <p class="small k-muted mb-0">Razorpay keys are not configured, so this test window stands in for the real payment page. Add your keys to <code>backend/.env</code> to take real payments.</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end" class="gap-2">
      <button type="button" class="btn btn-link" [mat-dialog-close]="'cancel'">Cancel</button>
      <button type="button" class="btn btn-outline-danger" [mat-dialog-close]="'failure'">Simulate failure</button>
      <button type="button" class="btn btn-primary" [mat-dialog-close]="'success'">Pay {{ data.amount | inr }}</button>
    </mat-dialog-actions>
  `,
})
export class MockPaymentDialogComponent {
  readonly data = inject<{ amount: number; orderNo: string }>(MAT_DIALOG_DATA);
}
