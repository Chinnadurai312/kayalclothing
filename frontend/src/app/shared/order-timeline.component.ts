import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ORDER_FLOW, type OrderEvent } from '../core/models';
import { StatusLabelPipe } from './pipes';

/** Placed → Packed → Shipped → Out for delivery → Delivered. */
@Component({
  selector: 'k-order-timeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, StatusLabelPipe],
  styles: `
    ol { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(5, 1fr); position: relative; }
    li { text-align: center; position: relative; font-size: .8rem; padding-top: 2.2rem; }
    li::before { content: ''; position: absolute; top: 12px; left: -50%; width: 100%; height: 3px; background: var(--k-sand); }
    li:first-child::before { display: none; }
    li.done::before { background: var(--k-teal); }
    .dot { position: absolute; top: 2px; left: 50%; transform: translateX(-50%); width: 24px; height: 24px; border-radius: 50%; background: #fff; border: 3px solid var(--k-sand); display: flex; align-items: center; justify-content: center; font-size: .7rem; color: #fff; z-index: 1; }
    li.done .dot { background: var(--k-teal); border-color: var(--k-teal); }
    li.current .dot { box-shadow: 0 0 0 4px var(--k-teal-tint); }
    .label { font-weight: 700; }
    .cancelled { background: #f9e3e5; color: #8c2633; border-radius: 4px; padding: .75rem 1rem; }
  `,
  template: `
    @if (status() === 'CANCELLED') {
      <p class="cancelled mb-0" role="status">This order was cancelled{{ cancelNote() ? ': ' + cancelNote() : '' }}.</p>
    } @else {
      <ol [attr.aria-label]="'Order status: ' + (status() | statusLabel)">
        @for (s of flow; track s; let i = $index) {
          <li [class.done]="i <= reached()" [class.current]="i === reached()" [attr.aria-current]="i === reached() ? 'step' : null">
            <span class="dot" aria-hidden="true">{{ i <= reached() ? '✓' : '' }}</span>
            <span class="label">{{ s | statusLabel }}</span>
            @if (dateFor(s); as d) { <br /><span class="k-muted">{{ d | date: 'd MMM' }}</span> }
          </li>
        }
      </ol>
    }
  `,
})
export class OrderTimelineComponent {
  readonly status = input.required<string>();
  readonly events = input<OrderEvent[]>([]);
  readonly flow = ORDER_FLOW;
  readonly reached = computed(() => ORDER_FLOW.indexOf(this.status() as never));
  readonly cancelNote = computed(() => this.events().find((e) => e.status === 'CANCELLED')?.note ?? '');

  dateFor(status: string) {
    return this.events().find((e) => e.status === status)?.createdAt ?? null;
  }
}
