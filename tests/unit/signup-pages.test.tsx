import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import SignupPage from '@/app/signup/page';
import ParentSignupPage from '@/app/signup/parent/page';
import TeacherSignupPage from '@/app/signup/teacher/page';
import StudentSignupPage from '@/app/signup/student/page';

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
beforeEach(() => { vi.clearAllMocks(); });

function fillAdult() {
  fireEvent.change(screen.getByLabelText(/name/i), { target: { value: 'Ada Parent' } });
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'ada@example.com' } });
  fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'Password123!' } });
}

describe('signup pages', () => {
  it('shows parent, teacher, and student paths', () => {
    render(<SignupPage />);
    expect(screen.getByRole('link', { name: /parent/i })).toHaveAttribute('href', '/signup/parent');
    expect(screen.getByRole('link', { name: /teacher/i })).toHaveAttribute('href', '/signup/teacher');
    expect(screen.getByRole('link', { name: /student/i })).toHaveAttribute('href', '/signup/student');
  });
  it('posts parent fields and redirects after success', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true }); vi.stubGlobal('fetch', fetcher);
    render(<ParentSignupPage />); fillAdult(); fireEvent.click(screen.getByRole('button', { name: /create/i }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/dashboard'));
    expect(fetcher).toHaveBeenCalledWith('/api/auth/parent/register', expect.objectContaining({ method: 'POST', body: JSON.stringify({ displayName: 'Ada Parent', email: 'ada@example.com', password: 'Password123!' }) }));
  });
  it('requires a teacher invite and posts it to the teacher endpoint', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true }); vi.stubGlobal('fetch', fetcher);
    render(<TeacherSignupPage />); fillAdult(); fireEvent.click(screen.getByRole('button', { name: /create/i }));
    expect(fetcher).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/invite/i), { target: { value: 'INVITE123' } });
    fireEvent.click(screen.getByRole('button', { name: /create/i }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/dashboard'));
    expect(fetcher).toHaveBeenCalledWith('/api/auth/teacher/register', expect.objectContaining({ body: JSON.stringify({ displayName: 'Ada Parent', email: 'ada@example.com', password: 'Password123!', inviteCode: 'INVITE123' }) }));
  });
  it('shows server errors without navigating', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'Invite expired' }) }));
    render(<TeacherSignupPage />); fillAdult(); fireEvent.change(screen.getByLabelText(/invite/i), { target: { value: 'bad' } });
    fireEvent.click(screen.getByRole('button', { name: /create/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invite expired'); expect(router.push).not.toHaveBeenCalled();
  });
  it('routes student activation to code/PIN login and pairing help', () => {
    render(<StudentSignupPage />);
    expect(screen.getByRole('link', { name: /student login/i })).toHaveAttribute('href', '/play-login');
    expect(screen.getByText(/pairing link/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
  });
});
