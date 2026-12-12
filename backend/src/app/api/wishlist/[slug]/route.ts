import { db } from '@/lib/db';
import { ok, route } from '@/lib/http';
import { requireUser } from '@/lib/auth';

export const DELETE = route<{ params: Promise<{ slug: string }> }>(async (req, { params }) => {
  const user = await requireUser(req);
  const { slug } = await params;
  const product = await db.product.findUnique({ where: { slug }, select: { id: true } });
  if (product) await db.wishlistItem.deleteMany({ where: { userId: user.id, productId: product.id } });
  return ok({ removed: true });
});
