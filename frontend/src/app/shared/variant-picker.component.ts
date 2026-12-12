import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { SIZES, type ProductCard, type VariantRef } from '../core/models';
import { SizeChartModalComponent } from './size-chart-modal.component';

/** Colour swatches + size chips with stock warnings. Used by the product page and quick view. */
@Component({
  selector: 'k-variant-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (product().colours.length > 1 || showSingleColour()) {
      <fieldset class="mb-3">
        <legend class="form-label mb-2">Colour: <span class="fw-normal">{{ colour() }}</span></legend>
        <div class="d-flex gap-2 flex-wrap">
          @for (c of product().colours; track c.name) {
            <button type="button" class="k-swatch" [class.selected]="c.name === colour()" [class.unavailable]="!c.inStock"
              [style.background]="c.hex" [attr.aria-label]="c.name + (c.inStock ? '' : ' (sold out)')" [attr.aria-pressed]="c.name === colour()"
              (click)="pickColour(c.name)"></button>
          }
        </div>
      </fieldset>
    }
    <fieldset>
      <legend class="form-label mb-2 d-flex justify-content-between align-items-center w-100 fs-6">
        <span>Size @if (size()) {<span class="fw-normal">: {{ size() }}</span>}</span>
        <button type="button" class="btn btn-link btn-sm p-0" (click)="openChart()">Size chart</button>
      </legend>
      <div class="d-flex gap-2 flex-wrap" role="group" aria-label="Choose a size">
        @for (v of sizesForColour(); track v.id) {
          <button type="button" class="k-size" [class.selected]="v.size === size()" [disabled]="v.stock === 0"
            [attr.aria-pressed]="v.size === size()" [attr.aria-label]="v.size + (v.stock === 0 ? ', sold out' : v.stock <= 3 ? ', only ' + v.stock + ' left' : '')"
            (click)="size.set(v.size)">{{ v.size }}</button>
        }
      </div>
      @if (selected(); as v) {
        @if (v.stock > 0 && v.stock <= 3) {
          <p class="small mt-2 mb-0" style="color:#8a4b00" role="status">Hurry, only {{ v.stock }} left in {{ v.size }}.</p>
        }
      }
      @if (allSoldOut()) {
        <p class="small mt-2 mb-0 text-danger">This colour is sold out in every size.</p>
      }
    </fieldset>
  `,
})
export class VariantPickerComponent {
  private dialog = inject(MatDialog);
  readonly product = input.required<ProductCard>();
  readonly showSingleColour = input(true);
  readonly colour = model<string>('');
  readonly size = model<string>('');

  readonly sizesForColour = computed(() =>
    this.product()
      .variants.filter((v) => v.colour === this.colour())
      .sort((a, b) => SIZES.indexOf(a.size) - SIZES.indexOf(b.size)),
  );
  readonly selected = computed<VariantRef | undefined>(() => this.sizesForColour().find((v) => v.size === this.size()));
  readonly allSoldOut = computed(() => this.sizesForColour().every((v) => v.stock === 0));

  constructor() {
    // Default to the first in-stock colour.
    effect(() => {
      const p = this.product();
      if (!this.colour() || !p.colours.some((c) => c.name === this.colour())) {
        this.colour.set((p.colours.find((c) => c.inStock) ?? p.colours[0])?.name ?? '');
      }
    });
  }

  pickColour(name: string) {
    this.colour.set(name);
    // Keep the size if it exists in the new colour.
    const v = this.sizesForColour().find((x) => x.size === this.size());
    if (!v || v.stock === 0) this.size.set('');
  }

  openChart() {
    this.dialog.open(SizeChartModalComponent, { width: '760px', maxWidth: '95vw', autoFocus: 'dialog' });
  }
}
