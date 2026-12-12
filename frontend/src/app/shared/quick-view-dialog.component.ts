import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import type { ProductCard } from '../core/models';
import { CartService } from '../core/cart.service';
import { InrPipe } from './pipes';
import { VariantPickerComponent } from './variant-picker.component';

export interface QuickViewData {
  slug: string;
  product: ProductCard;
  mode: 'add' | 'view';
}

/** Quick View (image + details) and Quick Add (size picker only) from a product card. */
@Component({
  selector: 'k-quick-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, RouterLink, InrPipe, VariantPickerComponent],
  template: `
    @let p = data.product;
    <div class="d-flex align-items-center justify-content-between px-4 pt-3">
      <h2 mat-dialog-title class="m-0 p-0 h4">{{ data.mode === 'add' ? 'Choose your size' : p.title }}</h2>
      <button type="button" class="btn-icon" mat-dialog-close aria-label="Close">✕</button>
    </div>
    <mat-dialog-content>
      <div class="row g-4">
        @if (data.mode === 'view') {
          <div class="col-md-6">
            <img [src]="image()?.url" [alt]="image()?.alt ?? p.title" class="w-100 rounded" style="aspect-ratio:3/4;object-fit:cover;background:#f3ece0" />
          </div>
        }
        <div [class]="data.mode === 'view' ? 'col-md-6' : 'col-12'">
          @if (data.mode === 'add') { <p class="fw-semibold mb-1">{{ p.title }}</p> }
          <p class="mb-3">
            <span class="k-price fs-5">{{ p.price | inr }}</span>
            @if (p.mrp > p.price) { <span class="k-mrp">{{ p.mrp | inr }}</span><span class="k-off">{{ p.discountPercent }}% off</span> }
            <br /><span class="small k-muted">Inclusive of all taxes</span>
          </p>
          @if (data.mode === 'view') {
            <p class="small k-muted mb-3">{{ p.fabric }} · {{ p.setType }} · {{ p.occasion }}</p>
          }
          <k-variant-picker [product]="p" [(colour)]="colour" [(size)]="size" />
          @if (error()) { <p class="text-danger small mt-2" role="alert">{{ error() }}</p> }
          <div class="d-grid gap-2 mt-4">
            <button type="button" class="btn btn-primary" (click)="add()" [disabled]="adding()">
              {{ adding() ? 'Adding…' : 'Add to bag' }}
            </button>
            @if (data.mode === 'view') {
              <a class="btn btn-link" [routerLink]="['/products', p.slug]" mat-dialog-close>View full details</a>
            }
          </div>
        </div>
      </div>
    </mat-dialog-content>
  `,
})
export class QuickViewDialogComponent {
  readonly data = inject<QuickViewData>(MAT_DIALOG_DATA);
  private ref = inject(MatDialogRef<QuickViewDialogComponent>);
  private cart = inject(CartService);

  readonly colour = signal('');
  readonly size = signal('');
  readonly adding = signal(false);
  readonly error = signal('');
  readonly image = computed(() => this.data.product.images.find((i) => i.colour === this.colour()) ?? this.data.product.images[0]);

  async add() {
    const v = this.data.product.variants.find((x) => x.colour === this.colour() && x.size === this.size());
    if (!v) {
      this.error.set('Please choose a size.');
      return;
    }
    this.adding.set(true);
    const p = this.data.product;
    await this.cart.add(v.id, 1, v.stock, { slug: p.slug, title: p.title, price: p.price });
    this.adding.set(false);
    this.ref.close(true);
  }
}
