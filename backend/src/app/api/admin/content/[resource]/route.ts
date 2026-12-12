// /api/admin/content/{banners|testimonials|reels|coupons|collections}
import { createHandler, listHandler } from '@/lib/admin-crud';

export const GET = listHandler;
export const POST = createHandler;
