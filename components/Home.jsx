'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { slug } from '@/lib/shared';
import { ProductCard, Row, useStore } from './Shop';

export function Blossom({ size, petal = '#ef9a98', heart = '#e0a13a' }) {
  return (
    <svg width={size} height={size} viewBox="-20 -20 40 40" aria-hidden="true">
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-10" rx="7.5" ry="10" fill={petal} transform={`rotate(${a})`} />)}
      <circle r="5" fill={heart} />
    </svg>
  );
}

function Petals() {
  // fixed pseudo-random spread so server and browser render the same thing
  const list = useMemo(() => Array.from({ length: 22 }, (_, i) => {
    const r = (n) => ((i + 1) * n) % 1;
    const d = 11 + r(0.618) * 11;
    return { left: (i * 4.6 + r(0.37) * 3) % 100, d, delay: r(0.73) * d, sway: 2.4 + r(0.29) * 2, size: 12 + Math.round(r(0.51) * 12), color: ['#ef9a98', '#f4b6b0', '#e8807f', '#f7cfc6'][i % 4] };
  }), []);
  return (
    <div className="petals" aria-hidden="true">
      {list.map((p, i) => (
        <span key={i} className="fall" style={{ left: `${p.left.toFixed(1)}%`, animationDuration: `${p.d.toFixed(1)}s`, animationDelay: `-${p.delay.toFixed(1)}s` }}>
          <span className="sway" style={{ animationDuration: `${p.sway.toFixed(1)}s` }}>
            {i % 5 === 0 ? <Blossom size={p.size + 4} petal={p.color} /> : (
              <svg width={p.size} height={p.size} viewBox="0 0 20 20"><path d="M10 1C17 3 19 12 10 19C1 12 3 3 10 1Z" fill={p.color} /></svg>
            )}
          </span>
        </span>
      ))}
    </div>
  );
}

