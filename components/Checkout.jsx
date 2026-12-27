'use client';
import Link from 'next/link';
import { useState } from 'react';
import { confirmPayment, placeOrder } from '@/app/actions';
import { GIFT, SIZES, priceOf, rs, shippingFor } from '@/lib/shared';
import { BulkNote, useCart, useStore } from './Shop';

const loadRazorpay = () => new Promise((resolve, reject) => {
  if (window.Razorpay) return resolve();
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = resolve;
  s.onerror = () => { s.remove(); reject(new Error('blocked')); };
  document.body.append(s);
});

export default function Checkout({ online }) {
  const { cart, setCart, count } = useCart();
  const { products, user } = useStore();
  const [step, setStep] = useState(0);
  const [address, setAddress] = useState({ name: user?.name, email: user?.email, phone: user?.phone });
  const [method, setMethod] = useState(online ? 'online' : 'cod');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [orderId, setOrderId] = useState(null);
  if (!cart) return <main className="wrap flow" />;

  const lines = cart.map((l) => {
    const p = products.find((x) => x.id === l.id);
    return { ...l, p, img: p.variants.find((v) => v.name === l.color)?.img, total: priceOf(p, l.size) * l.qty };
  });
  const subtotal = lines.reduce((t, l) => t + l.total, 0);
  const shipping = shippingFor(subtotal);
  const total = subtotal + shipping;
  const done = (id) => { setOrderId(id); setCart([]); setStep(3); setBusy(false); };
  const fail = (message) => { setError(message); setBusy(false); };

  async function pay() {
    setBusy(true); setError('');
    try {
      if (method === 'online') await loadRazorpay();
      const order = await placeOrder({ lines: cart, address, method, total });
      if (order.error) return fail(order.error);
      if (method === 'cod') return done(order.id);
      new window.Razorpay({
        key: order.key, order_id: order.rzp, name: 'Navika Nest', description: `Order #${order.id}`, image: '/img/logo.webp',
        prefill: { name: address.name, email: address.email, contact: address.phone }, theme: { color: '#a8434a' },
        handler: async (response) => {
          try {
            const result = await confirmPayment(response);
            result.error ? fail(result.error) : done(result.id);
          } catch {
            fail('Payment received, but we lost the connection. Please do not pay again; we will confirm by email.');
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      }).open();
    } catch {
      fail('Could not reach the payment service. Check your connection and try again.');
    }
  }

  const field = (name, label, props = {}) => <label>{label}<input name={name} required defaultValue={address[name]} {...props} /></label>;
  const steps = <ol className="stepper" aria-label="Checkout steps">{['1 Bag', '2 Address', '3 Payment', '4 Done'].map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined}>{s}</li>)}</ol>;

  if (step === 3) return (
    <main className="wrap flow">{steps}<div className="box center"><h1>Thank you, order #{orderId} is placed</h1><p>We will confirm it and send your expected delivery date by email.</p><p className="gift">🎁 {GIFT}</p><Link className="btn" href="/">Keep browsing</Link></div></main>
  );
  if (!cart.length) return (
    <main className="wrap flow"><div className="box center"><h1>Your bag is empty</h1><p>Find something handmade to fill it.</p><Link className="btn" href="/#shop">Shop the collection</Link></div></main>
  );
  const methods = [
    ['online', 'Pay online', online ? 'UPI, cards and net banking, secured by Razorpay' : 'Not available yet', !online],
    ['cod', 'Cash on delivery', 'Pay when it arrives', false],
  ];
  return (
    <main className="wrap flow">
      {steps}
      <div className="flowCols">
        <div className="box panel">
          {count > 2 && <BulkNote />}
          {step === 0 && <>
            <h1>Your bag</h1>
            {lines.map((l, i) => (
              <div className="line" key={i}>
                <img src={l.img} alt="" />
                <div><b>{l.p.title}</b><div className="muted">{l.color} · {SIZES[l.size][0]} · Qty {l.qty}</div>{l.note && <div className="muted">{l.note}</div>}</div>
                <b>{rs(l.total)}</b>
                <button className="text" onClick={() => setCart(cart.filter((_, k) => k !== i))}>Remove</button>
              </div>
            ))}
            <button className="btn" onClick={() => setStep(1)}>Checkout</button>
          </>}
          {step === 1 && <form onSubmit={(e) => { e.preventDefault(); setAddress(Object.fromEntries(new FormData(e.currentTarget))); setStep(2); }}>
            <h1>Delivery address</h1>
            {field('name', 'Full name', { autoComplete: 'name' })}
            {field('email', 'Email (for order updates)', { type: 'email', autoComplete: 'email' })}
            {field('phone', 'Mobile number', { type: 'tel', pattern: '[0-9]{10}', title: '10-digit number', autoComplete: 'tel-national' })}
            {field('street', 'House, street and area', { autoComplete: 'street-address' })}
            <div className="three">{field('pin', 'PIN code', { pattern: '[0-9]{6}', title: '6 digits', inputMode: 'numeric', autoComplete: 'postal-code' })}{field('city', 'City', { autoComplete: 'address-level2' })}{field('state', 'State', { autoComplete: 'address-level1' })}</div>
            <div className="buttons"><button type="button" className="btn ghost" onClick={(e) => { setAddress(Object.fromEntries(new FormData(e.currentTarget.form))); setStep(0); }}>Back</button><button className="btn grow">Continue to payment</button></div>
          </form>}
          {step === 2 && <>
            <h1>Payment</h1>
            {methods.map(([k, name, hint, off]) => <button key={k} className="method" disabled={off} aria-pressed={method === k} onClick={() => setMethod(k)}><strong>{name}</strong>{hint}</button>)}
            <p className="gift">🎁 {GIFT}</p>
            {error && <p role="alert" className="bulk">{error}</p>}
            <div className="buttons">
              <button className="btn ghost" onClick={() => setStep(1)}>Back</button>
              <button className="btn grow" disabled={busy} onClick={pay}>{busy ? 'Please wait…' : `${method === 'cod' ? 'Place order' : 'Pay'} · ${rs(total)}`}</button>
            </div>
          </>}
        </div>
        <aside className="box summary" aria-label="Order summary">
          <h2>Order summary</h2>
          <div><span>Subtotal</span><span>{rs(subtotal)}</span></div>
          <div><span>Shipping</span><span>{shipping ? rs(shipping) : 'Free'}</span></div>
          <div className="total"><span>Total</span><span>{rs(total)}</span></div>
          <p className="muted">Free shipping above ₹1,999.</p>
        </aside>
      </div>
    </main>
  );
}
