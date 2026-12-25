'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createCasing } from '@/lib/hero/liquid-casing';
import { Spring } from '@/lib/hero/spring';
import s from './service-page.module.css';

/** `ratio` is the shape the screen is pulled into; `includes` keeps the names of all our services on the page. */
const STOPS = [
  { id: 'website', title: 'Websites', ratio: 1.7, line: 'A site that looks like your business and nobody else’s. Change the words, pictures and colours yourself.', includes: 'Creative websites, CMS' },
  { id: 'store', title: 'Online stores', ratio: 1.3, line: 'Customers find it, pay and track it without calling you.', includes: 'E-commerce, payments, order tracking' },
  { id: 'office', title: 'Custom software', ratio: 1.7, line: 'Orders, stock and approvals in one place, connected to the tools you already use.', includes: 'Web applications, custom software, API integrations' },
  { id: 'app', title: 'Mobile apps', ratio: 0.56, line: 'Your business in your customer’s pocket, from the first order to the front door.', includes: 'Customer apps, notifications, live tracking' },
] as const;
const PHONE = 3;

const COLOURS = [['Crimson', '#c50e0d'], ['Amber', '#a85208'], ['Emerald', '#0b6b4c']] as const;
const ROUTE = 'M44 236V188H128V140H206V104';

/** The perfume on sale. There is only one: it travels from screen to screen. */
function Bottle({ name }: { name: string }) {
  return (
    <svg className={s.bottle} viewBox="0 0 200 280" aria-hidden="true">
      <defs>
        <clipPath id="bottle-liquid"><path d="M28 112q36-9 72 0t72 0v136a12 12 0 0 1-12 12H40a12 12 0 0 1-12-12Z" /></clipPath>
        <linearGradient id="bottle-cap"><stop stopColor="#3b3441" /><stop offset=".28" stopColor="#8b8194" /><stop offset=".5" stopColor="#1d1922" /><stop offset="1" stopColor="#0d0c11" /></linearGradient>
        <linearGradient id="bottle-gold"><stop stopColor="#8a5b22" /><stop offset=".35" stopColor="#ffe3a6" /><stop offset="1" stopColor="#7a4b16" /></linearGradient>
        <linearGradient id="bottle-glass" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".85" /><stop offset=".45" stopColor="#fff" stopOpacity=".22" /><stop offset="1" stopColor="#fff" stopOpacity=".6" /></linearGradient>
      </defs>
      <rect x="68" width="64" height="58" rx="6" fill="url(#bottle-cap)" />
      <rect x="82" y="58" width="36" height="20" fill="url(#bottle-gold)" />
      <rect x="12" y="76" width="176" height="200" rx="24" fill="url(#bottle-glass)" stroke="#fff" strokeOpacity=".8" strokeWidth="2" />
      <g clipPath="url(#bottle-liquid)" style={{ isolation: 'isolate' }}>
        <image href="/images/hero-sphere.jpg" x="-20" y="70" width="240" height="240" preserveAspectRatio="xMidYMid slice" />
        <rect className={s.tint} x="20" y="90" width="160" height="180" />
      </g>
      <path d="M96 78h8v164h-8z" fill="#fff" opacity=".22" />
      <rect x="40" y="150" width="120" height="70" rx="3" fill="#f8efe2" />
      <rect x="45" y="155" width="110" height="60" rx="1" fill="none" stroke="#a87a38" />
      <text x="100" y="184" textAnchor="middle" fontSize={Math.min(20, 180 / name.length)}>{name}</text>
      <text x="100" y="203" textAnchor="middle" fontSize="11">Evening Oud</text>
      <path d="M22 100c0-9 5-14 13-14h9L30 246c-5-2-8-6-8-13Z" fill="#fff" opacity=".5" />
    </svg>
  );
}

