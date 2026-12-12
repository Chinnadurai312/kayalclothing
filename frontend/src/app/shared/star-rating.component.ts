import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'k-stars',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="k-stars" [attr.aria-label]="label()" role="img">
      <span aria-hidden="true">{{ stars() }}</span>
    </span>
    @if (count() !== null) {
      <span class="k-muted small ms-1">({{ count() }})</span>
    }
  `,
})
export class StarRatingComponent {
  readonly value = input(0);
  readonly count = input<number | null>(null);
  readonly stars = computed(() => {
    const n = Math.round(this.value());
    return '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n));
  });
  readonly label = computed(() => `Rated ${this.value().toFixed(1)} out of 5` + (this.count() !== null ? ` from ${this.count()} reviews` : ''));
}
