import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Backwater wave line used between sections. Decorative only. */
@Component({
  selector: 'k-wave',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg class="k-wave" viewBox="0 0 1200 18" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 9 Q 50 0 100 9 T 200 9 T 300 9 T 400 9 T 500 9 T 600 9 T 700 9 T 800 9 T 900 9 T 1000 9 T 1100 9 T 1200 9"
        fill="none" stroke="currentColor" stroke-width="1.5" />
    </svg>
  `,
  host: { style: 'display:block' },
})
export class WaveDividerComponent {}