/** The screen in its liquid. At each stop the liquid closes over its edges and it comes out in the next shape. */
function useDevice(stop: number) {
  const table = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const device = useRef<HTMLDivElement>(null);
  const goal = useRef(0);
  const change = useRef<() => void>(() => {});

  useEffect(() => {
    if (goal.current === stop) return;
    goal.current = stop;
    change.current();
  }, [stop]);

  useEffect(() => {
    const box = table.current, view = canvas.current, screen = device.current;
    if (!box || !view || !screen) return;
    const casing = createCasing(view, box, 'rgba(120,0,6,.4)');
    if (!casing) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wide = new Spring(0, 48, 8), tall = new Spring(0, 48, 8);
    // How far the liquid has closed over the screen.
    const swell = new Spring(0, 34, 6.5);
    let raf = 0, last = 0, visible = false, ready = false;

    const aim = () => {
      const { w, h } = casing.size;
      const phone = goal.current === PHONE;
      const roomW = w - (w < 600 ? 40 : 76), roomH = h - 60;
      const width = Math.min(roomW, roomH * STOPS[goal.current]!.ratio);
      return { w: width, h: phone ? roomH : Math.min(roomH, Math.max(width / 1.3, 300)), r: phone ? 34 : 16, pad: phone ? 24 : 17 };
    };
    const apply = (w: number, h: number, r: number) => {
      screen.style.width = `${w.toFixed(1)}px`;
      screen.style.height = `${h.toFixed(1)}px`;
      screen.style.borderRadius = `${r}px`;
    };
    const settle = () => {
      const to = aim();
      wide.x = to.w; tall.x = to.h;
      casing.rest(to.w + to.pad * 2, to.h + to.pad * 2);
      apply(to.w, to.h, to.r);
      casing.paint(to.w + to.pad * 2, to.h + to.pad * 2, to.r + 14, 0, 0);
    };
    const frame = (now: number) => {
      const dt = Math.min(0.04, last ? (now - last) / 1000 : 0.016);
      last = now;
      const to = aim();
      const w = wide.step(to.w, dt), h = tall.step(to.h, dt);
      const over = Math.max(-0.05, Math.min(1, swell.step(0, dt)));
      apply(Math.min(w, casing.size.w - 28), Math.min(h, casing.size.h - 36), to.r);
      screen.style.scale = (1 - over * 0.2).toFixed(4);
      casing.paint(w + to.pad * 2 + over * 46, h + to.pad * 2 + over * 34, to.r + 14 + over * 70, wide.x / 1500 + over * 0.5, dt);
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (!still && visible && !raf) { last = 0; raf = requestAnimationFrame(frame); } };

    change.current = () => {
      if (still) { if (ready) settle(); return; }
      swell.v += 9;
      casing.kick(620);
    };
    const resize = new ResizeObserver(() => { casing.measure(); if (!raf) settle(); ready = true; });
    resize.observe(box);
    casing.onPhoto(() => { if (!raf && ready) settle(); });
    const seen = new IntersectionObserver(([entry]) => { visible = Boolean(entry?.isIntersecting); wake(); });
    seen.observe(box);
    return () => { cancelAnimationFrame(raf); resize.disconnect(); seen.disconnect(); };
  }, []);

  return { table, canvas, device };
}

/**
 * What we build: one perfume house, with the visitor's name on it, carried through four stops by scrolling. Each stop
 * has one thing to do. Whoever only scrolls sees it done for them, so the order always reaches the door.
 */
