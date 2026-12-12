import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private bar = inject(MatSnackBar);

  ok(message: string) {
    this.bar.open(message, 'OK', { duration: 3500, panelClass: 'k-snack-ok', politeness: 'polite' });
  }

  error(message: string) {
    this.bar.open(message, 'Close', { duration: 6000, panelClass: 'k-snack-error', politeness: 'assertive' });
  }
}
