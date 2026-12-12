import type { Prisma } from '@prisma/client';
import { db } from './db';
import { STORE, SIZES } from './config';
import { discountPercent } from './pricing';
import { matchScore } from './search';

export const productInclude = {
  images: { orderBy: { position: 'asc' } },
  variants: true,
  collections: { include: { collection: { select: { slug: true } } } },
} satisfies Prisma.ProductInclude;

export type FullProduct = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

const sizeRank = (s: string) => {
  const i = (SIZES as readonly string[]).indexOf(s);
  return i === -1 ? 99 : i;
};

export function totalStock(p: FullProduct) {
  return p.variants.reduce((n, v) => n + v.stock, 0);
}

export function isNew(p: { createdAt: Date }, now = new Date()) {
  return now.getTime() - p.createdAt.getTime() < STORE.newArrivalDays * 86_400_000;
}

export function colours(p: FullProduct) {
  const seen = new Map<string, { name: string; hex: string; inStock: boolean }>();
  for (const v of p.variants) {
    const c = seen.get(v.colour) ?? { name: v.colour, hex: v.colourHex, inStock: false };
    if (v.stock > 0) c.inStock = true;
    seen.set(v.colour, c);
  }
  return [...seen.values()];
}

/** Compact shape used by product cards and carousels. */
export function toCard(p: FullProduct) {
  const stock = totalStock(p);
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    price: p.price,
    mrp: p.mrp,
    discountPercent: discountPercent(p.mrp, p.price),
    category: p.category,
    fabric: p.fabric,
    occasion: p.occasion,
    setType: p.setType,
    images: p.images.slice(0, 2).map((i) => ({ url: i.url, alt: i.alt, colour: i.colour })),
    colours: colours(p),
    variants: p.variants
      .slice()
      .sort((a, b) => sizeRank(a.size) - sizeRank(b.size))
      .map((v) => ({ id: v.id, colour: v.colour, colourHex: v.colourHex, size: v.size, stock: v.stock, sku: v.sku })),
    ratingAvg: Math.round(p.ratingAvg * 10) / 10,
    ratingCount: p.ratingCount,
    isNew: isNew(p),
    isBestseller: p.isBestseller,
    soldOut: stock === 0,
    lowStock: stock > 0 && stock <= STORE.lowStockThreshold ? stock : null, // "Only N left"
  };
}

export type ProductCard = ReturnType<typeof toCard>;

/** Full shape used by the product page. */
export function toDetail(p: FullProduct) {
  return {
    ...toCard(p),
    description: p.description,
    sleeve: p.sleeve,
    neck: p.neck,
    careInfo: p.careInfo,
    setContents: p.setContents,
    fitNotes: p.fitNotes,
    videoUrl: p.videoUrl,
    tags: splitTags(p.tags),
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    images: p.images.map((i) => ({ url: i.url, alt: i.alt, colour: i.colour })),
    collections: p.collections.map((c) => c.collection.slug),
  };
}

