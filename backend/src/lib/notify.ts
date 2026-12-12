// Email and SMS/WhatsApp notifications.
// Without provider keys, messages are printed to the server console so the
// whole flow can be tested locally.
import { formatINR } from './pricing';

export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`\n[email:console] to=${to}\nsubject: ${subject}\n${html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}\n`);
    return;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html }),
  });
  if (!res.ok) console.error('[email] Resend error', res.status, await res.text());
}

/**
 * Sends an SMS or WhatsApp message. Plug in your provider (MSG91, Gupshup,
 * Twilio, WhatsApp Cloud API) here; DLT-registered templates are required in India.
 */
export async function sendSms(phone: string, text: string): Promise<void> {
  if (!process.env.SMS_PROVIDER_API_KEY) {
    console.log(`[sms:console] to=${phone}: ${text}`);
    return;
  }
  // TODO: call your SMS/WhatsApp provider's API here.
  console.log(`[sms] provider not wired yet; would send to ${phone}: ${text}`);
}

interface OrderSummary {
  orderNo: string;
  email: string;
  phone: string;
  shipName: string;
  total: number;
  paymentMethod: string;
  items: { title: string; colour: string; size: string; qty: number; price: number }[];
}

export async function sendOrderConfirmation(order: OrderSummary): Promise<void> {
  const rows = order.items
    .map((i) => `<tr><td>${esc(i.title)} (${esc(i.colour)}, ${esc(i.size)}) × ${i.qty}</td><td align="right">${formatINR(i.price * i.qty)}</td></tr>`)
    .join('');
  const html = `
    <div style="font-family:Arial,sans-serif;color:#2B2B2B">
      <h2 style="color:#0F5257">Vanakkam ${esc(order.shipName)}, thank you for your order!</h2>
      <p>Your order <strong>${order.orderNo}</strong> has been placed.</p>
      <table width="100%" cellpadding="6">${rows}
        <tr><td><strong>Total (${order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Paid online'})</strong></td>
        <td align="right"><strong>${formatINR(order.total)}</strong></td></tr></table>
      <p>We will let you know when it ships. — Team Kayal</p>
    </div>`;
  await Promise.all([
    sendEmail(order.email, `Order ${order.orderNo} confirmed — Kayal Clothing`, html),
    sendSms(order.phone, `Kayal Clothing: order ${order.orderNo} for ${formatINR(order.total)} is confirmed. We'll message you when it ships.`),
  ]);
}

export async function sendStatusUpdate(o: { orderNo: string; email: string; phone: string; status: string; awb?: string | null; courier?: string | null }) {
  const label = o.status.replace(/_/g, ' ').toLowerCase();
  const track = o.awb ? ` ${o.courier ?? 'Courier'} AWB: ${o.awb}.` : '';
  await Promise.all([
    sendEmail(o.email, `Order ${o.orderNo} is ${label}`, `<p>Your Kayal order <strong>${o.orderNo}</strong> is now <strong>${label}</strong>.${esc(track)}</p>`),
    sendSms(o.phone, `Kayal Clothing: order ${o.orderNo} is ${label}.${track}`),
  ]);
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
