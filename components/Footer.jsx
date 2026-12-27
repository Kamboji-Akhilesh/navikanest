'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { subscribe } from '@/app/actions';
import { slug, whatsapp } from '@/lib/shared';
import { useStore } from './Shop';

export default function Footer() {
  const { products, instagram: insta, number } = useStore();
  const [subscribed, subscribeAction, busy] = useActionState(subscribe, '');
  const send = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    window.open(whatsapp(number, `Hi Navika Nest, I am ${f.get('name')}.\n${f.get('message')}`), '_blank', 'noopener');
  };
  return (
    <footer id="contact">
      <div className="scallop" style={{ '--c': '#fef9ed' }} />
      <div className="wrap footIn">
        <div className="footCols">
          <form className="box" action={subscribeAction}>
            <h2>New in the nest</h2>
            <p>Get an email when new pieces are added.</p>
            <label>Email for updates<input name="email" type="email" required autoComplete="email" /></label>
            <button className="btn" disabled={busy}>Notify me</button>
            {subscribed && <p role="status">{subscribed}</p>}
          </form>
          <form className="box" onSubmit={send}>
            <h2>Contact us</h2>
            <label>Your name<input name="name" required autoComplete="name" /></label>
            <label>Message<textarea name="message" rows="3" required /></label>
            <button className="btn">Send on WhatsApp</button>
          </form>
          <div>
            <h2>Say hello</h2>
            {insta && <a className="insta" href={`https://instagram.com/${insta}`} target="_blank" rel="noopener noreferrer">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#a8434a" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" /></svg>
              @{insta}
            </a>}
            <details><summary>Can I order a custom design?</summary><p>Yes. Send us your idea, colours and date needed.</p></details>
            <details><summary>Do you take bulk or return-gift orders?</summary><p>Yes, for weddings, festivals and parties. Ask us early.</p></details>
            <details><summary>How long does an order take?</summary><p>5 to 7 days to make, then 3 to 6 days to deliver.</p></details>
          </div>
        </div>
        <nav aria-label="Sections" className="footNav">{[...new Set(products.map((p) => p.section))].map((s) => <Link key={s} href={`/#sec-${slug(s)}`}>{s}</Link>)}</nav>
        <div className="fine">© 2026 Navika Nest · <Link href="/policies">Shipping, returns and privacy</Link></div>
      </div>
    </footer>
  );
}
