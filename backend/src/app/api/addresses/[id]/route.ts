import { db } from '@/lib/db';
import { HttpError, ok, route } from '@/lib/http';
import { requireUser } from '@/lib/auth';

type Ctx = { params: Promise<{ id: string }> };

async function own(req: Request, id: string) {
  const user = await requireUser(req);
  const address = await db.address.findUnique({ where: { id } });
  if (!address || address.userId !== user.id) throw new HttpError(404, 'Address not found.');
  return { user, address };
}

// PATCH /api/addresses/:id — make default
export const PATCH = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const { user } = await own(req, id);
  await db.$transaction([
    db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } }),
    db.address.update({ where: { id }, data: { isDefault: true } }),
  ]);
  return ok({ updated: true });
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const { user, address } = await own(req, id);
  await db.address.delete({ where: { id } });
  if (address.isDefault) {
    const next = await db.address.findFirst({ where: { userId: user.id } });
    if (next) await db.address.update({ where: { id: next.id }, data: { isDefault: true } });
  }
  return ok({ deleted: true });
});