export default function Build() {
  const [stop, setStop] = useState(0);
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [recoloured, setRecoloured] = useState(false);
  const [ordered, setOrdered] = useState(false);
  const [approved, setApproved] = useState(false);
  const [rides, setRides] = useState(0);
  const section = useRef<HTMLElement>(null);
  const { table, canvas, device } = useDevice(stop);

  const business = name.trim() || 'Your business';
  const colour = picked ?? COLOURS[recoloured ? 1 : 0][1];
  const at = STOPS[stop]!;

  /** How far there is to scroll while the section holds; nothing when it does not (reduced motion, very low windows). */
  const run = () => (section.current ? section.current.offsetHeight - window.innerHeight : 0);
  const held = () => Boolean(section.current && getComputedStyle(section.current.firstElementChild!).position === 'sticky');

  useEffect(() => {
    const follow = () => {
      const root = section.current;
      if (!root || !held()) return;
      const along = Math.max(0, Math.min(3.999, (-root.getBoundingClientRect().top / run()) * STOPS.length));
      setStop(Math.floor(along));
      if (along > 0.5) setRecoloured(true);
      if (along > 1.55) setOrdered(true);
      if (along > 2.55) setApproved(true);
    };
    follow();
    window.addEventListener('scroll', follow, { passive: true });
    return () => window.removeEventListener('scroll', follow);
  }, []);

  const show = (next: number) => {
    if (held() && section.current) {
      const top = section.current.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + (run() * (next + 0.25)) / STOPS.length, behavior: 'smooth' });
      return;
    }
    setStop(next);
    if (next > 1) setOrdered(true);
    if (next > 2) setApproved(true);
  };

  const orderCard = (
    <li key={approved ? 'approved' : 'new'} className={s.order}>
      <strong>Evening Oud</strong>
      <small>Order 1024</small>
      {!approved && <button type="button" onClick={() => setApproved(true)}>Approve</button>}
    </li>
  );

  const screens: ReactNode[] = [
    <div key="website" className={s.web}>
      <nav aria-label="Example menu"><b className={s.brand} dir="auto">{business}</b><ul><li>Perfumes</li><li>Our story</li><li>Visit</li></ul></nav>
      <div className={s.front}>
        <h4>Wear the evening.</h4>
        <p>Oud, rose and warm amber.</p>
        <div className={s.swatches} role="group" aria-label="Colour of the website">
          {COLOURS.map(([label, value]) => (
            <button key={value} type="button" aria-label={label} aria-pressed={colour === value} style={{ '--swatch': value } as CSSProperties} onClick={() => setPicked(value)} />
          ))}
        </div>
      </div>
    </div>,
    <div key="store" className={s.store}>
      <b className={s.brand} dir="auto">{business}</b>
      <div className={s.product}>
        <h4>Evening Oud</h4>
        <p>Eau de parfum, 50 ml</p>
        <strong>AED 320</strong>
        <button type="button" aria-disabled={ordered} onClick={() => setOrdered(true)}>{ordered ? 'Order placed' : 'Buy now'}</button>
      </div>
    </div>,
    <div key="office" className={s.office}>
      <section aria-label="New"><h5>New</h5><ul>{!approved && orderCard}<li><strong>Rose Water</strong><small>Restock, 40 bottles</small></li><li><strong>Gift boxes</strong><small>Supplier invoice</small></li></ul></section>
      <section aria-label="Approved"><h5>Approved</h5><ul>{approved && orderCard}<li><strong>Amber Night</strong><small>Order 1023</small></li></ul></section>
    </div>,
    <div key="app" className={s.appView}>
      <svg key={rides} viewBox="0 0 260 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path className={s.blocks} d="M-60-40h90v84h-90zM58-40h56v122H58zM142-40h56v122h-56zM226-40h110v78H226zM-60 58h90v96h-90zM58 110h56v44H58zM142 110h56v90h-56zM226 66h110v88H226zM-60 182h90v160h-90zM58 182h56v160H58zM142 228h56v110h-56zM226 182h110v160H226z" />
        <path className={s.route} d={ROUTE} />
        <path className={s.gone} d={ROUTE} pathLength={100} />
        <path className={s.pinpoint} d="M206 106c-10-13-15-20-15-28a15 15 0 0 1 30 0c0 8-5 15-15 28Z" />
        <circle className={s.rider} r="9" style={{ offsetPath: `path("${ROUTE}")` }} />
      </svg>
      <p className={s.toast}><small dir="auto">{business}</small>Your order is on its way</p>
      <div className={s.sheet}>
        <strong>Arriving now</strong>
        <span>Evening Oud</span>
        <button type="button" onClick={() => setRides((n) => n + 1)}>Track again</button>
      </div>
    </div>,
  ];

  const begin = () => {
    const field = document.querySelector<HTMLInputElement>('#contact input[name="company"]');
    if (field && !field.value && name.trim()) field.value = name.trim();
  };

  return (
    <section ref={section} id="build" className={s.build} data-8b-section="build" aria-labelledby="build-title">
      <div className={s.hold}>
        <header className={s.head}>
          <h2 className="m-text-3" id="build-title">What we build<span className="m-dot" aria-hidden="true" /></h2>
          <label className={s.who}>
            <span>See it with your own name on it</span>
            <input value={name} dir="auto" maxLength={24} autoComplete="off" placeholder="Your business name" onChange={(e) => setName(e.target.value)} />
          </label>
        </header>
        <div className={s.bench}>
          <div className={s.side}>
            <ul className={s.services}>
              {STOPS.map((item, i) => (
                <li key={item.id} data-on={stop === i}>
                  <h3><button type="button" aria-pressed={stop === i} onClick={() => show(i)}>{item.title}</button></h3>
                  <div><div><p>{item.line}</p><p>{item.includes}</p></div></div>
                </li>
              ))}
            </ul>
            <a className={`m-btn ${s.begin}`} href="#contact" onClick={begin}><span className="m-btn__label" dir="auto">{name.trim() ? `Build this for ${name.trim()}` : 'Start a project'}</span></a>
          </div>
          <div className={s.table} ref={table}>
            <canvas ref={canvas} aria-hidden="true" />
            <div className={s.device} ref={device} data-stop={at.id} data-approved={approved} style={{ '--accent': colour } as CSSProperties} role="group" aria-label={`Example: ${at.title}`}>
              {stop !== PHONE && <div className={s.address} aria-hidden="true"><b /><b /><b /><span>{business}</span></div>}
              <div className={s.view} key={at.id}>{screens[stop]}</div>
              <Bottle name={business} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
