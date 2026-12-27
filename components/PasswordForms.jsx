'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { requestReset, resetPassword } from '@/app/actions';

export function ForgotForm() {
  const [message, action, busy] = useActionState(requestReset, '');
  return (
    <form className="box" action={action}>
      <h1>Forgot password</h1>
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <button className="btn" disabled={busy}>Email me a reset link</button>
      {message && <p role="status" className="bulk">{message}</p>}
      <Link href="/account">Back to log in</Link>
    </form>
  );
}

export function ResetForm({ token }) {
  const [error, action, busy] = useActionState(resetPassword, '');
  return (
    <form className="box" action={action}>
      <h1>New password</h1>
      <input type="hidden" name="token" value={token} />
      <label>Password<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
      <button className="btn" disabled={busy}>Save password</button>
      {error && <p role="alert" className="bulk">{error}</p>}
      <Link href="/forgot">Ask for a new link</Link>
    </form>
  );
}
