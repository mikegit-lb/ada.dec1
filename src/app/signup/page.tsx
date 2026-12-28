import Link from 'next/link';

export default function SignupPage() {
  return <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-5 py-12">
    <h1 className="text-3xl font-bold text-slate-900">Join Luna’s English Adventure</h1>
    <p className="mt-3 text-slate-600">Choose how you’ll use Luna’s English Adventure.</p>
    <div className="mt-8 grid gap-4">
      <Link className="rounded-2xl border border-indigo-200 bg-white p-5 hover:bg-indigo-50" href="/signup/parent"><strong>Parent</strong><span className="mt-1 block text-slate-600">Create an account and add your child.</span></Link>
      <Link className="rounded-2xl border border-indigo-200 bg-white p-5 hover:bg-indigo-50" href="/signup/teacher"><strong>Teacher</strong><span className="mt-1 block text-slate-600">Join with an invitation code.</span></Link>
      <Link className="rounded-2xl border border-indigo-200 bg-white p-5 hover:bg-indigo-50" href="/signup/student"><strong>Student</strong><span className="mt-1 block text-slate-600">Start with your student code or pairing link.</span></Link>
    </div>
    <Link className="mt-6 text-indigo-700 underline" href="/login">Already have an adult account? Sign in</Link>
  </main>;
}
