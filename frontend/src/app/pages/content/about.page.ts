import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/seo.service';
import { WaveDividerComponent } from '../../shared/wave-divider.component';

@Component({
  selector: 'k-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, WaveDividerComponent],
  styles: `
    img { width: 100%; aspect-ratio: 4/3; object-fit: cover; border-radius: var(--k-radius); }
    .value { text-align: center; padding: 1rem; }
    .value strong { display: block; font-family: var(--k-font-display); font-size: 1.4rem; margin-bottom: .25rem; }
  `,
  template: `
    <header class="k-page-head">
      <div class="container" style="max-width:760px">
        <div class="k-eyebrow">About Kayal</div>
        <h1>Grace that flows</h1>
        <p class="fs-5 k-muted mb-0">Homegrown in Tamil Nadu. Made for women who want comfort and tradition in the same outfit.</p>
      </div>
    </header>
    <div class="container py-5">
      <div class="row g-5 align-items-center mb-5">
        <div class="col-md-6"><img src="/api/img/tile?c=%230F5257&l=Our%20beginnings" alt="" loading="lazy" /></div>
        <div class="col-md-6">
          <h2>How it began</h2>
          <p>Kayal started in 2023 at a dining table in Coimbatore. Two sisters, tired of choosing between clothes that looked festive and clothes they could actually breathe in, began sketching the kurtas they wished they could buy.</p>
          <p>The first twenty pieces were sewn on a borrowed machine and sold to friends. Within a year, word of mouth had carried them to customers in every corner of India.</p>
          <p class="mb-0">We named ourselves after the <em>kayal</em> (கயல்), the carp fish of Tamil poetry. It stands for graceful, watchful eyes, and the calm backwaters where it swims. It is how we want our clothes to feel: easy, flowing and made with attention.</p>
        </div>
      </div>
      <k-wave />
      <div class="row g-5 align-items-center my-5 flex-md-row-reverse">
        <div class="col-md-6"><img src="/api/img/tile?c=%23C9A227&l=Our%20craftspeople" alt="" loading="lazy" /></div>
        <div class="col-md-6">
          <h2>The people behind every piece</h2>
          <p>We work with handloom weavers in Kanchipuram and Chanderi clusters, block printers in Rajasthan, and a small network of partner tailors across Tamil Nadu, most of them women working from their own units.</p>
          <p class="mb-0">We pay fairly and on time, plan orders so work is steady through the year, and keep our runs small so nothing goes to waste.</p>
        </div>
      </div>
      <div class="row g-3 text-center my-5">
        <div class="col-md-4 value"><strong>Comfort first</strong>Breathable fabrics, honest fits and real pockets wherever we can.</div>
        <div class="col-md-4 value"><strong>Checked by hand</strong>Every piece is inspected for finish, colour-fastness and fit before dispatch.</div>
        <div class="col-md-4 value"><strong>Made to last</strong>Small batches and good fabric, so your favourites stay favourites.</div>
      </div>
      <div class="text-center"><a routerLink="/collections/all" class="btn btn-primary btn-lg">Shop the collection</a></div>
    </div>
  `,
})
export class AboutPage {
  constructor() {
    inject(SeoService).set({ title: 'About us', description: 'Kayal Clothing is a homegrown women\'s ethnic wear brand from Coimbatore, Tamil Nadu, working with weavers and tailors across India.', path: '/about' });
  }
}
