import { z } from 'zod';
import { db } from './db';
import { HttpError, ok, parseBody, route } from './http';
import { requireAdmin } from './auth';

// Small CRUD resources managed from the admin dashboard.
export const crudSchemas = {
  banners: z.object({
    title: z.string().trim().min(2).max(120),
    subtitle: z.string().trim().max(200).default(''),
    ctaLabel: z.string().trim().max(40).default('Shop now'),
    ctaLink: z.string().trim().max(200).default('/collections/all'),
    image: z.string().trim().min(1).max(1000),
    position: z.number().int().default(0),
    active: z.boolean().default(true),
  }),
  testimonials: z.object({
    name: z.string().trim().min(2).max(80),
    location: z.string().trim().max(80).default(''),
    tag: z.string().trim().max(60).default(''),
    quote: z.string().trim().min(5).max(600),
    rating: z.number().int().min(1).max(5).default(5),
    photo: z.string().trim().max(1000).default(''),
    position: z.number().int().default(0),
    active: z.boolean().default(true),
  }),
  reels: z.object({
    title: z.string().trim().min(2).max(120),
    videoUrl: z.string().trim().min(1).max(1000),
    poster: z.string().trim().max(1000).default(''),
    productSlug: z.string().trim().min(1),
    position: z.number().int().default(0),
    active: z.boolean().default(true),
  }),
  coupons: z.object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, 'Use 3–30 letters or numbers'),
    description: z.string().trim().max(200).default(''),
    type: z.enum(['PERCENT', 'FLAT', 'FREESHIP']),
    value: z.number().int().min(0).default(0),
    minOrder: z.number().int().min(0).default(0),
    maxDiscount: z.number().int().positive().nullable().optional(),
    firstOrderOnly: z.boolean().default(false),
    active: z.boolean().default(true),
    startsAt: z.coerce.date().nullable().optional(),
    endsAt: z.coerce.date().nullable().optional(),
    usageLimit: z.number().int().positive().nullable().optional(),
  }).refine((c) => c.type !== 'PERCENT' || (c.value > 0 && c.value <= 90), { message: 'Percent must be between 1 and 90', path: ['value'] }),
  collections: z.object({
    slug: z.string().trim().regex(/^[a-z0-9-]{2,60}$/, 'Use lower-case letters, numbers and dashes'),
    title: z.string().trim().min(2).max(80),
    description: z.string().trim().max(500).default(''),
    image: z.string().trim().max(1000).default(''),
    ruleTag: z.string().trim().toLowerCase().max(40).nullable().optional(),
    sortOrder: z.number().int().default(0),
    showInNav: z.boolean().default(true),
    isCategory: z.boolean().default(true),
  }),
} as const;

export type CrudName = keyof typeof crudSchemas;

// Prisma delegates share the same method shapes; this keeps the factory small.
type Delegate = {
  findMany(args?: unknown): Promise<unknown[]>;
  create(args: unknown): Promise<unknown>;
  update(args: unknown): Promise<unknown>;
  delete(args: unknown): Promise<unknown>;
};

const delegates: Record<CrudName, Delegate> = {
  banners: db.banner as unknown as Delegate,
  testimonials: db.testimonial as unknown as Delegate,
  reels: db.reel as unknown as Delegate,
  coupons: db.coupon as unknown as Delegate,
  collections: db.collection as unknown as Delegate,
};

const ORDER: Record<CrudName, object> = {
  banners: { position: 'asc' },
  testimonials: { position: 'asc' },
  reels: { position: 'asc' },
  coupons: { createdAt: 'desc' },
  collections: { sortOrder: 'asc' },
};

function resolve(name: string): CrudName {
  if (!(name in crudSchemas)) throw new HttpError(404, 'Not found.');
  return name as CrudName;
}

type ListCtx = { params: Promise<{ resource: string }> };
type ItemCtx = { params: Promise<{ resource: string; id: string }> };

export const listHandler = route<ListCtx>(async (req, { params }) => {
  await requireAdmin(req);
  const name = resolve((await params).resource);
  return ok({ items: await delegates[name].findMany({ orderBy: ORDER[name] }) });
});

export const createHandler = route<ListCtx>(async (req, { params }) => {
  await requireAdmin(req);
  const name = resolve((await params).resource);
  const data = await parseBody(req, crudSchemas[name] as z.ZodType<Record<string, unknown>>);
  return ok({ item: await delegates[name].create({ data }) }, { status: 201 });
});

export const updateHandler = route<ItemCtx>(async (req, { params }) => {
  await requireAdmin(req);
  const p = await params;
  const name = resolve(p.resource);
  const data = await parseBody(req, crudSchemas[name] as z.ZodType<Record<string, unknown>>);
  return ok({ item: await delegates[name].update({ where: { id: p.id }, data }) });
});

export const deleteHandler = route<ItemCtx>(async (req, { params }) => {
  await requireAdmin(req);
  const p = await params;
  const name = resolve(p.resource);
  await delegates[name].delete({ where: { id: p.id } });
  return ok({ deleted: true });
});
