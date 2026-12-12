import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, parseBody, route, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';
import { sendEmail } from '@/lib/notify';
import { getSettings } from '@/lib/site';

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().max(15).default(''),
  message: z.string().trim().min(10, 'Please write a little more').max(3000),
});

export const POST = route(async (req) => {
  rateLimit(`contact:${clientIp(req)}`, 5, 60 * 60_000);
  const body = await parseBody(req, schema);
  await db.contactMessage.create({ data: body });
  const settings = await getSettings();
  await sendEmail(settings.contact.email, `New message from ${body.name}`, `<p>${body.email} ${body.phone}</p><p>${body.message.replace(/</g, '&lt;')}</p>`);
  return ok({ message: 'Thank you! We usually reply within one working day.' });
});
