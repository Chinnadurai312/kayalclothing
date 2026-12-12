// Cloudflare Worker for the Kayal storefront.
//
// Static files (the Angular build) are served by Workers Assets, configured in
// wrangler.jsonc. This script only sees /api/* and /sitemap.xml and forwards
// them to the backend at API_ORIGIN. The browser then talks to a single
// origin, so the API needs no CORS setup for the storefront.

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isApi = url.pathname.startsWith('/api/');
    const isSitemap = url.pathname === '/sitemap.xml';
    if (!isApi && !isSitemap) return env.ASSETS.fetch(request);

    const origin = (env.API_ORIGIN || '').replace(/\/+$/, '');
    if (!origin) {
      return Response.json(
        { error: 'The store API is not connected yet. Set API_ORIGIN for this Worker.' },
        { status: 503, headers: { 'cache-control': 'no-store' } },
      );
    }

    const target = new URL(isSitemap ? '/api/sitemap' : url.pathname + url.search, origin);
    const headers = new Headers(request.headers);
    // The API rate-limits by client IP; pass the real one along.
    const ip = request.headers.get('cf-connecting-ip');
    if (ip) headers.set('x-forwarded-for', ip);
    headers.set('x-forwarded-host', url.host);
    headers.set('x-forwarded-proto', url.protocol.replace(':', ''));
    headers.delete('host');

    try {
      return await fetch(target, {
        method: request.method,
        headers,
        body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
        redirect: 'manual',
      });
    } catch {
      return Response.json({ error: 'The store API could not be reached.' }, { status: 502 });
    }
  },
};
