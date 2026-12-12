import { HttpError } from './http';

// Simple fixed-window limiter kept in memory. Good for one server instance;
// on serverless or multiple instances, back it with Redis (e.g. Upstash).
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count++;
  if (bucket.count > limit) {
    const wait = Math.ceil((bucket.resetAt - now) / 1000);
    throw new HttpError(429, `Too many attempts. Please try again in ${wait} seconds.`);
  }
}

export function resetRateLimits() {
  buckets.clear();
}