function Hero({ calm }) {
  const { products } = useStore();
  // falls back to the first product if a featured one is hidden in admin
  const img = (id) => (products.find((p) => p.id === id) || products[0])?.variants[0].img;
  const track = useRef(null);
  const hover = useRef(false);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const show = (i) => track.current.scrollTo({ left: i * track.current.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  useEffect(() => {
    if (paused || calm) return;
    const t = setInterval(() => {
      if (!hover.current && !matchMedia('(prefers-reduced-motion: reduce)').matches) show((slide + 1) % 3);
    }, 4500);
    return () => clearInterval(t);
  }, [slide, paused, calm]);
  return (
    <section className="heroWrap" aria-roledescription="carousel" aria-label="Highlights"
      onMouseEnter={() => (hover.current = true)} onMouseLeave={() => (hover.current = false)}
      onFocus={() => (hover.current = true)} onBlur={() => (hover.current = false)}>
      <div className="hero" ref={track} onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        <div className="slide" style={{ background: '#fbe3df' }}>
          <div className="wrap slideIn">
            <div className="copy">
              <div className="kicker">CRAFTS &amp; GIFTS</div>
              <h1>Little handmade things, made with love</h1>
              <p>Mandalas, lippan plates, resin keepsakes and everlasting bouquets, each one made by hand for someone you care about.</p>
              <div className="buttons"><Link className="btn" href="#shop">Shop the collection</Link><Link className="btn ghost" href="#contact">Ask for a custom gift</Link></div>
            </div>
            <div className="collage">
              <img className="heroArt tall drift2" src={img('lippan')} alt="Songbird lippan plate" />
              <img className="heroArt drift1" src={img('mirror')} alt="Turquoise mirror mandala" />
              <img className="heroArt drift2" src={img('resin')} alt="Resin engagement keepsake" />
            </div>
          </div>
        </div>
        {[
          ['#f0ecd9', 'MADE FOR YOUR MOMENTS', 'Names and dates, kept forever', 'Resin keepsakes for engagements, weddings and anniversaries, personalised with your words.', 'See resin art', 'resin', 'basic-resin-art'],
          ['#fdeede', 'FESTIVE WALLS', 'A little sparkle for your home', 'Hand-set mirror mandalas and lippan plates that catch the light.', 'See mirror crafts', 'mirror', 'mirror-crafts'],
        ].map(([bg, kicker, title, text, cta, id, anchor]) => (
          <div className="slide" key={id} style={{ background: bg }}>
            <div className="wrap slideIn">
              <div className="copy">
                <div className="kicker">{kicker}</div><h2 className="big">{title}</h2><p>{text}</p>
                <div className="buttons"><Link className="btn" href={`#sec-${anchor}`}>{cta}</Link></div>
              </div>
              <div className="collage one"><img className="heroArt drift1" src={img(id)} alt="" /></div>
            </div>
          </div>
        ))}
      </div>
      <div className="dots">
        {[0, 1, 2].map((i) => <button key={i} aria-label={`Show slide ${i + 1}`} aria-current={slide === i} onClick={() => show(i)}><span /></button>)}
        <button className="text" onClick={() => setPaused(!paused)}>{paused ? 'Play' : 'Pause'}</button>
      </div>
    </section>
  );
}

export default function Home() {
  const { products } = useStore();
  const sections = [...new Set(products.map((p) => p.section))].map((name) => ({ name, id: slug(name), items: products.filter((p) => p.section === name) }));
  const [calm, setCalm] = useState(false);
  const floats = [[4, 12, 64, '#ef9a98', 70], [12, 68, 34, '#f4b6b0', -50], [24, 8, 26, '#8d9a5b', 40], [73, 10, 30, '#f4b6b0', -60], [86, 58, 72, '#ef9a98', 80], [93, 14, 28, '#8d9a5b', -40], [66, 78, 38, '#e8807f', 55]];
  return (
    <div className={calm ? 'calm' : ''}>
      <Petals />
      <button className="motion" aria-label={calm ? 'Play animations' : 'Pause animations'} onClick={() => setCalm(!calm)}>{calm ? '▶' : '❚❚'}</button>
      <main>
        <Hero calm={calm} />
        <div className="marquee above">
          <div className="band">
            {[0, 1].map((k) => (
              <div key={k} aria-hidden={k === 1}>{sections.map((s) => <span key={s.id}><Blossom size={20} heart="#fef9ed" />{s.name}</span>)}</div>
            ))}
          </div>
        </div>
        <div className="scallop" style={{ '--c': '#5b2c0c' }} />

        <Row id="sections" className="cats" heading={<h2>Our craft collection</h2>}>
          {sections.map((s) => (
            <Link key={s.id} href={`#sec-${s.id}`} className="cat"><img src={s.items[0].variants[0].img} alt="" />{s.name}</Link>
          ))}
        </Row>

        <div id="shop">
          {sections.map((s) => (
            <Row key={s.id} id={`sec-${s.id}`} heading={<div><h2 className="withFlower"><Blossom size={26} />{s.name}</h2><p className="muted">{s.items[0].blurb}</p></div>}>
              {s.items.flatMap((p) => p.variants.map((_, i) => <ProductCard key={`${p.id}-${i}`} p={p} v={i} />))}
            </Row>
          ))}
        </div>

        <section className="banner">
          <div aria-hidden="true">
            {floats.map(([l, t, s, c, d], i) => <span key={i} className="px" style={{ left: `${l}%`, top: `${t}%`, '--d': `${d}px` }}><Blossom size={s} petal={c} /></span>)}
          </div>
          <div className="bannerIn reveal">
            <h2>Have something special in mind?</h2>
            <p>Tell us the occasion, the colours you love and the names. We will shape a gift around them.</p>
            <Link className="btn" href="#contact">Start a custom order</Link>
          </div>
        </section>

        <section className="wrap block reveal">
          <div className="box stitch steps">
            {[['1. Pick a piece', 'Choose a craft, colour and size.'], ['2. Make it yours', 'Add names, a date or a short message.'], ['3. We handcraft it', 'Made to order, usually in 5 to 7 days.'], ['4. Wrapped and sent', 'Packed gift-ready and shipped to your door.']].map(([h, t]) => (
              <div key={h}><h3>{h}</h3><p className="muted">{t}</p></div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
