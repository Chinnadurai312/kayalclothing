import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatExpansionModule } from '@angular/material/expansion';
import { SeoService } from '../../core/seo.service';

const FAQS = [
  { q: 'How long does delivery take?', a: 'Orders ship in 1–2 working days. Delivery takes 2–3 days within Tamil Nadu, 3–5 days in other southern states and 4–7 days elsewhere in India. Remote areas can take up to 10 days.' },
  { q: 'Is shipping free?', a: 'Yes, shipping is free on orders of ₹999 and above. Below that, a flat ₹79 shipping fee applies.' },
  { q: 'Do you offer Cash on Delivery?', a: 'Yes, on most pincodes, for orders up to ₹10,000. A ₹49 COD fee applies. You can check COD availability for your pincode on any product page.' },
  { q: 'How do I choose my size?', a: 'Each product page has a size chart in inches and centimetres. Measure your bust, waist and hip and compare. If you are between two sizes, pick the larger one. Our size guide page explains how to measure.' },
  { q: 'Can I exchange or return my order?', a: 'Yes. You can request an exchange or return within 7 days of delivery from your account, as long as the item is unused with tags attached. Exchanges for size are free once per order.' },
  { q: 'When will I get my refund?', a: 'Once we receive and check the returned item, refunds for online payments go back to the original method within 5–7 working days. COD orders are refunded by bank transfer or UPI.' },
  { q: 'Will the colour look exactly like the photos?', a: 'We photograph in natural light and colour-check every image, but screens vary. Handloom and block-printed fabrics can also have small, natural variations that make each piece unique.' },
  { q: 'How do I care for silk and Chanderi?', a: 'We recommend dry cleaning for silk, Banarasi, tissue and Chanderi. Store them folded in muslin, away from direct sunlight, and refold every few months.' },
  { q: 'Is it safe to pay online?', a: 'Yes. Payments are handled by Razorpay, a PCI-DSS compliant payment gateway. We never see or store your card details.' },
];

@Component({
  selector: 'k-faq',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatExpansionModule, RouterLink],
  template: `
    <header class="k-page-head"><div class="container"><h1>Frequently asked questions</h1></div></header>
    <div class="container py-5" style="max-width:820px">
      <mat-accordion>
        @for (f of faqs; track f.q) {
          <mat-expansion-panel>
            <mat-expansion-panel-header><mat-panel-title>{{ f.q }}</mat-panel-title></mat-expansion-panel-header>
            <p class="mb-0">{{ f.a }}</p>
          </mat-expansion-panel>
        }
      </mat-accordion>
      <p class="mt-4 text-center">Still have a question? <a routerLink="/contact">Contact us</a>.</p>
    </div>
  `,
})
export class FaqPage {
  readonly faqs = FAQS;
  constructor() {
    const seo = inject(SeoService);
    seo.set({ title: 'FAQ', description: 'Answers about delivery, COD, sizing, returns and payments at Kayal Clothing.', path: '/faq' });
    seo.setJsonLd('faq', {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });
  }
}
