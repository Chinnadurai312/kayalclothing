import { z } from 'zod';
import { db } from '@/lib/db';
import { HttpError, ok, parseBody, route } from '@/lib/http';
import { publicUser, requireUser } from '@/lib/auth';

export const GET = route(async (req) => {
  const user = await requireUser(req);
  return ok({ user });
});

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/).optional(),
});

// PATCH /api/auth/me — update profile.
export const PATCH = route(async (req) => {
  const user = await requireUser(req);
  const body = await parseBody(req, schema);
  if (body.email && body.email !== user.email && (await db.user.findUnique({ where: { email: body.email } }))) {
    throw new HttpError(409, 'That email is already used by another account.');
  }
  if (body.phone && body.phone !== user.phone && (await db.user.findUnique({ where: { phone: body.phone } }))) {
    throw new HttpError(409, 'That phone number is already used by another account.');
  }
  const updated = await db.user.update({ where: { id: user.id }, data: body });
  return ok({ user: publicUser(updated) });
});
