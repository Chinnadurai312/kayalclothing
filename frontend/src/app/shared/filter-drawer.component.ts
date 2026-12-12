import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatSliderModule } from '@angular/material/slider';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import type { Facets } from '../core/models';
import { InrPipe } from './pipes';

export interface Filters {
  availability?: 'in' | 'out';
  minPrice?: number;
  maxPrice?: number;
  sizes: string[];
  colours: string[];
  fabrics: string[];
  occasions: string[];
  setTypes: string[];
  minDiscount?: number;
}

export const EMPTY_FILTERS: Filters = { sizes: [], colours: [], fabrics: [], occasions: [], setTypes: [] };

export function activeChips(f: Filters): { key: keyof Filters; value: string; label: string }[] {
  const chips: { key: keyof Filters; value: string; label: string }[] = [];
  if (f.availability) chips.push({ key: 'availability', value: f.availability, label: f.availability === 'in' ? 'In stock' : 'Out of stock' });
  if (f.minPrice != null || f.maxPrice != null) chips.push({ key: 'minPrice', value: '', label: `₹${f.minPrice ?? 0} – ₹${f.maxPrice ?? '∞'}` });
  for (const k of ['sizes', 'colours', 'fabrics', 'occasions', 'setTypes'] as const) for (const v of f[k]) chips.push({ key: k, value: v, label: v });
  if (f.minDiscount) chips.push({ key: 'minDiscount', value: String(f.minDiscount), label: `${f.minDiscount}% off or more` });
  return chips;
}

export function removeChip(f: Filters, key: keyof Filters, value: string): Filters {
  const next = { ...f };
  if (key === 'minPrice' || key === 'maxPrice') {
    delete next.minPrice;
    delete next.maxPrice;
  } else if (key === 'availability' || key === 'minDiscount') {
    delete next[key];
  } else {
    next[key] = (f[key] as string[]).filter((v) => v !== value);
  }
  return next;
}

/** The filter controls. Shown in the sidebar on desktop and inside a bottom sheet on mobile. */
@Component({
  selector: 'k-filter-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatSliderModule, InrPipe],
  styles: `
    details { border-bottom: 1px solid var(--k-sand); padding: .75rem 0; }
    summary { font-weight: 700; cursor: pointer; list-style: none; display: flex; justify-content: space-between; }
    summary::-webkit-details-marker { display: none; }
    summary::after { content: '+'; color: var(--k-muted); }
    details[open] summary::after { content: '−'; }
    .opt { display: flex; align-items: center; gap: .5rem; padding: .2rem 0; cursor: pointer; font-size: .92rem; }
    .opt input { accent-color: var(--k-teal); width: 16px; height: 16px; }
    .count { color: var(--k-muted); font-size: .8rem; margin-left: auto; }
    mat-slider { display: block; width: auto; }
  `,
  template: `
    @let f = facets();
    <div role="group" aria-label="Filters">
      <details open>
        <summary>Availability</summary>
        <div class="pt-2">
          <label class="opt"><input type="radio" name="avail" [checked]="value().availability === 'in'" (change)="set({ availability: 'in' })" /> In stock <span class="count">{{ f.availability.in }}</span></label>
          <label class="opt"><input type="radio" name="avail" [checked]="value().availability === 'out'" (change)="set({ availability: 'out' })" /> Out of stock <span class="count">{{ f.availability.out }}</span></label>
          <label class="opt"><input type="radio" name="avail" [checked]="!value().availability" (change)="set({ availability: undefined })" /> All</label>
        </div>
      </details>

      @if (f.price.max > f.price.min) {
        <details open>
          <summary>Price</summary>
          <div class="pt-2">
            <mat-slider [min]="f.price.min" [max]="f.price.max" [step]="100" discrete [displayWith]="fmt">
              <input matSliderStartThumb [value]="value().minPrice ?? f.price.min" (valueChange)="priceDraft.set([$event, priceDraft()[1]])" (dragEnd)="commitPrice()" (change)="commitPrice()" aria-label="Minimum price" />
              <input matSliderEndThumb [value]="value().maxPrice ?? f.price.max" (valueChange)="priceDraft.set([priceDraft()[0], $event])" (dragEnd)="commitPrice()" (change)="commitPrice()" aria-label="Maximum price" />
            </mat-slider>
            <div class="d-flex justify-content-between small k-muted">
              <span>{{ (value().minPrice ?? f.price.min) | inr }}</span><span>{{ (value().maxPrice ?? f.price.max) | inr }}</span>
            </div>
          </div>
        </details>
      }

      <details open>
        <summary>Size</summary>
        <div class="pt-2 d-flex flex-wrap gap-2">
          @for (s of f.sizes; track s) {
            <button type="button" class="k-size" style="min-width:44px;height:36px" [class.selected]="value().sizes.includes(s)" [attr.aria-pressed]="value().sizes.includes(s)" (click)="toggle('sizes', s)">{{ s }}</button>
          }
        </div>
      </details>

      <details open>
        <summary>Colour</summary>
        <div class="pt-2 d-flex flex-wrap gap-2">
          @for (c of f.colours; track c.value) {
            <button type="button" class="k-swatch" [class.selected]="value().colours.includes(c.value)" [style.background]="c.hex"
              [attr.aria-label]="c.value + ' (' + c.count + ')'" [attr.aria-pressed]="value().colours.includes(c.value)" [title]="c.value" (click)="toggle('colours', c.value)"></button>
          }
        </div>
      </details>

      @for (group of groups; track group.key) {
        <details [open]="group.open">
          <summary>{{ group.label }}</summary>
          <div class="pt-2">
            @for (o of f[group.key]; track o.value) {
              <label class="opt"><input type="checkbox" [checked]="has(group.key, o.value)" (change)="toggle(group.key, o.value)" /> {{ o.value }} <span class="count">{{ o.count }}</span></label>
            }
          </div>
        </details>
      }

      <details>
        <summary>Discount</summary>
        <div class="pt-2">
          @for (d of [10, 20, 30]; track d) {
            <label class="opt"><input type="radio" name="disc" [checked]="value().minDiscount === d" (change)="set({ minDiscount: d })" /> {{ d }}% off or more</label>
          }
          <label class="opt"><input type="radio" name="disc" [checked]="!value().minDiscount" (change)="set({ minDiscount: undefined })" /> Any</label>
        </div>
      </details>
    </div>
  `,
})
export class FilterPanelComponent {
  readonly facets = input.required<Facets>();
  readonly value = input.required<Filters>();
  readonly changed = output<Filters>();

