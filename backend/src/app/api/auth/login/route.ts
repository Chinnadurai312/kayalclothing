import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '@/lib/db';
import { HttpError, ok, parseBody, route, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
import { publicUser, signToken } from '@/lib/auth';

const schema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(100) });

export const POST = route(async (req) => {
  const { email, password } = await parseBody(req, schema);
  rateLimit(`login-ip:${clientIp(req)}`, 20, 15 * 60_000);
  rateLimit(`login-email:${email}`, 8, 15 * 60_000);
  const user = await db.user.findUnique({ where: { email } });
  if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  return ok({ token: await signToken(user.id, user.role), user: publicUser(user) });
});
