import { Injectable } from '@angular/core';

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (res: RazorpaySuccess) => void;
  modal: { ondismiss: () => void };
}

export interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (opts: RazorpayOptions) => { open(): void; on(event: string, cb: (r: unknown) => void): void };
  }
}

/** Loads Razorpay Checkout on demand and resolves with the payment result. */
@Injectable({ providedIn: 'root' })
export class RazorpayService {
  private loading?: Promise<void>;

  private load(): Promise<void> {
    if (window.Razorpay) return Promise.resolve();
    this.loading ??= new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = () => resolve();
      s.onerror = () => {
        this.loading = undefined;
        reject(new Error('Could not load the payment window. Please check your connection.'));
      };
      document.body.appendChild(s);
    });
    return this.loading;
  }

  /** Resolves with the signed result, or null if the shopper closed the window. */
  async pay(opts: { keyId: string; razorpayOrderId: string; amount: number; currency: string; orderNo: string; prefill: RazorpayOptions['prefill'] }): Promise<RazorpaySuccess | null> {
    await this.load();
    return new Promise((resolve) => {
      const rzp = new window.Razorpay!({
        key: opts.keyId,
        amount: opts.amount,
        currency: opts.currency,
        order_id: opts.razorpayOrderId,
        name: 'Kayal Clothing',
        description: `Order ${opts.orderNo}`,
        prefill: opts.prefill,
        theme: { color: '#0F5257' },
        handler: (res) => resolve(res),
        modal: { ondismiss: () => resolve(null) },
      });
      rzp.open();
    });
  }
}
