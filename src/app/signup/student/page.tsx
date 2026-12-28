import Link from 'next/link';
export default function StudentSignupPage() {
  return <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-5 py-12">
    <h1 className="text-3xl font-bold text-slate-900">Ready for your adventure?</h1>
    <p className="mt-4 text-slate-700">Ask your parent or teacher to create your student profile and give you a student code and four-digit PIN.</p>
    <Link className="mt-6 rounded-xl bg-indigo-700 px-5 py-3 text-center font-bold text-white" href="/play-login">Go to student login</Link>
    <p className="mt-5 text-slate-700">They can also share a pairing link. Open that link on your device to sign in; it expires after 15 minutes.</p>
    <Link className="mt-6 text-indigo-700 underline" href="/signup">Back to signup choices</Link>
  </main>;
}
