import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { SeoService } from '../../core/seo.service';

// Plain-language policies. Have them reviewed by a lawyer before launch.
const POLICIES: Record<string, { title: string; sections: { h: string; p: string[] }[] }> = {
  shipping: {
    title: 'Shipping policy',
    sections: [
      { h: 'Dispatch', p: ['Orders are packed and handed to our courier partners within 1–2 working days (Monday to Saturday, excluding public holidays).'] },
      { h: 'Delivery times', p: ['Tamil Nadu and Puducherry: 2–3 working days.', 'Other southern states: 3–5 working days.', 'Rest of India: 4–7 working days.', 'Jammu & Kashmir, the North East and island territories: 7–10 working days.'] },
      { h: 'Shipping charges', p: ['Free shipping on orders of ₹999 and above. Orders below ₹999 have a flat ₹79 shipping fee.', 'Cash on Delivery orders carry a ₹49 COD fee. COD is available for orders up to ₹10,000 on serviceable pincodes.'] },
      { h: 'Tracking', p: ['Once your order ships, we send the courier name and tracking number by SMS and email. You can also track it any time on our Track Order page.'] },
    ],
  },
  returns: {
    title: 'Returns, exchanges & refunds',
    sections: [
      { h: '7-day window', p: ['You can request an exchange or return within 7 days of delivery from My Account → Orders. Items must be unused, unwashed and have all tags attached.'] },
      { h: 'Exchanges', p: ['Size exchanges are free once per order, subject to stock. We arrange a reverse pickup and ship the new size once the original reaches us.'] },
      { h: 'Returns and refunds', p: ['Approved returns are refunded within 5–7 working days of the item reaching us. Online payments go back to the original payment method. COD orders are refunded by UPI or bank transfer.', 'Shipping and COD fees are not refundable unless the item was damaged or wrong.'] },
      { h: 'Not eligible', p: ['Items bought on final clearance, altered items, and items without tags cannot be returned.'] },
      { h: 'Damaged or wrong item?', p: ['Please contact us within 48 hours of delivery with photos. We will replace it or refund you in full, including shipping.'] },
    ],
  },
  privacy: {
    title: 'Privacy policy',
    sections: [
      { h: 'What we collect', p: ['Your name, phone number, email address and delivery address when you place an order or create an account, and basic usage data when you browse.'] },
      { h: 'How we use it', p: ['To deliver your orders, send order updates, provide customer support and, if you subscribe, send our newsletter. We do not sell your personal data.'] },
      { h: 'Payments', p: ['Payments are processed by Razorpay. We never receive or store your card details.'] },
      { h: 'Cookies and analytics', p: ['We use cookies and analytics tools (such as Google Analytics and Meta Pixel) to understand how our site is used and to improve it.'] },
      { h: 'Your choices', p: ['You can update your details in My Account, unsubscribe from emails at any time, or ask us to delete your data by writing to us.'] },
    ],
  },
  terms: {
    title: 'Terms of service',
    sections: [
      { h: 'Orders', p: ['Placing an order is an offer to buy. We confirm acceptance by email/SMS. We may cancel an order if an item is out of stock or a pricing error occurs, with a full refund.'] },
      { h: 'Prices', p: ['All prices are in Indian Rupees and include GST. Shipping and COD fees are shown at checkout.'] },
      { h: 'Product information', p: ['We try to show colours and details accurately, but slight variations are natural in handloom and hand-printed fabrics.'] },
      { h: 'Governing law', p: ['These terms are governed by the laws of India, and disputes are subject to the courts of Coimbatore, Tamil Nadu.'] },
    ],
  },
};

@Component({
  selector: 'k-policy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = page();
    <header class="k-page-head"><div class="container"><h1>{{ p.title }}</h1></div></header>
    <article class="container py-5" style="max-width:780px">
      @for (s of p.sections; track s.h) {
        <h2 class="h4 mt-4">{{ s.h }}</h2>
        @for (para of s.p; track $index) { <p>{{ para }}</p> }
      }
      <p class="small k-muted mt-5">Last updated December 2026.</p>
    </article>
  `,
})
export class PolicyPage {
  readonly policy = input<string>('shipping');
  readonly page = computed(() => POLICIES[this.policy()] ?? POLICIES['shipping']);
  constructor() {
    const seo = inject(SeoService);
    effect(() => seo.set({ title: this.page().title, path: `/${this.policy()}` }));
  }
}
