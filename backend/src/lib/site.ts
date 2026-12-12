import { db } from './db';

export const DEFAULT_SETTINGS = {
  announcements: ['Free shipping above ₹999', 'Cash on Delivery available', 'Easy 7-day exchange'],
  contact: {
    email: 'hello@kayalclothing.in',
    phone: '+91 98765 43210',
    whatsapp: '919876543210',
    address: '12, Kamaraj Road, R.S. Puram, Coimbatore, Tamil Nadu 641002',
    hours: 'Mon–Sat, 10:00 am – 7:00 pm',
    instagram: 'https://www.instagram.com/kayalclothing',
    facebook: 'https://www.facebook.com/kayalclothing',
    youtube: 'https://www.youtube.com/@kayalclothing',
  },
  stats: { ratingAvg: 4.7, ratingCount: 512 },
};

export type SiteSettings = typeof DEFAULT_SETTINGS;

export async function getSettings(): Promise<SiteSettings> {
  const rows = await db.siteSetting.findMany();
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    try {
      out[r.key] = JSON.parse(r.value);
    } catch {
      /* keep default */
    }
  }
  return out as SiteSettings;
}

export async function saveSetting(key: keyof SiteSettings, value: unknown) {
  await db.siteSetting.upsert({ where: { key }, create: { key, value: JSON.stringify(value) }, update: { value: JSON.stringify(value) } });
}
