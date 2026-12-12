import { db } from '@/lib/db';
import { HttpError, ok, route } from '@/lib/http';
import { productInclude, sortProducts, toCard, toDetail, totalStock } from '@/lib/catalog';
import { STORE } from '@/lib/config';

export const GET = route<{ params: Promise<{ slug: string }> }>(async (_req, { params }) => {
  const { slug } = await params;
  const product = await db.product.findUnique({ where: { slug }, include: productInclude });
  if (!product || !product.active) throw new HttpError(404, 'This product could not be found.');

  const others = await db.product.findMany({ where: { active: true, id: { not: product.id } }, include: productInclude });
  const available = others.filter((p) => totalStock(p) > 0);
  const youMayAlsoLike = sortProducts(
    available.filter((p) => p.category === product.category || p.fabric === product.fabric),
    'best-selling',
  ).slice(0, 8);
  const completeTheLook = sortProducts(
    available.filter((p) => p.category !== product.category && p.occasion === product.occasion),
    'featured',
  ).slice(0, 8);

  return ok({
    product: toDetail(product),
    youMayAlsoLike: youMayAlsoLike.map(toCard),
    completeTheLook: completeTheLook.map(toCard),
    whatsappNumber: STORE.whatsappNumber,
  });
});
