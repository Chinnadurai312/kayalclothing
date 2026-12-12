import { db } from '@/lib/db';
import { HttpError, ok, parseBody, route } from '@/lib/http';
import { requireAdmin } from '@/lib/auth';
import { productInclude, splitTags } from '@/lib/catalog';
import { productInputSchema, saveProduct } from '@/lib/admin-products';

type Ctx = { params: Promise<{ id: string }> };

// GET returns the product in the same shape the editor sends back.
export const GET = route<Ctx>(async (req, { params }) => {
  await requireAdmin(req);
  const { id } = await params;
  const p = await db.product.findUnique({ where: { id }, include: productInclude });
  if (!p) throw new HttpError(404, 'Product not found.');
  return ok({
    product: {
      id: p.id,
      slug: p.slug,
      title: p.title,
      description: p.description,
      category: p.category,
      fabric: p.fabric,
      occasion: p.occasion,
      setType: p.setType,
      sleeve: p.sleeve,
      neck: p.neck,
      tags: splitTags(p.tags),
      mrp: p.mrp,
      price: p.price,
      careInfo: p.careInfo,
      setContents: p.setContents,
      fitNotes: p.fitNotes,
      videoUrl: p.videoUrl,
      isBestseller: p.isBestseller,
      featuredRank: p.featuredRank,
      seoTitle: p.seoTitle,
      seoDescription: p.seoDescription,
      active: p.active,
      images: p.images.map((i) => ({ url: i.url, alt: i.alt, colour: i.colour })),
      variants: p.variants.map((v) => ({ colour: v.colour, colourHex: v.colourHex, size: v.size, sku: v.sku, stock: v.stock })),
      collectionSlugs: p.collections.map((c) => c.collection.slug),
    },
  });
});

export const PUT = route<Ctx>(async (req, { params }) => {
  await requireAdmin(req);
  const { id } = await params;
  if (!(await db.product.findUnique({ where: { id } }))) throw new HttpError(404, 'Product not found.');
  const input = await parseBody(req, productInputSchema);
  const product = await saveProduct(input, id);
  return ok({ id: product.id, slug: product.slug });
});

// DELETE hides products that have been ordered (to keep order history intact) and removes the rest.
export const DELETE = route<Ctx>(async (req, { params }) => {
  await requireAdmin(req);
  const { id } = await params;
  const ordered = await db.orderItem.count({ where: { productId: id } });
  if (ordered) {
    await db.product.update({ where: { id }, data: { active: false } });
    return ok({ deleted: false, archived: true, message: 'This product has orders, so it was hidden from the store instead of deleted.' });
  }
  await db.product.delete({ where: { id } });
  return ok({ deleted: true });
});
