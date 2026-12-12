import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, parseBody, route, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
import { sendSms } from '@/lib/notify';

const schema = z.object({ phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number') });

// POST /api/auth/otp/request — sends a 6-digit code valid for 5 minutes.
export const POST = route(async (req) => {
  const { phone } = await parseBody(req, schema);
  rateLimit(`otp-ip:${clientIp(req)}`, 10, 60 * 60_000);
  rateLimit(`otp-phone:${phone}`, 3, 10 * 60_000);

  const code = crypto.randomInt(100000, 1000000).toString();
  await db.otpCode.updateMany({ where: { phone, used: false }, data: { used: true } });
  await db.otpCode.create({ data: { phone, codeHash: await bcrypt.hash(code, 8), expiresAt: new Date(Date.now() + 5 * 60_000) } });
  await sendSms(phone, `${code} is your Kayal Clothing login code. It expires in 5 minutes. Do not share it.`);

  const showDevCode = !process.env.SMS_PROVIDER_API_KEY && process.env.DEV_SHOW_OTP === 'true' && process.env.NODE_ENV !== 'production';
  return ok({ sent: true, ...(showDevCode ? { devCode: code } : {}) });
});
