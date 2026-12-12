// Production settings. The storefront and API are expected on the same domain
// (e.g. Vercel rewrites /api/* to the Next.js backend). If the API lives on another
// domain, set apiBase to its full URL, e.g. 'https://api.kayalclothing.in/api'.
export const environment = {
  production: true,
  apiBase: '/api',
  siteUrl: 'https://kayalclothing.in',
  ga4Id: '', // e.g. 'G-XXXXXXXXXX'
  metaPixelId: '', // e.g. '1234567890'
};
