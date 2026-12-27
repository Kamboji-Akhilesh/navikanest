'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { rs, priceOf } from '@/lib/shared';


const Cart = createContext();
export const useCart = () => useContext(Cart);
const Store = createContext();
// products, the signed-in user and shop contacts, loaded on the server
export const useStore = () => useContext(Store);
export const StoreProvider = ({ value, children }) => <Store.Provider value={value}>{children}</Store.Provider>;

export function CartProvider({ children }) {
  const { products } = useStore();
  const [saved, setCart] = useState(null); // null until read from this browser
  useEffect(() => {
    let stored = [];
    try { stored = JSON.parse(localStorage.getItem('nn-cart')); } catch {}
    setCart(Array.isArray(stored) ? stored : []);
  }, []);
  // lines for hidden or removed products are dropped, also when the catalogue changes mid-visit
  const cart = saved && saved.filter((l) => [0, 1, 2].includes(l?.size) && Number.isInteger(l.qty) && l.qty > 0 && l.qty < 100 &&
    products.find((p) => p.id === l.id)?.variants.some((v) => v.name === l.color));
  useEffect(() => { if (cart) localStorage.setItem('nn-cart', JSON.stringify(cart)); }, [saved, products]);
  const count = (cart || []).reduce((t, l) => t + l.qty, 0);
  return <Cart.Provider value={{ cart, setCart, count }}>{children}</Cart.Provider>;
}

export function BulkNote() {
  return <p role="status" className="bulk">Bulk order: delivery time may vary. We will confirm your date after you order.</p>;
}

export function ProductCard({ p, v = 0 }) {
  const { name, img } = p.variants[v];
  return (
    <Link href={`/product/${p.id}/${v}`} className="card">
      <span className="pic"><img src={img} alt={`${p.title} in ${name}`} loading="lazy" /></span>
      <span className="cardText">
        <b>{p.title}</b>
        <span className="muted">{name}</span>
        <span className="price">{rs(priceOf(p))}</span>
      </span>
    </Link>
  );
}

export function Row({ children, id, heading, className = '' }) {
  const ref = useRef(null);
  const slide = (dir) => ref.current.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return (
    <section id={id} className={`wrap block reveal ${className}`}>
      <div className="rowHead">
        {heading}
        <div className="arrows">
          <button aria-label="Previous" onClick={() => slide(-1)}>‹</button>
          <button aria-label="Next" onClick={() => slide(1)}>›</button>
        </div>
      </div>
      <div className="row" ref={ref}>{children}</div>
    </section>
  );
}

const icons = {
  Home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z',
  Crafts: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  Bag: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 016 0v2',
  Account: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',
};

export function Header() {
  const { count } = useCart();
  const { user } = useStore();
  return (
    <>
      <div className="announce">Handmade to order · Personalise any piece · Shipping across India</div>
      <header className="top">
        <div className="wrap topIn">
          <Link href="/" className="brand"><img src="/img/logo.webp" alt="" /><span className="script">Navika Nest</span></Link>
          <nav aria-label="Main" className="mainNav">
            <Link href="/#shop">Shop</Link><Link href="/#sections">Sections</Link><Link href="#contact">Contact</Link>
          </nav>
          <div className="actions">
            <Link href="/account" className="btn ghost">{user ? 'My account' : 'Log in'}</Link>
            <Link href="/checkout" className="btn">Bag ({count})</Link>
          </div>
        </div>
      </header>
    </>
  );
}

export function TabBar() {
  const path = usePathname();
  const { count } = useCart();
  const tabs = [['Home', '/', 'Home'], ['Crafts', '/#sections', 'Crafts'], ['Bag', '/checkout', `Bag (${count})`], ['Account', '/account', 'Account']];
  return (
    <nav aria-label="Tabs" className="tabs">
      {tabs.map(([key, href, label]) => (
        <Link key={key} href={href} aria-current={path === href ? 'page' : undefined}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#a8434a" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d={icons[key]} /></svg>
          {label}
        </Link>
      ))}
    </nav>
  );
}
