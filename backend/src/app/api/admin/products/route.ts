import { db } from '@/lib/db';
import { ok, parseBody, route } from '@/lib/http';
import { requireAdmin } from '@/lib/auth';
import { productInclude, toCard, totalStock } from '@/lib/catalog';
import { productInputSchema, saveProduct } from '@/lib/admin-products';

export const GET = route(async (req) => {
  await requireAdmin(req);
  const q = new URL(req.url).searchParams.get('q')?.toLowerCase() ?? '';
  const products = await db.product.findMany({ include: productInclude, orderBy: { createdAt: 'desc' } });
  const rows = products
    .filter((p) => !q || p.title.toLowerCase().includes(q) || p.slug.includes(q) || p.variants.some((v) => v.sku.toLowerCase().includes(q)))
    .map((p) => ({ ...toCard(p), active: p.active, stock: totalStock(p), salesCount: p.salesCount, variantCount: p.variants.length }));
  return ok({ items: rows });
});

export const POST = route(async (req) => {
  await requireAdmin(req);
  const input = await parseBody(req, productInputSchema);
  const product = await saveProduct(input);
  return ok({ id: product.id, slug: product.slug }, { status: 201 });
});
