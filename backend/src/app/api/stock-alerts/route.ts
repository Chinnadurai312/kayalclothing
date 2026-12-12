import { z } from 'zod';
import { db } from '@/lib/db';
import { HttpError, ok, parseBody, route, clientIp } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';

const schema = z.object({ variantId: z.string(), email: z.string().trim().toLowerCase().email() });

// POST /api/stock-alerts — "Notify me" when a sold-out size is back.
export const POST = route(async (req) => {
  rateLimit(`alert:${clientIp(req)}`, 20, 60 * 60_000);
  const { variantId, email } = await parseBody(req, schema);
  if (!(await db.variant.findUnique({ where: { id: variantId } }))) throw new HttpError(404, 'Product not found.');
  await db.stockAlert.upsert({
    where: { variantId_email: { variantId, email } },
    create: { variantId, email },
    update: { notified: false },
  });
  return ok({ message: "We'll email you as soon as it's back." });
});
