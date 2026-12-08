export const AUTH_RATE_LIMIT_MAX_ATTEMPTS = 5;
export const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export interface RateLimitOptions {
  maxAttempts?: number;
  windowMs?: number;
  now?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

const failureBuckets = new Map<string, number[]>();

function getActiveTimestamps(key: string, windowMs: number, now: number): number[] {
  const existing = failureBuckets.get(key);
  if (!existing || existing.length === 0) {
    return [];
  }
  const cutoff = now - windowMs;
  const active = existing.filter((ts) => ts > cutoff);
  if (active.length === 0) {
    failureBuckets.delete(key);
  } else if (active.length !== existing.length) {
    failureBuckets.set(key, active);
  }
  return active;
}

export function checkRateLimit(
  key: string,
  opts: RateLimitOptions = {},
): RateLimitResult {
  const maxAttempts = opts.maxAttempts ?? AUTH_RATE_LIMIT_MAX_ATTEMPTS;
  const windowMs = opts.windowMs ?? AUTH_RATE_LIMIT_WINDOW_MS;
  const now = opts.now ?? Date.now();

  const active = getActiveTimestamps(key, windowMs, now);
  if (active.length >= maxAttempts) {
    const oldest = active[0] ?? now;
    const retryAfterMs = Math.max(1_000, oldest + windowMs - now);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil(retryAfterMs / 1_000),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxAttempts - active.length),
    retryAfterSec: 0,
  };
}

export function recordAuthFailure(
  key: string,
  opts: RateLimitOptions = {},
): RateLimitResult {
  const maxAttempts = opts.maxAttempts ?? AUTH_RATE_LIMIT_MAX_ATTEMPTS;
  const windowMs = opts.windowMs ?? AUTH_RATE_LIMIT_WINDOW_MS;
  const now = opts.now ?? Date.now();

  const active = getActiveTimestamps(key, windowMs, now);
  active.push(now);
  failureBuckets.set(key, active);

  return checkRateLimit(key, { maxAttempts, windowMs, now });
}

export function resetAuthFailures(key: string): void {
  failureBuckets.delete(key);
}

export function clearAllRateLimits(): void {
  failureBuckets.clear();
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) {
      return first;
    }
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) {
    return realIp;
  }
  return 'unknown';
}
