// Pincode lookup and delivery estimates.
// State is worked out offline from the pincode prefix. City comes from the
// public India Post API when reachable; if not, the customer types it.

const PREFIX_STATES: [string, string][] = [
  // Longer prefixes first so they win over shorter ones.
  ['403', 'Goa'],
  ['605', 'Puducherry'],
  ['682', 'Kerala'],
  ['737', 'Sikkim'],
  ['744', 'Andaman and Nicobar Islands'],
  ['160', 'Chandigarh'],
  ['246', 'Uttarakhand'], ['247', 'Uttarakhand'], ['248', 'Uttarakhand'], ['249', 'Uttarakhand'], ['263', 'Uttarakhand'],
  ['11', 'Delhi'],
  ['12', 'Haryana'], ['13', 'Haryana'],
  ['14', 'Punjab'], ['15', 'Punjab'],
  ['17', 'Himachal Pradesh'],
  ['18', 'Jammu and Kashmir'], ['19', 'Jammu and Kashmir'],
  ['20', 'Uttar Pradesh'], ['21', 'Uttar Pradesh'], ['22', 'Uttar Pradesh'], ['23', 'Uttar Pradesh'],
  ['24', 'Uttar Pradesh'], ['25', 'Uttar Pradesh'], ['26', 'Uttar Pradesh'], ['27', 'Uttar Pradesh'], ['28', 'Uttar Pradesh'],
  ['30', 'Rajasthan'], ['31', 'Rajasthan'], ['32', 'Rajasthan'], ['33', 'Rajasthan'], ['34', 'Rajasthan'],
  ['36', 'Gujarat'], ['37', 'Gujarat'], ['38', 'Gujarat'], ['39', 'Gujarat'],
  ['40', 'Maharashtra'], ['41', 'Maharashtra'], ['42', 'Maharashtra'], ['43', 'Maharashtra'], ['44', 'Maharashtra'],
  ['45', 'Madhya Pradesh'], ['46', 'Madhya Pradesh'], ['47', 'Madhya Pradesh'], ['48', 'Madhya Pradesh'],
  ['49', 'Chhattisgarh'],
  ['50', 'Telangana'],
  ['51', 'Andhra Pradesh'], ['52', 'Andhra Pradesh'], ['53', 'Andhra Pradesh'],
  ['56', 'Karnataka'], ['57', 'Karnataka'], ['58', 'Karnataka'], ['59', 'Karnataka'],
  ['60', 'Tamil Nadu'], ['61', 'Tamil Nadu'], ['62', 'Tamil Nadu'], ['63', 'Tamil Nadu'], ['64', 'Tamil Nadu'],
  ['67', 'Kerala'], ['68', 'Kerala'], ['69', 'Kerala'],
  ['70', 'West Bengal'], ['71', 'West Bengal'], ['72', 'West Bengal'], ['73', 'West Bengal'], ['74', 'West Bengal'],
  ['75', 'Odisha'], ['76', 'Odisha'], ['77', 'Odisha'],
  ['78', 'Assam'],
  ['79', 'North Eastern States'],
  ['80', 'Bihar'], ['81', 'Jharkhand'], ['82', 'Jharkhand'], ['83', 'Jharkhand'], ['84', 'Bihar'], ['85', 'Bihar'],
];

const SOUTH = ['Tamil Nadu', 'Puducherry', 'Kerala', 'Karnataka', 'Andhra Pradesh', 'Telangana'];
const REMOTE = ['Jammu and Kashmir', 'North Eastern States', 'Andaman and Nicobar Islands', 'Sikkim', 'Assam'];
// Areas where our courier partners do not collect cash.
const NO_COD = ['Jammu and Kashmir', 'Andaman and Nicobar Islands', 'North Eastern States'];

export function isValidPincode(pin: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pin);
}

export function stateForPincode(pin: string): string | null {
  for (const [prefix, state] of PREFIX_STATES) if (pin.startsWith(prefix)) return state;
  return null;
}

export interface PincodeInfo {
  pincode: string;
  serviceable: boolean;
  state: string | null;
  city: string | null;
  codAvailable: boolean;
  minDays: number;
  maxDays: number;
  estimatedFrom: string; // ISO date
  estimatedTo: string;
}

function addBusinessDays(from: Date, days: number): Date {
  const d = new Date(from);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) added++; // couriers deliver Mon–Sat
  }
  return d;
}

export function deliveryInfo(pin: string, now = new Date()): PincodeInfo {
  const state = isValidPincode(pin) ? stateForPincode(pin) : null;
  const serviceable = state !== null;
  const [minDays, maxDays] = !state
    ? [0, 0]
    : state === 'Tamil Nadu' || state === 'Puducherry'
      ? [2, 3]
      : SOUTH.includes(state)
        ? [3, 5]
        : REMOTE.includes(state)
          ? [7, 10]
          : [4, 7];
  return {
    pincode: pin,
    serviceable,
    state,
    city: null,
    codAvailable: serviceable && !NO_COD.includes(state!),
    minDays,
    maxDays,
    estimatedFrom: addBusinessDays(now, minDays).toISOString(),
    estimatedTo: addBusinessDays(now, maxDays).toISOString(),
  };
}

const cityCache = new Map<string, { city: string | null; state: string | null }>();

/** Best-effort city lookup from the public India Post API, with a short timeout. */
export async function lookupCity(pin: string): Promise<{ city: string | null; state: string | null }> {
  if (cityCache.has(pin)) return cityCache.get(pin)!;
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: AbortSignal.timeout(2500) });
    const data = (await res.json()) as Array<{ Status: string; PostOffice?: Array<{ District: string; State: string }> }>;
    const po = data?.[0]?.Status === 'Success' ? data[0].PostOffice?.[0] : undefined;
    const result = { city: po?.District ?? null, state: po?.State ?? null };
    cityCache.set(pin, result);
    return result;
  } catch {
    return { city: null, state: null };
  }
}
