'use client';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { authenticate } from '@/app/actions';

export default function LoginForm() {
  const [signup, setSignup] = useState(false);
  const [error, action, busy] = useActionState(authenticate, '');
  return (
    <form className="box" action={action}>
      <img src="/img/logo.webp" alt="Navika Nest, crafts and gifts" />
      <div className="toggle">
        <button type="button" aria-pressed={!signup} onClick={() => setSignup(false)}>Log in</button>
        <button type="button" aria-pressed={signup} onClick={() => setSignup(true)}>Sign up</button>
      </div>
      <input type="hidden" name="mode" value={signup ? 'signup' : 'login'} />
      {signup && <><label>Full name<input name="name" required autoComplete="name" /></label><label>Mobile number<input name="phone" type="tel" pattern="[0-9]{10}" title="10-digit number" /></label></>}
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <label>Password<input name="password" type="password" required minLength={8} autoComplete={signup ? 'new-password' : 'current-password'} /></label>
      <button className="btn" disabled={busy}>{signup ? 'Create account' : 'Log in'}</button>
      {error && <p role="alert" className="bulk">{error}</p>}
      {!signup && <Link href="/forgot">Forgot your password?</Link>}
      <Link href="/">Continue as guest</Link>
    </form>
  );
}
