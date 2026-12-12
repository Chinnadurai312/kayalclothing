import { NextResponse, type NextRequest } from 'next/server';

// CORS for the Angular storefront when it is served from a different origin.
// In local development the Angular dev server proxies /api, so requests are same-origin.
export function proxy(req: NextRequest) {
  const origin = req.headers.get('origin');
  const allowed = (process.env.FRONTEND_ORIGIN ?? 'http://localhost:4200').split(',').map((s) => s.trim());
  const corsHeaders: Record<string, string> =
    origin && allowed.includes(origin)
      ? {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '86400',
          Vary: 'Origin',
        }
      : {};

  if (req.method === 'OPTIONS') return new NextResponse(null, { status: 204, headers: corsHeaders });

  const res = NextResponse.next();
  for (const [k, v] of Object.entries(corsHeaders)) res.headers.set(k, v);
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return res;
}

export const config = { matcher: '/api/:path*' };
