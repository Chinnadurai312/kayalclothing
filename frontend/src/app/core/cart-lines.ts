// Pure cart line operations (no Angular), so they are easy to unit test.
import type { CartLine } from './models';

export const MAX_QTY_PER_LINE = 10;

export function addLine(lines: CartLine[], variantId: string, qty = 1, maxStock = MAX_QTY_PER_LINE): CartLine[] {
  const limit = Math.min(MAX_QTY_PER_LINE, maxStock);
  const existing = lines.find((l) => l.variantId === variantId);
  if (existing) {
    return lines.map((l) => (l.variantId === variantId ? { ...l, qty: Math.min(limit, l.qty + qty) } : l));
  }
  return [...lines, { variantId, qty: Math.min(limit, Math.max(1, qty)) }];
}

export function setLineQty(lines: CartLine[], variantId: string, qty: number): CartLine[] {
  if (qty <= 0) return removeLine(lines, variantId);
  return lines.map((l) => (l.variantId === variantId ? { ...l, qty: Math.min(MAX_QTY_PER_LINE, qty) } : l));
}

export function removeLine(lines: CartLine[], variantId: string): CartLine[] {
  return lines.filter((l) => l.variantId !== variantId);
}

/** Swaps a line to another size/colour, merging if that variant is already in the bag. */
export function swapVariant(lines: CartLine[], fromId: string, toId: string): CartLine[] {
  if (fromId === toId) return lines;
  const from = lines.find((l) => l.variantId === fromId);
  if (!from) return lines;
  return addLine(removeLine(lines, fromId), toId, from.qty);
}

export function countItems(lines: CartLine[]): number {
  return lines.reduce((n, l) => n + l.qty, 0);
}

/** Reads cart lines from storage, dropping anything malformed. */
export function parseStoredLines(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return [];
    return data
      .filter((l): l is CartLine => typeof l?.variantId === 'string' && Number.isInteger(l?.qty) && l.qty > 0)
      .map((l) => ({ variantId: l.variantId, qty: Math.min(MAX_QTY_PER_LINE, l.qty) }));
  } catch {
    return [];
  }
}
