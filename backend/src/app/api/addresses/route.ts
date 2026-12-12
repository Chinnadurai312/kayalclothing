import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, parseBody, route } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { addressSchema } from '@/lib/orders';

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const addresses = await db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] });
  return ok({ addresses });
});

export const POST = route(async (req) => {
  const user = await requireUser(req);
  const body = await parseBody(req, addressSchema.extend({ isDefault: z.boolean().optional() }));
  const count = await db.address.count({ where: { userId: user.id } });
  const makeDefault = count === 0 || Boolean(body.isDefault);
  if (makeDefault) await db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
  const { isDefault: _ignored, ...data } = body;
  const address = await db.address.create({ data: { ...data, userId: user.id, isDefault: makeDefault } });
  return ok({ address }, { status: 201 });
});
