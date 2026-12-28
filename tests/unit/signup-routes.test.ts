import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthError } from '@/lib/auth/rbac';
import { clearAllRateLimits } from '@/lib/rate-limit';

vi.mock('@/db', () => ({ getDb: () => ({}) }));
vi.mock('@/lib/auth/session', () => ({ setSessionCookie: vi.fn() }));
vi.mock('@/lib/auth/pairing-service', () => ({
  registerParentAccount: vi.fn(async () => ({ user: { id: 'p1', email: 'p@example.com', role: 'parent', displayName: 'P' }, rawToken: 'token', expiresAt: new Date('2027-01-01') })),
  registerTeacherFromInvite: vi.fn(async () => { throw new AuthError(403, 'Invalid invite'); }),
}));
import { POST as parentPost } from '@/app/api/auth/parent/register/route';
import { POST as teacherPost } from '@/app/api/auth/teacher/register/route';
import { setSessionCookie } from '@/lib/auth/session';

function request(body: string, ip = '192.0.2.99') {
  return new Request('http://localhost/api/auth/register', { method: 'POST', headers: { 'x-forwarded-for': ip, 'content-type': 'application/json' }, body });
}

describe('signup routes', () => {
  beforeEach(() => { clearAllRateLimits(); vi.clearAllMocks(); });
  it('rejects malformed JSON without creating a session', async () => {
    expect((await parentPost(request('{'))).status).toBe(400);
    expect(setSessionCookie).not.toHaveBeenCalled();
  });
  it('sets the adult session after parent registration', async () => {
    const response = await parentPost(request('{}'));
    expect(response.status).toBe(201); expect(await response.json()).toMatchObject({ user: { role: 'parent' } });
    expect(setSessionCookie).toHaveBeenCalledWith('token', new Date('2027-01-01'));
  });
  it('rate limits repeated invalid teacher invites without setting a cookie', async () => {
    for (let n = 0; n < 5; n++) expect((await teacherPost(request('{}'))).status).toBe(403);
    expect((await teacherPost(request('{}'))).status).toBe(429);
    expect(setSessionCookie).not.toHaveBeenCalled();
  });
});
