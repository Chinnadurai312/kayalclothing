import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, parseBody, route, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';

const schema = z.object({ email: z.string().trim().toLowerCase().email() });

export const POST = route(async (req) => {
  rateLimit(`newsletter:${clientIp(req)}`, 5, 60 * 60_000);
  const { email } = await parseBody(req, schema);
  await db.newsletterSubscriber.upsert({ where: { email }, create: { email }, update: {} });
  return ok({ message: 'Vanakkam! Use code VANAKKAM10 for 10% off your first order.', code: 'VANAKKAM10' });
});
