import { z } from 'zod';
import { ok, parseBody, route, HttpError } from '@/lib/http';
import { getUser } from '@/lib/auth';
import { priceCart } from '@/lib/pricing';
import { cartLineSchema, findCoupon, isFirstOrder, resolveCart } from '@/lib/orders';
import { deliveryInfo, isValidPincode } from '@/lib/pincode';

const schema = z.object({
  lines: z.array(cartLineSchema).max(30),
  couponCode: z.string().trim().max(40).optional().nullable(),
  paymentMethod: z.enum(['COD', 'RAZORPAY']).optional(),
  pincode: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
});

// POST /api/cart/price — the single source of truth for cart totals.
export const POST = route(async (req) => {
  const body = await parseBody(req, schema);
  const user = await getUser(req);
  const { lines, problems } = await resolveCart(body.lines);

  let coupon = null;
  let couponError: string | null = null;
  try {
    coupon = await findCoupon(body.couponCode);
  } catch (e) {
    if (e instanceof HttpError) couponError = e.message;
    else throw e;
  }
  const pin = body.pincode && isValidPincode(body.pincode) ? deliveryInfo(body.pincode) : null;
  const first = await isFirstOrder(body.email ?? user?.email, body.phone ?? user?.phone, user?.id);

  const totals = priceCart({
    lines,
    coupon,
    paymentMethod: body.paymentMethod,
    isFirstOrder: first,
    codAvailableForPincode: pin ? pin.codAvailable : undefined,
  });

  return ok({
    lines: lines.map((l) => ({ ...l, lineTotal: l.price * l.qty, available: l.stock >= l.qty })),
    totals: { ...totals, couponError: totals.couponError ?? couponError },
    problems,
  });
});
