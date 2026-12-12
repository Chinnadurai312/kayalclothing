import { z } from 'zod';
import { db } from './db';
import { HttpError } from './http';
import { FABRICS, OCCASIONS, SET_TYPES, SIZES } from './config';
import { sendEmail } from './notify';

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

export const productInputSchema = z
  .object({
    slug: z.string().trim().max(80).optional(),
    title: z.string().trim().min(3).max(140),
    description: z.string().trim().max(5000).default(''),
    category: z.string().trim().min(1),
    fabric: z.enum(FABRICS),
    occasion: z.enum(OCCASIONS),
    setType: z.enum(SET_TYPES),
    sleeve: z.string().trim().max(60).default(''),
    neck: z.string().trim().max(60).default(''),
    tags: z.array(z.string().trim().toLowerCase()).default([]),
    mrp: z.number().int().positive(),
    price: z.number().int().positive(),
    careInfo: z.string().trim().max(2000).default(''),
    setContents: z.string().trim().max(1000).default(''),
    fitNotes: z.string().trim().max(1000).default(''),
    videoUrl: z.string().trim().max(500).nullable().optional(),
    isBestseller: z.boolean().default(false),
    featuredRank: z.number().int().min(0).max(10000).default(100),
    seoTitle: z.string().trim().max(70).nullable().optional(),
    seoDescription: z.string().trim().max(170).nullable().optional(),
    active: z.boolean().default(true),
    images: z.array(z.object({ url: z.string().trim().min(1).max(1000), alt: z.string().trim().max(200), colour: z.string().nullable().optional() })).min(1, 'Add at least one image'),
    variants: z
      .array(
        z.object({
          colour: z.string().trim().min(1).max(40),
          colourHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Colour must be a hex code like #0F5257'),
          size: z.enum(SIZES),
          sku: z.string().trim().min(1).max(60),
          stock: z.number().int().min(0).max(100000),
        }),
      )
      .min(1, 'Add at least one variant'),
    collectionSlugs: z.array(z.string()).default([]),
  })
  .refine((p) => p.price <= p.mrp, { message: 'Selling price cannot be higher than MRP', path: ['price'] });

export type ProductInput = z.infer<typeof productInputSchema>;

/** Creates or updates a product with its images, variants and collections. */
export async function saveProduct(input: ProductInput, existingId?: string) {
  const slug = slugify(input.slug || input.title);
  const clash = await db.product.findUnique({ where: { slug } });
  if (clash && clash.id !== existingId) throw new HttpError(409, `Another product already uses the URL "${slug}".`);

  const skus = input.variants.map((v) => v.sku);
  if (new Set(skus).size !== skus.length) throw new HttpError(400, 'Each variant needs a unique SKU.');
  const skuClash = await db.variant.findFirst({ where: { sku: { in: skus }, ...(existingId ? { productId: { not: existingId } } : {}) } });
  if (skuClash) throw new HttpError(409, `SKU ${skuClash.sku} is already used by another product.`);

  const collections = await db.collection.findMany({ where: { slug: { in: input.collectionSlugs } }, select: { id: true } });
  const data = {
    slug,
    title: input.title,
    description: input.description,
    category: input.category,
    fabric: input.fabric,
    occasion: input.occasion,
    setType: input.setType,
    sleeve: input.sleeve,
    neck: input.neck,
    tags: input.tags.join(','),
    mrp: input.mrp,
    price: input.price,
    careInfo: input.careInfo,
    setContents: input.setContents,
    fitNotes: input.fitNotes,
    videoUrl: input.videoUrl ?? null,
    isBestseller: input.isBestseller,
    featuredRank: input.featuredRank,
    seoTitle: input.seoTitle ?? null,
    seoDescription: input.seoDescription ?? null,
    active: input.active,
  };

  const restocked: string[] = [];
  const product = await db.$transaction(async (tx) => {
    const p = existingId ? await tx.product.update({ where: { id: existingId }, data }) : await tx.product.create({ data });

    await tx.productImage.deleteMany({ where: { productId: p.id } });
    await tx.productImage.createMany({ data: input.images.map((img, position) => ({ ...img, colour: img.colour || null, productId: p.id, position })) });

    const current = await tx.variant.findMany({ where: { productId: p.id } });
    const bySku = new Map(current.map((v) => [v.sku, v]));
    for (const v of input.variants) {
      const before = bySku.get(v.sku);
      if (before) {
        await tx.variant.update({ where: { id: before.id }, data: v });
        if (before.stock === 0 && v.stock > 0) restocked.push(before.id);
      } else {
        await tx.variant.create({ data: { ...v, productId: p.id } });
      }
    }
    const removed = current.filter((v) => !skus.includes(v.sku)).map((v) => v.id);
    if (removed.length) await tx.variant.deleteMany({ where: { id: { in: removed } } });

    await tx.productCollection.deleteMany({ where: { productId: p.id } });
    if (collections.length) await tx.productCollection.createMany({ data: collections.map((c) => ({ productId: p.id, collectionId: c.id })) });
    return p;
  });

  if (restocked.length) void notifyRestock(restocked, product.title, product.slug);
  return product;
}

