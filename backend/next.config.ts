import type { NextConfig } from 'next';

// API-only Next.js app. The storefront is the Angular app in ../frontend.
const nextConfig: NextConfig = {
  poweredByHeader: false,
};

export default nextConfig;
