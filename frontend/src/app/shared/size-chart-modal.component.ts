import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';

// Body measurements in inches. Our kurtas add about 2" ease on bust and waist.
const CHART = [
  { size: 'XS', bust: 32, waist: 26, hip: 35, length: 44 },
  { size: 'S', bust: 34, waist: 28, hip: 37, length: 44 },
  { size: 'M', bust: 36, waist: 30, hip: 39, length: 45 },
  { size: 'L', bust: 38, waist: 32, hip: 41, length: 45 },
  { size: 'XL', bust: 40, waist: 34, hip: 43, length: 46 },
  { size: 'XXL', bust: 42, waist: 36, hip: 45, length: 46 },
  { size: '3XL', bust: 44, waist: 38, hip: 47, length: 46 },
  { size: '4XL', bust: 46, waist: 40, hip: 49, length: 47 },
  { size: '5XL', bust: 48, waist: 42, hip: 51, length: 47 },
  { size: '6XL', bust: 50, waist: 44, hip: 53, length: 47 },
];

/** Size chart in inches or cm, with a how-to-measure illustration. Also used on the Size Guide page. */
@Component({
  selector: 'k-size-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
      <p class="k-muted mb-0 small">Body measurements. Between two sizes? Choose the larger one.</p>
      <div class="btn-group btn-group-sm" role="group" aria-label="Units">
        <button type="button" class="btn" [class.btn-primary]="unit() === 'in'" [class.btn-outline-primary]="unit() !== 'in'" (click)="unit.set('in')" [attr.aria-pressed]="unit() === 'in'">Inches</button>
        <button type="button" class="btn" [class.btn-primary]="unit() === 'cm'" [class.btn-outline-primary]="unit() !== 'cm'" (click)="unit.set('cm')" [attr.aria-pressed]="unit() === 'cm'">cm</button>
      </div>
    </div>
    <div class="row g-4 align-items-start">
      <div class="col-md-7">
        <div class="table-responsive">
          <table class="k-table">
            <caption class="visually-hidden">Size chart in {{ unit() === 'in' ? 'inches' : 'centimetres' }}</caption>
            <thead><tr><th scope="col">Size</th><th scope="col">Bust</th><th scope="col">Waist</th><th scope="col">Hip</th><th scope="col">Kurta length</th></tr></thead>
            <tbody>
              @for (row of chart; track row.size) {
                <tr>
                  <th scope="row">{{ row.size }}</th>
                  <td>{{ conv(row.bust) }}</td><td>{{ conv(row.waist) }}</td><td>{{ conv(row.hip) }}</td><td>{{ conv(row.length) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
      <div class="col-md-5">
        <h3 class="h5">How to measure</h3>
        <svg viewBox="0 0 200 260" role="img" aria-labelledby="measure-title" class="w-100" style="max-width:220px">
          <title id="measure-title">Where to measure bust, waist and hip</title>
          <path d="M70 30 Q100 50 130 30 L150 60 L140 130 Q150 170 160 240 L40 240 Q50 170 60 130 L50 60 Z" fill="#e3efee" stroke="#0F5257" stroke-width="2"/>
          <line x1="48" y1="80" x2="152" y2="80" stroke="#B23A48" stroke-width="2" stroke-dasharray="4 3"/>
          <line x1="58" y1="128" x2="142" y2="128" stroke="#B23A48" stroke-width="2" stroke-dasharray="4 3"/>
          <line x1="50" y1="170" x2="150" y2="170" stroke="#B23A48" stroke-width="2" stroke-dasharray="4 3"/>
          <text x="156" y="84" font-size="11" fill="#2B2B2B">1 Bust</text>
          <text x="146" y="132" font-size="11" fill="#2B2B2B">2 Waist</text>
          <text x="154" y="174" font-size="11" fill="#2B2B2B">3 Hip</text>
        </svg>
        <ol class="small ps-3 mt-2 mb-0">
          <li><strong>Bust:</strong> around the fullest part of the chest, tape level.</li>
          <li><strong>Waist:</strong> around the narrowest part, above the navel.</li>
          <li><strong>Hip:</strong> around the fullest part of the hips.</li>
        </ol>
      </div>
    </div>
  `,
})
export class SizeChartComponent {
  readonly unit = signal<'in' | 'cm'>('in');
  readonly chart = CHART;
  conv(v: number) {
    return this.unit() === 'in' ? v : Math.round(v * 2.54);
  }
}

@Component({
  selector: 'k-size-chart-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, SizeChartComponent],
  template: `
    <div class="d-flex align-items-center justify-content-between px-4 pt-3">
      <h2 mat-dialog-title class="m-0 p-0">Size chart</h2>
      <button type="button" class="btn-icon" mat-dialog-close aria-label="Close size chart">✕</button>
    </div>
    <mat-dialog-content><k-size-chart /></mat-dialog-content>
  `,
})
export class SizeChartModalComponent {}
