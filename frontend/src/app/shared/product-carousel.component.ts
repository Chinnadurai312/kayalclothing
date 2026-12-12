import { ChangeDetectionStrategy, Component, ElementRef, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ProductCard } from '../core/models';
import { ProductCardComponent } from './product-card.component';

/** Swipeable row of product cards with arrow buttons on desktop. */
@Component({
  selector: 'k-product-carousel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProductCardComponent, RouterLink],
  styles: `
    .nav-btn { width: 38px; height: 38px; border: 1px solid var(--k-sand); background: #fff; }
  `,
  template: `
    <section [attr.aria-labelledby]="headingId">
      <div class="d-flex align-items-end justify-content-between mb-3 gap-2">
        <div>
          @if (eyebrow()) { <div class="k-eyebrow">{{ eyebrow() }}</div> }
          <h2 [id]="headingId" class="mb-0">{{ heading() }}</h2>
        </div>
        <div class="d-flex align-items-center gap-2">
          @if (viewAll()) { <a [routerLink]="viewAll()" class="fw-semibold me-2">View all</a> }
          <button type="button" class="btn-icon nav-btn d-none d-md-inline-flex" (click)="scroll(-1)" [attr.aria-label]="'Scroll ' + heading() + ' left'">‹</button>
          <button type="button" class="btn-icon nav-btn d-none d-md-inline-flex" (click)="scroll(1)" [attr.aria-label]="'Scroll ' + heading() + ' right'">›</button>
        </div>
      </div>
      <div class="k-carousel" #track role="list">
        @for (p of products(); track p.id) {
          <k-product-card role="listitem" [product]="p" />
        }
      </div>
    </section>
  `,
})
export class ProductCarouselComponent {
  private static next = 0;
  readonly heading = input.required<string>();
  readonly eyebrow = input('');
  readonly products = input.required<ProductCard[]>();
  readonly viewAll = input<string | null>(null);
  readonly headingId = `carousel-${ProductCarouselComponent.next++}`;
  private track = viewChild.required<ElementRef<HTMLElement>>('track');

  scroll(dir: number) {
    const el = this.track().nativeElement;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  }
}

@Component({
  selector: 'k-skeleton-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="k-grid" aria-busy="true" aria-label="Loading products">
      @for (i of items(); track i) {
        <div>
          <div class="k-skeleton" style="aspect-ratio:3/4"></div>
          <div class="k-skeleton mt-2" style="height:14px;width:80%"></div>
          <div class="k-skeleton mt-2" style="height:14px;width:40%"></div>
        </div>
      }
    </div>
  `,
})
export class SkeletonGridComponent {
  readonly count = input(8);
  items() {
    return Array.from({ length: this.count() }, (_, i) => i);
  }
}
