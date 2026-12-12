import { describe, expect, it } from 'vitest';
import { addLine, countItems, MAX_QTY_PER_LINE, parseStoredLines, removeLine, setLineQty, swapVariant } from './core/cart-lines';
import { activeChips, EMPTY_FILTERS, removeChip } from './shared/filter-drawer.component';
import { formatINR } from './shared/pipes';

describe('cart lines', () => {
  it('adds a new line and merges repeats', () => {
    let lines = addLine([], 'v1');
    lines = addLine(lines, 'v1', 2);
    lines = addLine(lines, 'v2');
    expect(lines).toEqual([
      { variantId: 'v1', qty: 3 },
      { variantId: 'v2', qty: 1 },
    ]);
    expect(countItems(lines)).toBe(4);
  });

  it('never goes above stock or the per-line maximum', () => {
    expect(addLine([], 'v1', 5, 2)).toEqual([{ variantId: 'v1', qty: 2 }]);
    expect(addLine([{ variantId: 'v1', qty: 9 }], 'v1', 5)).toEqual([{ variantId: 'v1', qty: MAX_QTY_PER_LINE }]);
  });

  it('setting quantity to zero removes the line', () => {
    expect(setLineQty([{ variantId: 'v1', qty: 2 }], 'v1', 0)).toEqual([]);
    expect(removeLine([{ variantId: 'v1', qty: 2 }, { variantId: 'v2', qty: 1 }], 'v1')).toEqual([{ variantId: 'v2', qty: 1 }]);
  });

  it('changing size swaps the variant and merges with an existing line', () => {
    const lines = [
      { variantId: 'm', qty: 1 },
      { variantId: 'l', qty: 2 },
    ];
    expect(swapVariant(lines, 'm', 'l')).toEqual([{ variantId: 'l', qty: 3 }]);
    expect(swapVariant(lines, 'm', 'xl')).toEqual([
      { variantId: 'l', qty: 2 },
      { variantId: 'xl', qty: 1 },
    ]);
  });

  it('ignores malformed stored data', () => {
    expect(parseStoredLines('not json')).toEqual([]);
    expect(parseStoredLines('{"a":1}')).toEqual([]);
    expect(parseStoredLines('[{"variantId":"v1","qty":2},{"variantId":3},{"variantId":"v2","qty":-1}]')).toEqual([{ variantId: 'v1', qty: 2 }]);
  });
});

describe('filter chips', () => {
  it('lists and removes active filters', () => {
    const f = { ...EMPTY_FILTERS, sizes: ['M', 'L'], fabrics: ['Cotton'], minPrice: 1000, maxPrice: 2000 };
    const chips = activeChips(f);
    expect(chips.map((c) => c.label)).toEqual(['₹1000 – ₹2000', 'M', 'L', 'Cotton']);
    const next = removeChip(f, 'sizes', 'M');
    expect(next.sizes).toEqual(['L']);
    const noPrice = removeChip(f, 'minPrice', '');
    expect(noPrice.minPrice).toBeUndefined();
    expect(noPrice.maxPrice).toBeUndefined();
  });
});

describe('formatINR', () => {
  it('uses Indian digit grouping', () => {
    expect(formatINR(1399)).toBe('₹1,399');
    expect(formatINR(125000)).toBe('₹1,25,000');
  });
});
