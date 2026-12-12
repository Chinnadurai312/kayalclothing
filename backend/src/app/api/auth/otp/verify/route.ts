import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '@/lib/db';
import { HttpError, ok, parseBody, route, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
import { publicUser, signToken } from '@/lib/auth';

const schema = z.object({
  phone: z.string().trim().regex(/^[6-9]\d{9}$/),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code'),
  name: z.string().trim().max(80).optional(),
});

// POST /api/auth/otp/verify — signs in (creating the account on first login).
export const POST = route(async (req) => {
  rateLimit(`otp-verify:${clientIp(req)}`, 20, 10 * 60_000);
  const { phone, code, name } = await parseBody(req, schema);
  const otp = await db.otpCode.findFirst({ where: { phone, used: false }, orderBy: { createdAt: 'desc' } });
  if (!otp || otp.expiresAt < new Date()) throw new HttpError(400, 'This code has expired. Please request a new one.');
  if (otp.attempts >= 5) throw new HttpError(429, 'Too many wrong attempts. Please request a new code.');
  if (!(await bcrypt.compare(code, otp.codeHash))) {
    await db.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    throw new HttpError(400, 'That code is not right. Please check and try again.');
  }
  await db.otpCode.update({ where: { id: otp.id }, data: { used: true } });

  let user = await db.user.findUnique({ where: { phone } });
  if (!user) user = await db.user.create({ data: { phone, name: name || null } });
  // Attach earlier guest orders placed with this phone number.
  await db.order.updateMany({ where: { phone, userId: null }, data: { userId: user.id } });
  return ok({ token: await signToken(user.id, user.role), user: publicUser(user) });
});
