import { db } from '@/lib/db';
import { ok, route } from '@/lib/http';
import { getSettings } from '@/lib/site';
import { STORE } from '@/lib/config';

// Data every page needs: navigation, announcement bar, contact details, store rules.
export const GET = route(async () => {
  const [settings, collections] = await Promise.all([
    getSettings(),
    db.collection.findMany({ orderBy: { sortOrder: 'asc' }, select: { slug: true, title: true, image: true, showInNav: true, isCategory: true } }),
  ]);
  return ok({
    ...settings,
    collections,
    rules: {
      freeShippingThreshold: STORE.freeShippingThreshold,
      shippingFee: STORE.shippingFee,
      codFee: STORE.codFee,
      codMaxOrder: STORE.codMaxOrder,
      returnWindowDays: STORE.returnWindowDays,
    },
  });
});