/** Emails everyone who asked to be told when a size came back. */
async function notifyRestock(variantIds: string[], title: string, slug: string) {
  const alerts = await db.stockAlert.findMany({ where: { variantId: { in: variantIds }, notified: false }, include: { variant: true } });
  for (const a of alerts) {
    const link = `${process.env.FRONTEND_ORIGIN ?? ''}/products/${slug}`;
    await sendEmail(a.email, `Back in stock: ${title}`, `<p>Good news! <strong>${title}</strong> (${a.variant.colour}, ${a.variant.size}) is back. <a href="${link}">Shop it now</a> before it goes again.</p>`);
    await db.stockAlert.update({ where: { id: a.id }, data: { notified: true } });
  }
}

// ---------------------------------------------------------------------------
// CSV import: one row per colour. Columns:
// slug,title,category,fabric,occasion,setType,mrp,price,colour,colourHex,sizes,stock,image,description,tags
// sizes is space- or |-separated (e.g. "S|M|L"); stock applies to each size.
// ---------------------------------------------------------------------------

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

export async function importCsv(text: string) {
  const [header, ...rows] = parseCsv(text.replace(/^﻿/, ''));
  if (!header) throw new HttpError(400, 'The CSV file is empty.');
  const cols = header.map((h) => h.trim());
  const required = ['title', 'category', 'fabric', 'occasion', 'setType', 'mrp', 'price', 'colour', 'colourHex', 'sizes', 'stock', 'image'];
  const missing = required.filter((r) => !cols.includes(r));
  if (missing.length) throw new HttpError(400, `Missing columns: ${missing.join(', ')}`);

  // Group rows (one per colour) into products by slug.
  const groups = new Map<string, Record<string, string>[]>();
  for (const r of rows) {
    const rec = Object.fromEntries(cols.map((c, i) => [c, (r[i] ?? '').trim()]));
    const slug = slugify(rec.slug || rec.title);
    groups.set(slug, [...(groups.get(slug) ?? []), rec]);
  }

  const results: { slug: string; status: 'created' | 'updated' | 'error'; message?: string }[] = [];
  for (const [slug, recs] of groups) {
    const first = recs[0];
    try {
      const variants = recs.flatMap((r) =>
        r.sizes
          .split(/[|\s]+/)
          .filter(Boolean)
          .map((size) => ({
            colour: r.colour,
            colourHex: r.colourHex,
            size: size.toUpperCase(),
            sku: `${slug}-${slugify(r.colour)}-${size}`.toUpperCase().slice(0, 60),
            stock: Number(r.stock) || 0,
          })),
      );
      const input = productInputSchema.parse({
        slug,
        title: first.title,
        description: first.description ?? '',
        category: first.category,
        fabric: first.fabric,
        occasion: first.occasion,
        setType: first.setType,
        tags: (first.tags ?? '').split(/[|,]/).filter(Boolean),
        mrp: Number(first.mrp),
        price: Number(first.price),
        images: recs.map((r) => ({ url: r.image, alt: `${first.title} in ${r.colour}`, colour: r.colour })),
        variants,
        collectionSlugs: [first.category],
      });
      const existing = await db.product.findUnique({ where: { slug } });
      await saveProduct(input, existing?.id);
      results.push({ slug, status: existing ? 'updated' : 'created' });
    } catch (e) {
      const message = e instanceof z.ZodError ? e.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') : e instanceof Error ? e.message : 'Unknown error';
      results.push({ slug, status: 'error', message });
    }
  }
  return results;
}