export function splitTags(tags: string): string[] {
  return tags
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// Collections, filters and sorting
// ---------------------------------------------------------------------------

export const VIRTUAL_COLLECTIONS: Record<string, { title: string; description: string }> = {
  all: { title: 'All Products', description: 'Every Kayal piece, in one place.' },
  'new-arrivals': { title: 'New Arrivals', description: 'Fresh off the loom this month.' },
  sale: { title: 'Sale', description: 'Much-loved pieces at gentler prices.' },
};

export interface ListQuery {
  collection?: string;
  q?: string;
  availability?: 'in' | 'out';
  minPrice?: number;
  maxPrice?: number;
  sizes?: string[];
  colours?: string[];
  fabrics?: string[];
  occasions?: string[];
  setTypes?: string[];
  minDiscount?: number;
  sort?: string;
  page?: number;
  pageSize?: number;
}

export function parseListQuery(url: URL): ListQuery {
  const p = url.searchParams;
  const list = (k: string) => (p.get(k) ? p.get(k)!.split(',').map((s) => s.trim()).filter(Boolean) : undefined);
  const num = (k: string) => (p.get(k) && !Number.isNaN(Number(p.get(k))) ? Number(p.get(k)) : undefined);
  const availability = p.get('availability');
  return {
    collection: p.get('collection') ?? undefined,
    q: p.get('q') ?? undefined,
    availability: availability === 'in' || availability === 'out' ? availability : undefined,
    minPrice: num('minPrice'),
    maxPrice: num('maxPrice'),
    sizes: list('sizes'),
    colours: list('colours'),
    fabrics: list('fabrics'),
    occasions: list('occasions'),
    setTypes: list('setTypes'),
    minDiscount: num('minDiscount'),
    sort: p.get('sort') ?? 'featured',
    page: Math.max(1, num('page') ?? 1),
    pageSize: Math.min(48, Math.max(1, num('pageSize') ?? 12)),
  };
}

function inCollection(p: FullProduct, slug: string, ruleTag: string | null): boolean {
  if (slug === 'all') return true;
  if (slug === 'new-arrivals') return isNew(p);
  if (slug === 'sale') return p.price < p.mrp;
  if (p.category === slug) return true;
  if (p.collections.some((c) => c.collection.slug === slug)) return true;
  if (ruleTag && splitTags(p.tags).includes(ruleTag.toLowerCase())) return true;
  return false;
}

function searchText(p: FullProduct) {
  return [p.title, p.fabric, p.occasion, p.setType, p.category.replace(/-/g, ' '), p.tags.replace(/,/g, ' '), p.sleeve, p.neck, ...p.variants.map((v) => v.colour)].join(' ');
}

/** Loads the base set for a collection or search, before customer filters. */
export async function baseProducts(q: ListQuery) {
  // The catalogue is small (hundreds of products), so it is filtered in memory.
  // For a much larger catalogue, move these filters into SQL / a search index.
  const all = await db.product.findMany({ where: { active: true }, include: productInclude });
  let items = all;
  if (q.collection) {
    const col = await db.collection.findUnique({ where: { slug: q.collection } });
    items = items.filter((p) => inCollection(p, q.collection!, col?.ruleTag ?? null));
  }
  const scores = new Map<string, number>();
  if (q.q?.trim()) {
    for (const p of items) {
      const s = matchScore(q.q, searchText(p), p.title);
      if (s > 0) scores.set(p.id, s);
    }
    items = items.filter((p) => scores.has(p.id));
  }
  return { items, scores };
}

export function applyFilters(items: FullProduct[], q: ListQuery): FullProduct[] {
  return items.filter((p) => {
    const stock = totalStock(p);
    if (q.availability === 'in' && stock === 0) return false;
    if (q.availability === 'out' && stock > 0) return false;
    if (q.minPrice != null && p.price < q.minPrice) return false;
    if (q.maxPrice != null && p.price > q.maxPrice) return false;
    if (q.fabrics?.length && !q.fabrics.includes(p.fabric)) return false;
    if (q.occasions?.length && !q.occasions.includes(p.occasion)) return false;
    if (q.setTypes?.length && !q.setTypes.includes(p.setType)) return false;
    if (q.minDiscount && discountPercent(p.mrp, p.price) < q.minDiscount) return false;
    if (q.colours?.length && !p.variants.some((v) => q.colours!.includes(v.colour))) return false;
    if (q.sizes?.length && !p.variants.some((v) => q.sizes!.includes(v.size) && v.stock > 0)) return false;
    return true;
  });
}

export const SORTS = ['featured', 'relevance', 'best-selling', 'newest', 'price-asc', 'price-desc', 'discount', 'title-asc', 'title-desc'] as const;

export function sortProducts(items: FullProduct[], sort: string, scores?: Map<string, number>): FullProduct[] {
  const cmp: Record<string, (a: FullProduct, b: FullProduct) => number> = {
    featured: (a, b) => a.featuredRank - b.featuredRank || b.createdAt.getTime() - a.createdAt.getTime(),
    relevance: (a, b) => (scores?.get(b.id) ?? 0) - (scores?.get(a.id) ?? 0) || a.featuredRank - b.featuredRank,
    'best-selling': (a, b) => b.salesCount - a.salesCount,
    newest: (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    discount: (a, b) => discountPercent(b.mrp, b.price) - discountPercent(a.mrp, a.price),
    'title-asc': (a, b) => a.title.localeCompare(b.title),
    'title-desc': (a, b) => b.title.localeCompare(a.title),
  };
  const by = cmp[sort] ?? cmp.featured;
  // Sold-out products always go to the end of the list.
  return items.slice().sort((a, b) => {
    const sa = totalStock(a) === 0 ? 1 : 0;
    const sb = totalStock(b) === 0 ? 1 : 0;
    return sa - sb || by(a, b);
  });
}

/** Filter options with counts, worked out from the unfiltered set. */
export function facets(items: FullProduct[]) {
  const count = (vals: string[]) => {
    const m = new Map<string, number>();
    for (const v of vals) m.set(v, (m.get(v) ?? 0) + 1);
    return [...m.entries()].map(([value, count]) => ({ value, count }));
  };
  const colourMap = new Map<string, { value: string; hex: string; count: number }>();
  for (const p of items) {
    for (const c of colours(p)) {
      const e = colourMap.get(c.name) ?? { value: c.name, hex: c.hex, count: 0 };
      e.count++;
      colourMap.set(c.name, e);
    }
  }
  const sizes = new Set<string>();
  items.forEach((p) => p.variants.forEach((v) => sizes.add(v.size)));
  const prices = items.map((p) => p.price);
  return {
    availability: {
      in: items.filter((p) => totalStock(p) > 0).length,
      out: items.filter((p) => totalStock(p) === 0).length,
    },
    price: { min: prices.length ? Math.min(...prices) : 0, max: prices.length ? Math.max(...prices) : 0 },
    sizes: [...sizes].sort((a, b) => sizeRank(a) - sizeRank(b)),
    colours: [...colourMap.values()].sort((a, b) => b.count - a.count),
    fabrics: count(items.map((p) => p.fabric)),
    occasions: count(items.map((p) => p.occasion)),
    setTypes: count(items.map((p) => p.setType)),
  };
}

export async function listProducts(q: ListQuery) {
  const { items: base, scores } = await baseProducts(q);
  const filtered = applyFilters(base, q);
  const sort = q.q && (!q.sort || q.sort === 'featured') ? 'relevance' : q.sort ?? 'featured';
  const sorted = sortProducts(filtered, sort, scores);
  const page = q.page ?? 1;
  const pageSize = q.pageSize ?? 12;
  const start = (page - 1) * pageSize;
  return {
    total: sorted.length,
    page,
    pageSize,
    hasMore: start + pageSize < sorted.length,
    items: sorted.slice(start, start + pageSize).map(toCard),
    facets: facets(base),
  };
}