  readonly priceDraft = signal<[number, number]>([0, 0]);
  readonly groups = [
    { key: 'fabrics' as const, label: 'Fabric', open: true },
    { key: 'occasions' as const, label: 'Occasion', open: false },
    { key: 'setTypes' as const, label: 'Set type', open: false },
  ];
  readonly fmt = (v: number) => '₹' + v.toLocaleString('en-IN');

  constructor() {
    queueMicrotask(() => {
      const f = this.facets();
      this.priceDraft.set([this.value().minPrice ?? f.price.min, this.value().maxPrice ?? f.price.max]);
    });
  }

  has(key: 'fabrics' | 'occasions' | 'setTypes', v: string) {
    return this.value()[key].includes(v);
  }

  toggle(key: 'sizes' | 'colours' | 'fabrics' | 'occasions' | 'setTypes', v: string) {
    const list = this.value()[key];
    this.set({ [key]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v] });
  }

  set(patch: Partial<Filters>) {
    this.changed.emit({ ...this.value(), ...patch });
  }

  commitPrice() {
    const [min, max] = this.priceDraft();
    const f = this.facets().price;
    this.set({ minPrice: min > f.min ? min : undefined, maxPrice: max < f.max ? max : undefined });
  }
}

/** Mobile bottom-sheet wrapper around the filter panel. */
@Component({
  selector: 'k-filter-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FilterPanelComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-2">
      <h2 class="h4 m-0">Filters</h2>
      <button type="button" class="btn-icon" (click)="ref.dismiss()" aria-label="Close filters">✕</button>
    </div>
    <div style="max-height:65vh;overflow-y:auto">
      <k-filter-panel [facets]="data.facets()" [value]="current()" (changed)="update($event)" />
    </div>
    <div class="d-flex gap-2 pt-3 border-top mt-2">
      <button type="button" class="btn btn-outline-primary flex-fill" (click)="clear()">Clear all</button>
      <button type="button" class="btn btn-primary flex-fill" (click)="ref.dismiss()">Show {{ data.total() }} results</button>
    </div>
  `,
})
export class FilterDrawerComponent {
  readonly data = inject<{ facets: () => Facets; value: () => Filters; total: () => number; apply: (f: Filters) => void }>(MAT_BOTTOM_SHEET_DATA);
  readonly ref = inject(MatBottomSheetRef<FilterDrawerComponent>);
  readonly current = computed(() => this.data.value());

  update(f: Filters) {
    this.data.apply(f);
  }
  clear() {
    this.data.apply({ ...EMPTY_FILTERS });
  }
}
