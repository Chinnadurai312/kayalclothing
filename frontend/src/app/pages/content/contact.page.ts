import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer } from '@angular/platform-browser';
import { ApiService, errorMessage } from '../../core/api.service';
import { SiteService } from '../../core/site.service';
import { SeoService } from '../../core/seo.service';

@Component({
  selector: 'k-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    @let c = site.data()?.contact;
    <header class="k-page-head"><div class="container"><h1>Contact us</h1><p class="k-muted mb-0">We usually reply within one working day.</p></div></header>
    <div class="container py-5">
      <div class="row g-4">
        <div class="col-lg-5">
          <div class="k-card p-4 h-100">
            <h2 class="h4">Reach us</h2>
            <p class="mb-2">💬 <a [href]="site.whatsappLink('Vanakkam Kayal!')" target="_blank" rel="noopener">Chat on WhatsApp</a></p>
            <p class="mb-2">📞 <a [href]="'tel:' + (c?.phone ?? '').replaceAll(' ', '')">{{ c?.phone }}</a></p>
            <p class="mb-2">✉️ <a [href]="'mailto:' + c?.email">{{ c?.email }}</a></p>
            <p class="mb-2">🕘 {{ c?.hours }}</p>
            <address class="mb-3">📍 {{ c?.address }}</address>
            @if (mapUrl()) {
              <iframe [src]="mapUrl()" title="Map showing the Kayal Clothing studio" width="100%" height="220" style="border:0;border-radius:4px" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
            }
          </div>
        </div>
        <div class="col-lg-7">
          <div class="k-card p-4">
            <h2 class="h4">Send a message</h2>
            @if (sent()) {
              <p class="fs-5" role="status">{{ sent() }}</p>
            } @else {
              <form (ngSubmit)="submit()">
                <div class="row g-3">
                  <div class="col-sm-6"><label class="form-label" for="c-name">Name</label><input id="c-name" class="form-control" [(ngModel)]="name" name="name" required autocomplete="name" /></div>
                  <div class="col-sm-6"><label class="form-label" for="c-email">Email</label><input id="c-email" class="form-control" type="email" [(ngModel)]="email" name="email" required autocomplete="email" /></div>
                  <div class="col-sm-6"><label class="form-label" for="c-phone">Phone <span class="k-muted fw-normal">(optional)</span></label><input id="c-phone" class="form-control" [(ngModel)]="phone" name="phone" inputmode="numeric" autocomplete="tel" /></div>
                  <div class="col-12"><label class="form-label" for="c-msg">Message</label><textarea id="c-msg" class="form-control" rows="5" [(ngModel)]="message" name="message" required></textarea></div>
                </div>
                @if (error()) { <p class="text-danger small mt-2" role="alert">{{ error() }}</p> }
                <button type="submit" class="btn btn-primary mt-3" [disabled]="busy()">Send message</button>
              </form>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ContactPage {
  private api = inject(ApiService);
  private sanitizer = inject(DomSanitizer);
  readonly site = inject(SiteService);
  readonly mapUrl = computed(() => {
    const addr = this.site.data()?.contact.address;
    return addr ? this.sanitizer.bypassSecurityTrustResourceUrl(`https://maps.google.com/maps?q=${encodeURIComponent(addr)}&output=embed`) : null;
  });
  name = '';
  email = '';
  phone = '';
  message = '';
  readonly busy = signal(false);
  readonly error = signal('');
  readonly sent = signal('');

  constructor() {
    inject(SeoService).set({ title: 'Contact us', description: 'Get in touch with Kayal Clothing on WhatsApp, phone or email.', path: '/contact' });
  }

  async submit() {
    this.busy.set(true);
    this.error.set('');
    try {
      const r = await this.api.post<{ message: string }>('/contact', { name: this.name, email: this.email, phone: this.phone, message: this.message });
      this.sent.set(r.message);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
