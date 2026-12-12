import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '@/lib/db';
import { HttpError, ok, parseBody, route, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
import { publicUser, signToken } from '@/lib/auth';

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, 'Use at least 8 characters').max(100),
});

export const POST = route(async (req) => {
  rateLimit(`register:${clientIp(req)}`, 5, 60 * 60_000);
  const { name, email, password } = await parseBody(req, schema);
  if (await db.user.findUnique({ where: { email } })) throw new HttpError(409, 'An account with this email already exists. Please log in.');
  const user = await db.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 10) } });
  // Guest orders are not linked here: the email is unverified. Phone OTP login links them instead.
  return ok({ token: await signToken(user.id, user.role), user: publicUser(user) }, { status: 201 });
});
