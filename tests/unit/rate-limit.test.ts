import { describe, it, expect, beforeEach } from 'vitest';
import nextConfig from '../../next.config';
import {
  AUTH_RATE_LIMIT_MAX_ATTEMPTS,
  AUTH_RATE_LIMIT_WINDOW_MS,
  checkRateLimit,
  clearAllRateLimits,
  recordAuthFailure,
  resetAuthFailures,
} from '@/lib/rate-limit';
import { POST as studentLoginPost } from '@/app/api/auth/student-login/route';

describe('sliding-window auth rate limiter', () => {
  beforeEach(() => {
    clearAllRateLimits();
  });

  it('allows up to 5 failed attempts in 15 minutes and blocks the 6th with retryAfterSec > 0', () => {
    const key = 'student-login:ADA-2026:127.0.0.1';
    const start = 1_700_000_000_000;

    for (let i = 0; i < AUTH_RATE_LIMIT_MAX_ATTEMPTS; i += 1) {
      const check = checkRateLimit(key, {
        maxAttempts: AUTH_RATE_LIMIT_MAX_ATTEMPTS,
        windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
        now: start + i * 1_000,
      });
      expect(check.allowed).toBe(true);
      recordAuthFailure(key, {
        maxAttempts: AUTH_RATE_LIMIT_MAX_ATTEMPTS,
        windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
        now: start + i * 1_000,
      });
    }

    // 6th attempt within 15 minutes is blocked
    const blocked = checkRateLimit(key, {
      maxAttempts: AUTH_RATE_LIMIT_MAX_ATTEMPTS,
      windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
      now: start + 10_000,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    expect(blocked.retryAfterSec).toBeLessThanOrEqual(15 * 60);
  });

  it('allows attempts again once the 15-minute window elapses and resets cleanly on success', () => {
    const key = 'student-login:ADA-2026:10.0.0.5';
    const start = 1_700_000_000_000;

    for (let i = 0; i < 5; i += 1) {
      recordAuthFailure(key, {
        maxAttempts: 5,
        windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
        now: start,
      });
    }
    expect(
      checkRateLimit(key, {
        maxAttempts: 5,
        windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
        now: start + 60_000,
      }).allowed,
    ).toBe(false);

    // After 15 minutes + 1ms, window has elapsed
    expect(
      checkRateLimit(key, {
        maxAttempts: 5,
        windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
        now: start + AUTH_RATE_LIMIT_WINDOW_MS + 1,
      }).allowed,
    ).toBe(true);

    // Explicit reset on successful login clears failures immediately
    for (let i = 0; i < 5; i += 1) {
      recordAuthFailure(key, {
        maxAttempts: 5,
        windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
        now: start + 2_000_000,
      });
    }
    resetAuthFailures(key);
    expect(
      checkRateLimit(key, {
        maxAttempts: 5,
        windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
        now: start + 2_000_100,
      }).allowed,
    ).toBe(true);
  });

  it('returns HTTP 429 with Retry-After header from POST /api/auth/student-login after 5 failures', async () => {
    const key = 'student-login:ADA-2026:203.0.113.9';
    const now = Date.now();
    for (let i = 0; i < 5; i += 1) {
      recordAuthFailure(key, { now });
    }

    const req = new Request('http://localhost/api/auth/student-login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '203.0.113.9',
      },
      body: JSON.stringify({ studentCode: 'ada-2026', pin: '0000' }),
    });

    const res = await studentLoginPost(req);
    expect(res.status).toBe(429);
    const retryAfter = Number(res.headers.get('Retry-After'));
    expect(retryAfter).toBeGreaterThan(0);
  });
});

describe('Next.js security headers configuration', () => {
  it('configures nosniff, DENY framing, strict referrer, and self-only microphone permissions', async () => {
    expect(typeof nextConfig.headers).toBe('function');
    const rules = await nextConfig.headers!();
    const globalRule = rules.find((r) => r.source === '/(.*)');
    expect(globalRule).toBeDefined();

    const headerMap = new Map(
      (globalRule?.headers ?? []).map((h) => [h.key, h.value]),
    );
    expect(headerMap.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headerMap.get('X-Frame-Options')).toBe('DENY');
    expect(headerMap.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(headerMap.get('Permissions-Policy')).toBe(
      'microphone=(self), camera=(), geolocation=()',
    );
  });
});
