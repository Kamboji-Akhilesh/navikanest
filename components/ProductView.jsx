'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { SIZES, priceOf, rs, slug, whatsapp } from '@/lib/shared';
import { BulkNote, ProductCard, Row, useCart, useStore } from './Shop';

export default function ProductView({ id, initial }) {
  const { products, number } = useStore();
  const p = products.find((x) => x.id === id);
  const router = useRouter();
  const { cart, setCart, count } = useCart();
  const [v, setV] = useState(initial);
  const [size, setSize] = useState(0);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [added, setAdded] = useState(false);
  const change = (set) => (value) => { set(value); setAdded(false); };
  const color = p.variants[v];
  const add = () => { setCart([...cart, { id, color: color.name, size, qty, note: note.trim() }]); setAdded(true); };
  const buy = () => { if (!added) add(); router.push('/checkout'); };
  const ask = `Hi Navika Nest, I have a question about the ${p.title} (${color.name}, ${SIZES[size][0]}).`;
  return (
    <main className="wrap product">
      <Link href={`/#sec-${slug(p.section)}`} className="back">‹ Back to {p.section}</Link>
      <div className="productCols">
        <div>
          <img className="mainImg" src={color.img} alt={`${p.title} in ${color.name}`} />
          <div className="thumbs">
            {p.variants.map((t, i) => <button key={t.name} aria-label={t.name} aria-pressed={i === v} onClick={() => change(setV)(i)}><img src={t.img} alt="" /></button>)}
          </div>
          {p.note && <p className="muted">{p.note}</p>}
        </div>
        <div className="info">
          <div>
            <div className="kicker green">{p.section.toUpperCase()}</div>
            <h1>{p.title}</h1>
            <p className="muted">{p.blurb} Colour: {color.name}</p>
          </div>
          <div><span className="bigPrice">{rs(priceOf(p, size))}</span> <span className="muted">incl. taxes</span></div>
          <div><b>Size</b><div className="sizes">{SIZES.map(([label], i) => <button key={label} aria-pressed={i === size} onClick={() => change(setSize)(i)}>{label} · {rs(priceOf(p, i))}</button>)}</div></div>
          <label>Personalise (names, date or message)<input value={note} maxLength={200} onChange={(e) => change(setNote)(e.target.value)} placeholder="e.g. Asha and Ravi, 12-02-2027" /></label>
          <div className="qty">
            <b>Quantity</b>
            <button aria-label="Decrease quantity" onClick={() => change(setQty)(Math.max(1, qty - 1))}>−</button>
            <span>{qty}</span>
            <button aria-label="Increase quantity" onClick={() => change(setQty)(Math.min(99, qty + 1))}>+</button>
          </div>
          {count + (added ? 0 : qty) > 2 && <BulkNote />}
          <div className="buyrow">
            <button className="btn ghost" disabled={!cart} onClick={add}>{added ? 'Added to bag ✓' : 'Add to bag'}</button>
            <button className="btn" disabled={!cart} onClick={buy}>Buy now</button>
          </div>
          <a className="btn wa" href={whatsapp(number, ask)} target="_blank" rel="noopener noreferrer">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2c0 1.300.9 2.500 1.100 2.700.1.2 1.800 2.800 4.400 3.900 1.600.7 2.300.8 3.100.6.5-.1 1.500-.6 1.700-1.200.2-.6.2-1.100.2-1.200-.1-.1-.3-.2-.5-.3z" /></svg>
            Chat with us on WhatsApp
          </a>
          <div className="box details">
            <details open><summary>Product details</summary><p>Material: {p.material}<br />Base size: {p.dim}<br />Handmade, so small variations are part of the charm.</p></details>
            <details><summary>Making time and shipping</summary><p>Made in 5 to 7 days. Delivery in 3 to 6 days after dispatch.</p></details>
            <details><summary>Care and returns</summary><p>Wipe with a soft dry cloth and keep away from water and direct sun. Personalised pieces cannot be returned unless damaged in transit.</p></details>
          </div>
        </div>
      </div>
      <Row heading={<h2>You may also like</h2>}>{products.filter((x) => x.id !== id).map((x) => <ProductCard key={x.id} p={x} />)}</Row>
    </main>
  );
}
