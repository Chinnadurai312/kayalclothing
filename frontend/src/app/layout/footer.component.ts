import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SiteService } from '../core/site.service';
import { ApiService, errorMessage } from '../core/api.service';
import { WaveDividerComponent } from '../shared/wave-divider.component';

@Component({
  selector: 'k-newsletter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  styles: `
    :host { display: block; background: var(--k-teal); color: #fff; }
    h2 { color: #fff; }
    .form-control { border: 0; }
  `,
  template: `
    <section class="k-section-sm" aria-labelledby="nl-h">
      <div class="container" style="max-width:720px">
        <div class="text-center">
          <h2 id="nl-h" class="mb-1">Join the Kayal circle</h2>
          <p class="mb-3" style="opacity:.9">Get <strong>10% off your first order</strong>, plus early access to new drops.</p>
        </div>
        @if (done()) {
          <p class="text-center fs-5 mb-0" role="status">{{ done() }}</p>
        } @else {
          <form class="d-flex gap-2 flex-column flex-sm-row" (ngSubmit)="submit()">
            <label for="nl-email" class="visually-hidden">Email address</label>
            <input id="nl-email" type="email" class="form-control" placeholder="Your email address" autocomplete="email" required [(ngModel)]="email" name="email" />
            <button type="submit" class="btn btn-gold px-4" [disabled]="busy()">Subscribe</button>
          </form>
          @if (error()) { <p class="mt-2 mb-0 small" role="alert" style="color:#ffd9dc">{{ error() }}</p> }
        }
      </div>
    </section>
  `,
})
export class NewsletterComponent {
  private api = inject(ApiService);
  email = '';
  readonly busy = signal(false);
  readonly done = signal('');
  readonly error = signal('');

  async submit() {
    this.busy.set(true);
    this.error.set('');
    try {
      const r = await this.api.post<{ message: string }>('/newsletter', { email: this.email });
      this.done.set(r.message);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}

@Component({
  selector: 'k-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, WaveDividerComponent],
  styles: `
    footer { background: #1d2b2c; color: #d9d3c7; font-size: .9rem; }
    h2 { color: #fff; font-family: var(--k-font-body); font-size: .8rem; letter-spacing: .2em; text-transform: uppercase; font-weight: 700; margin-bottom: .9rem; }
    a { color: #d9d3c7; text-decoration: none; }
    a:hover { color: #fff; text-decoration: underline; }
    ul { list-style: none; padding: 0; margin: 0; }
    li { padding: .2rem 0; }
    .logo { font-family: var(--k-font-display); font-size: 1.8rem; letter-spacing: .45em; color: #fff; }
    .pay { display: inline-block; border: 1px solid #4a5a5b; border-radius: 3px; padding: .15rem .45rem; font-size: .72rem; font-weight: 700; color: #fff; }
    .social a { display: inline-flex; width: 36px; height: 36px; border: 1px solid #4a5a5b; border-radius: 50%; align-items: center; justify-content: center; }
    .bottom { border-top: 1px solid #344546; }
  `,
  template: `
    @let c = site.data()?.contact;
    <footer>
      <k-wave style="color:#c9a227" />
      <div class="container py-5">
        <div class="row g-4">
          <div class="col-lg-4">
            <div class="logo">KAYAL</div>
            <p class="mt-2">Grace that flows. Homegrown women's ethnic wear, designed in Coimbatore and loved across India.</p>
            <div class="social d-flex gap-2" aria-label="Social media">
              <a [href]="c?.instagram" target="_blank" rel="noopener" aria-label="Instagram">IG</a>
              <a [href]="c?.facebook" target="_blank" rel="noopener" aria-label="Facebook">f</a>
              <a [href]="c?.youtube" target="_blank" rel="noopener" aria-label="YouTube">▶</a>
              <a [href]="'https://wa.me/' + (c?.whatsapp ?? '')" target="_blank" rel="noopener" aria-label="WhatsApp">✆</a>
            </div>
          </div>
          <nav class="col-6 col-lg-2" aria-labelledby="f-shop">
            <h2 id="f-shop">Shop</h2>
            <ul>
              <li><a routerLink="/collections/new-arrivals">New Arrivals</a></li>
              @for (col of site.navCollections(); track col.slug) { <li><a [routerLink]="['/collections', col.slug]">{{ col.title }}</a></li> }
              <li><a routerLink="/collections/sale">Sale</a></li>
            </ul>
          </nav>
          <nav class="col-6 col-lg-2" aria-labelledby="f-help">
            <h2 id="f-help">Help</h2>
            <ul>
              <li><a routerLink="/track-order">Track Order</a></li>
              <li><a routerLink="/shipping">Shipping</a></li>
              <li><a routerLink="/returns">Returns &amp; Exchange</a></li>
              <li><a routerLink="/size-guide">Size Guide</a></li>
              <li><a routerLink="/faq">FAQ</a></li>
              <li><a routerLink="/contact">Contact Us</a></li>
            </ul>
          </nav>
          <div class="col-lg-4">
            <h2>Get in touch</h2>
            <address class="mb-2">{{ c?.address }}</address>
            <p class="mb-1"><a [href]="'tel:' + (c?.phone ?? '').replace(' ', '')">{{ c?.phone }}</a></p>
            <p class="mb-1"><a [href]="'mailto:' + c?.email">{{ c?.email }}</a></p>
            <p class="small">{{ c?.hours }}</p>
            <h2 class="mt-3">We accept</h2>
            <div class="d-flex flex-wrap gap-2" aria-label="Payment methods">
              @for (p of payments; track p) { <span class="pay">{{ p }}</span> }
            </div>
          </div>
        </div>
      </div>
      <div class="bottom">
        <div class="container py-3 d-flex flex-wrap justify-content-between gap-2 small">
          <span>© {{ year }} Kayal Clothing. Made with care in Tamil Nadu.</span>
          <span class="d-flex gap-3"><a routerLink="/privacy">Privacy</a><a routerLink="/terms">Terms</a><a routerLink="/returns">Refund policy</a></span>
        </div>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  readonly site = inject(SiteService);
  readonly year = new Date().getFullYear();
  readonly payments = ['UPI', 'VISA', 'Mastercard', 'RuPay', 'Net banking', 'COD'];
}

@Component({
  selector: 'k-whatsapp-fab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    a { position: fixed; right: 18px; bottom: 18px; z-index: 1020; width: 54px; height: 54px; border-radius: 50%; background: #1f8f4e; color: #fff; display: flex; align-items: center; justify-content: center; box-shadow: var(--k-shadow-lg); transition: transform .2s; }
    a:hover { transform: scale(1.06); }
    :host-context(.has-sticky-bar) a { bottom: 84px; }
    svg { width: 28px; height: 28px; }
  `,
  template: `
    <a [href]="site.whatsappLink('Vanakkam Kayal! I have a question.')" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg>
    </a>
  `,
})
export class WhatsappFabComponent {
  readonly site = inject(SiteService);
}
