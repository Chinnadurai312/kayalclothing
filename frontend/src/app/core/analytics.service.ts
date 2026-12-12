import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & { queue?: unknown[]; callMethod?: (...a: unknown[]) => void; loaded?: boolean; version?: string; push?: unknown };
  }
}

interface Item {
  slug: string;
  title: string;
  price: number;
}

/**
 * GA4 + Meta Pixel e-commerce events. Does nothing until IDs are set in
 * src/environments/environment.ts, so local development sends no data.
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private started = false;

  init() {
    if (this.started) return;
    this.started = true;
    if (environment.ga4Id) {
      loadScript(`https://www.googletagmanager.com/gtag/js?id=${environment.ga4Id}`);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
      window.gtag('js', new Date());
      window.gtag('config', environment.ga4Id, { send_page_view: true });
    }
    if (environment.metaPixelId) {
      const q: unknown[] = [];
      const fbq = ((...args: unknown[]) => q.push(args)) as Window['fbq'] & object;
      fbq.queue = q;
      fbq.loaded = true;
      fbq.version = '2.0';
      window.fbq = fbq;
      loadScript('https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', environment.metaPixelId);
      window.fbq('track', 'PageView');
    }
  }

  pageView(path: string) {
    window.gtag?.('event', 'page_view', { page_path: path });
    window.fbq?.('track', 'PageView');
  }

  viewItem(item: Item) {
    window.gtag?.('event', 'view_item', { currency: 'INR', value: item.price, items: [ga(item)] });
    window.fbq?.('track', 'ViewContent', { content_ids: [item.slug], content_type: 'product', value: item.price, currency: 'INR' });
  }

  addToCart(item: Item, qty: number) {
    window.gtag?.('event', 'add_to_cart', { currency: 'INR', value: item.price * qty, items: [{ ...ga(item), quantity: qty }] });
    window.fbq?.('track', 'AddToCart', { content_ids: [item.slug], content_type: 'product', value: item.price * qty, currency: 'INR' });
  }

  beginCheckout(value: number, items: (Item & { qty: number })[]) {
    window.gtag?.('event', 'begin_checkout', { currency: 'INR', value, items: items.map((i) => ({ ...ga(i), quantity: i.qty })) });
    window.fbq?.('track', 'InitiateCheckout', { value, currency: 'INR', num_items: items.length });
  }

  purchase(orderNo: string, value: number, items: (Item & { qty: number })[]) {
    window.gtag?.('event', 'purchase', { transaction_id: orderNo, currency: 'INR', value, items: items.map((i) => ({ ...ga(i), quantity: i.qty })) });
    window.fbq?.('track', 'Purchase', { value, currency: 'INR', content_ids: items.map((i) => i.slug), content_type: 'product' });
  }
}

function ga(i: Item) {
  return { item_id: i.slug, item_name: i.title, price: i.price };
}

function loadScript(src: string) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}
