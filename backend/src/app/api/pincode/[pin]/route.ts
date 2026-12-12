import { HttpError, ok, route, clientIp } from '@/lib/http';
import { deliveryInfo, isValidPincode, lookupCity } from '@/lib/pincode';
import { rateLimit } from '@/lib/rate-limit';

// GET /api/pincode/641002 → state, city, COD availability and delivery estimate
export const GET = route<{ params: Promise<{ pin: string }> }>(async (req, { params }) => {
  rateLimit(`pin:${clientIp(req)}`, 60, 60_000);
  const { pin } = await params;
  if (!isValidPincode(pin)) throw new HttpError(400, 'Enter a valid 6-digit pincode.');
  const info = deliveryInfo(pin);
  const looked = info.serviceable ? await lookupCity(pin) : { city: null, state: null };
  return ok({ ...info, city: looked.city, state: looked.state ?? info.state });
});
