/**
 * Shared request guards for API routes.
 *
 * - isSameOrigin: blocks cross-site form posts (CSRF) by checking Origin and
 *   Sec-Fetch-Site. Requests without either header (server-to-server, curl)
 *   are allowed because browsers always send at least one on cross-site POSTs.
 * - getClientIp: reads the proxy headers set by the host.
 * - rateLimit: small fixed-window limiter kept in process memory. It protects
 *   a single Node process (the normal `next start` deployment). If the app is
 *   ever scaled to several processes, move the counters to the database.
 */
import { NextResponse } from 'next/server';

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      const originUrl = new URL(origin);
      const host = request.headers.get('host') ?? request.headers.get('x-forwarded-host');
      if (!host || originUrl.host !== host) return false;
    } catch {
      return false;
    }
  }

  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') return false;

  return true;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

export function crossOriginResponse(): NextResponse {
  return NextResponse.json(
    { success: false, message: 'Invalid request origin.' },
    { status: 403, headers: { 'Cache-Control': 'no-store' } }
  );
}

type Bucket = { count: number; resetAt: number };

const globalForLimit = globalThis as unknown as { __rubysRateLimit?: Map<string, Bucket> };
const buckets: Map<string, Bucket> = globalForLimit.__rubysRateLimit ?? new Map();
globalForLimit.__rubysRateLimit = buckets;

let lastSweep = 0;

/** Returns true when the request is allowed, false when the limit is reached. */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (now - lastSweep > 60_000) {
    lastSweep = now;
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey);
    }
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export function rateLimitResponse(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    { success: false, message: 'Too many requests. Please wait a moment and try again.' },
    {
      status: 429,
      headers: { 'Cache-Control': 'no-store', 'Retry-After': String(retryAfterSeconds) },
    }
  );
}

/** Guard for public state-changing JSON endpoints: CSRF check + per-IP rate limit. */
export function guardPublicPost(
  request: Request,
  bucket: string,
  limit: number,
  windowSeconds: number
): NextResponse | null {
  if (!isSameOrigin(request)) return crossOriginResponse();
  const ip = getClientIp(request);
  if (!rateLimit(`${bucket}:${ip}`, limit, windowSeconds * 1000)) {
    return rateLimitResponse(windowSeconds);
  }
  return null;
}
