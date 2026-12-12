import { z } from 'zod';
import { ok, parseBody, route } from '@/lib/http';
import { requireAdmin } from '@/lib/auth';
import { getSettings, saveSetting } from '@/lib/site';

export const GET = route(async (req) => {
  await requireAdmin(req);
  return ok(await getSettings());
});

const schema = z.object({
  announcements: z.array(z.string().trim().min(2).max(120)).max(6).optional(),
  contact: z
    .object({
      email: z.string().email(),
      phone: z.string().max(30),
      whatsapp: z.string().regex(/^\d{10,15}$/),
      address: z.string().max(300),
      hours: z.string().max(100),
      instagram: z.string().max(200),
      facebook: z.string().max(200),
      youtube: z.string().max(200),
    })
    .optional(),
  stats: z.object({ ratingAvg: z.number().min(0).max(5), ratingCount: z.number().int().min(0) }).optional(),
});

export const PUT = route(async (req) => {
  await requireAdmin(req);
  const body = await parseBody(req, schema);
  for (const [key, value] of Object.entries(body)) if (value !== undefined) await saveSetting(key as keyof typeof body, value);
  return ok(await getSettings());
});
