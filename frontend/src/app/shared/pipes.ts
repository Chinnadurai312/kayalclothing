import { Pipe, PipeTransform } from '@angular/core';

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** 1399 → ₹1,399 ; 125000 → ₹1,25,000 */
@Pipe({ name: 'inr' })
export class InrPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value == null || Number.isNaN(value)) return '';
    return '₹' + inr.format(Math.round(value));
  }
}

/** 'OUT_FOR_DELIVERY' → 'Out for delivery' */
@Pipe({ name: 'statusLabel' })
export class StatusLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '';
    const s = value.replace(/_/g, ' ').toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
}

/** 4.6 → ★★★★★ style string (rounded), for compact displays. */
@Pipe({ name: 'stars' })
export class StarsPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    const n = Math.round(value ?? 0);
    return '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n));
  }
}

export function formatINR(value: number) {
  return '₹' + inr.format(Math.round(value));
}
