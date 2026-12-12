import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SeoService } from '../../core/seo.service';
import { SizeChartComponent } from '../../shared/size-chart-modal.component';

@Component({
  selector: 'k-size-guide',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SizeChartComponent],
  template: `
    <header class="k-page-head"><div class="container"><h1>Size guide</h1><p class="k-muted mb-0">Find your fit in a minute.</p></div></header>
    <div class="container py-5" style="max-width:960px">
      <div class="k-card p-4"><k-size-chart /></div>
      <div class="row g-4 mt-2">
        <div class="col-md-6"><h2 class="h4">Fit tips</h2>
          <ul><li>Our kurtas have about 2 inches of ease at the bust, so they are not skin-tight.</li><li>Between sizes? Choose the larger size; side seams can be taken in.</li><li>Plus-size styles (XL–6XL) are cut with extra room at the bust and hip.</li></ul></div>
        <div class="col-md-6"><h2 class="h4">Still unsure?</h2><p>Send us your measurements on WhatsApp and we'll suggest a size. Exchanges for size are free once per order.</p></div>
      </div>
    </div>
  `,
})
export class SizeGuidePage {
  constructor() {
    inject(SeoService).set({ title: 'Size guide', description: 'Kayal Clothing size chart in inches and centimetres, with tips on how to measure.', path: '/size-guide' });
  }
}
