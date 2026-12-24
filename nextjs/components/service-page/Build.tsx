'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createCasing } from '@/lib/hero/liquid-casing';
import { Spring } from '@/lib/hero/spring';
import s from './service-page.module.css';

const VIEWS = [
  { id: 'website', title: 'Creative websites', line: 'Drag the slider. The page fits every screen.' },
  { id: 'cms', title: 'CMS', line: 'Change the words and the colour yourself.' },
  { id: 'shop', title: 'E-commerce', line: 'Fill the bag and place an order.' },
  { id: 'booking', title: 'Web applications', line: 'Pick a free slot in the week.' },
  { id: 'app', title: 'Mobile apps', line: 'Follow the order to the door.' },
  { id: 'office', title: 'Custom software', line: 'Tap a card to approve it.' },
  { id: 'links', title: 'API integrations', line: 'Send one enquiry to every system.' },
] as const;
type View = (typeof VIEWS)[number]['id'];

const COLOURS = [['Crimson', '#c50e0d'], ['Green', '#0f6b4f'], ['Blue', '#1f4fd8'], ['Black', '#1a1820']] as const;
const GOODS = [
  ['Lamp', 'M30 8h40l20 48H10ZM46 56h8v54h-8ZM26 110h48v10H26Z'],
  ['Chair', 'M22 0h11v8h34V0h11v120H67V84H33v36H22ZM33 20v10h34V20ZM33 42v12h34V42Z'],
  ['Vase', 'M39 34h22l-5 14c25 12 27 54 4 72H40c-23-18-21-60 4-72ZM49 34C46 14 36 5 20 4c1 16 12 28 29 30ZM51 34c1-19 12-30 30-33-1 18-13 30-30 33Z'],
] as const;
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu'];
const HOURS = ['09:00', '11:00', '14:00', '16:00'];
const TAKEN = ['Mon 09:00', 'Mon 16:00', 'Tue 14:00', 'Wed 09:00', 'Wed 11:00', 'Thu 16:00'];
const ROUTE = 'M44 236V188H128V140H206V104';

const Drawing = ({ name }: { name: string }) => <svg className={s.good} viewBox="0 0 100 120" aria-hidden="true"><path fillRule="evenodd" d={GOODS.find(([label]) => label === name)?.[1]} /></svg>;

/** The one screen on the table, in its liquid casing. It is dragged to the size each service needs. */
function useDevice(view: View, share: number) {
  const table = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const device = useRef<HTMLDivElement>(null);
  const goal = useRef({ phone: false, share: 1 });
  const shove = useRef<() => void>(() => {});

  useEffect(() => {
    goal.current = { phone: view === 'app', share };
    shove.current();
  }, [view, share]);

  useEffect(() => {
    const box = table.current, view = canvas.current, screen = device.current;
    if (!box || !view || !screen) return;
    const casing = createCasing(view, box, 'rgba(120,0,6,.34)');
    if (!casing) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wide = new Spring(0, 62, 9), tall = new Spring(0, 62, 9);
    let raf = 0, last = 0, visible = false, ready = false;

    const aim = () => {
      const { w, h } = casing.size;
      const { phone, share } = goal.current;
      const roomW = w - (w < 600 ? 44 : 72), roomH = h - 64;
      if (phone) return { w: Math.min(roomW, roomH * 0.56), h: roomH, r: 34, pad: 20 };
      return { w: Math.max(236, Math.min(roomW, roomH * 1.62) * share), h: roomH, r: 16, pad: 15 };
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
      apply(Math.min(w, casing.size.w - 28), Math.min(h, casing.size.h - 36), to.r);
      casing.paint(w + to.pad * 2, h + to.pad * 2, to.r + 14, wide.x / 2600, dt);
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (!still && visible && !raf) { last = 0; raf = requestAnimationFrame(frame); } };

    shove.current = () => {
      if (still) { if (ready) settle(); return; }
      casing.kick(170);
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
 * What we build: one business, the visitor's own, carried through all seven services. The name, the words, the colour,
 * the order and the booking made in one of them show up in the next.
 */
export default function Build() {
  const [view, setView] = useState<View>('website');
  const [name, setName] = useState('');
  const [words, setWords] = useState('Made well. Ready today.');
  const [colour, setColour] = useState<string>(COLOURS[0][1]);
  const [share, setShare] = useState(100);
  const [bag, setBag] = useState<string[]>([]);
  const [ordered, setOrdered] = useState<string[]>([]);
  const [slot, setSlot] = useState('');
  const [approved, setApproved] = useState<string[]>([]);
  const [told, setTold] = useState(0);
  const [sent, setSent] = useState(0);
  const { table, canvas, device } = useDevice(view, view === 'website' ? share / 100 : 1);
  const services = useRef<HTMLUListElement>(null);

  const business = name.trim() || 'Your business';
  const flip = (list: string[], item: string) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  const order = ordered.length ? ordered.join(', ') : 'Lamp';

  const show = (next: View) => {
    setView(next);
    // On phones the services are a row: bring the chosen one into it without moving the page.
    const row = services.current, item = row?.querySelector<HTMLElement>(`[data-view="${next}"]`);
    if (row && item && row.scrollWidth > row.clientWidth) row.scrollTo({ left: item.offsetLeft - 20, behavior: 'smooth' });
  };

  const queue = [
    { id: 'order', kind: 'Order', title: order },
    { id: 'booking', kind: 'Booking', title: slot || 'Tue 11:00' },
    { id: 'supplier', kind: 'Supplier', title: 'New contract' },
  ];
  const onTheWay = approved.includes('order');

  const screens: Record<View, ReactNode> = {
    website: (
      <div className={s.web}>
        <nav aria-label="Example menu"><b className={s.brand} dir="auto">{business}</b><ul><li>Shop</li><li>About</li><li>Contact</li></ul><i /></nav>
        <div className={s.front}>
          <div><h4 dir="auto">{words || ' '}</h4><button type="button" onClick={() => show('shop')}>Shop now</button></div>
          <div className={s.goodsPicture}>
            <svg viewBox="0 0 240 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true" fill="currentColor">
              <path opacity=".16" d="M44 76h72l46 124H-2Z" />
              <path opacity=".9" d="M60 44h40l18 32H42Z" /><path d="M78.5-400h3v444h-3z" />
              <path opacity=".28" d="M-600 178h1440v22H-600z" />
              <path d="M132 92h8v44h48V92h8v90h-8v-34h-48v34h-8Zm8 10h48v18h-48Z" fillRule="evenodd" />
              <path opacity=".9" d="M40 138h78v7H40Zm8 7h6v37h-6Zm56 0h6v37h-6Z" />
              <path d="M70 100h16l-4 9c9 6 9 24 0 29h-8c-9-5-9-23 0-29Z" />
            </svg>
          </div>
        </div>
      </div>
    ),
    cms: (
      <div className={s.edit}>
        <div className={s.fields}>
          <label>Headline<textarea dir="auto" value={words} maxLength={44} rows={2} onChange={(e) => setWords(e.target.value.replace(/\n/g, ' '))} /></label>
          <fieldset>
            <legend>Colour</legend>
            <div className={s.swatches}>
              {COLOURS.map(([label, value]) => (
                <button key={value} type="button" aria-label={label} aria-pressed={colour === value} style={{ '--swatch': value } as CSSProperties} onClick={() => setColour(value)} />
              ))}
            </div>
          </fieldset>
        </div>
        <div className={s.result}><h4 dir="auto">{words || ' '}</h4><span className={s.pill}>Shop now</span></div>
      </div>
    ),
    shop: (
      <div className={s.shop}>
        <b className={s.brand} dir="auto">{business}</b>
        <div className={s.shelf}>
          {GOODS.map(([label]) => (
            <button key={label} type="button" aria-pressed={bag.includes(label)} onClick={() => setBag((now) => flip(now, label))}><Drawing name={label} /><span>{label}</span></button>
          ))}
        </div>
        <div className={s.counter}>
          <div className={s.bag} aria-live="polite">
            <span className="visually-hidden">In the bag: {bag.join(', ') || 'nothing yet'}</span>
            {bag.length ? bag.map((label) => <Drawing key={label} name={label} />) : <em aria-hidden="true">Your bag</em>}
          </div>
          <button type="button" disabled={!bag.length}
            onClick={() => { setOrdered(bag); setBag([]); setApproved((now) => now.filter((x) => x !== 'order')); setTold((n) => n + 1); show('app'); }}>
            Place order
          </button>
        </div>
      </div>
    ),
    booking: (
      <div className={s.week} role="group" aria-label="Pick a time">
        <i />
        {DAYS.map((day) => <b key={day}>{day}</b>)}
        {HOURS.map((hour) => [
          <time key={hour}>{hour}</time>,
          ...DAYS.map((day) => {
            const at = `${day} ${hour}`;
            const taken = TAKEN.includes(at);
            return (
              <button key={at} type="button" disabled={taken} aria-pressed={slot === at} aria-label={`${at}${taken ? ', taken' : ''}`}
                onClick={() => { setSlot(at); setApproved((now) => now.filter((x) => x !== 'booking')); }}>
                {taken && <span>Taken</span>}
                {slot === at && <strong>You<small dir="auto">{business}</small></strong>}
              </button>
            );
          }),
        ])}
      </div>
    ),
    app: (
      <div className={s.appView} data-moving={onTheWay}>
        <svg viewBox="0 0 260 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g className={s.blocks}>
            <path d="M-60-40h90v84h-90zM58-40h56v122H58zM142-40h56v122h-56zM226-40h110v78H226zM-60 58h90v96h-90zM58 110h56v44H58zM142 110h56v90h-56zM226 66h110v88H226zM-60 182h90v160h-90zM58 182h56v160H58zM142 228h56v110h-56zM226 182h110v160H226z" />
          </g>
          <path className={s.route} d={ROUTE} />
          <path className={s.gone} d={ROUTE} pathLength={100} />
          <path className={s.pin} d="M206 106c-10-13-15-20-15-28a15 15 0 0 1 30 0c0 8-5 15-15 28Z" />
          <circle className={s.rider} r="9" style={{ offsetPath: `path("${ROUTE}")` }} />
        </svg>
        <div aria-live="polite">{told > 0 && <p key={told} className={s.toast}><small dir="auto">{business}</small>{onTheWay ? 'Your order is on its way' : 'We have your order'}</p>}</div>
        <div className={s.sheet}>
          <strong>{onTheWay ? 'On its way' : 'Order received'}</strong>
          <span>{order}</span>
          <button type="button" onClick={() => setTold((n) => n + 1)}>Notify me</button>
        </div>
      </div>
    ),
    office: (
      <div className={s.office}>
        {([['New', false], ['Approved', true]] as const).map(([label, done]) => {
          const cards = queue.filter((item) => approved.includes(item.id) === done);
          return (
            <section key={label} aria-label={label}>
              <h5>{label}<span>{cards.length}</span></h5>
              <ul>
                {cards.map((item) => (
                  <li key={item.id}>
                    <button type="button" data-kind={item.id} aria-label={`${done ? 'Move back' : 'Approve'}: ${item.kind}, ${item.title}`}
                      onClick={() => { setApproved((now) => flip(now, item.id)); if (item.id === 'order' && !done) setTold((n) => n + 1); }}>
                      <small>{item.kind}</small>{item.title}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    ),
    links: (
      <div className={s.links} key={sent} data-run={sent > 0}>
        <div className={s.form}>
          <h5>Website</h5>
          <p>Sara</p>
          <p>Do you have it in green?</p>
          <button type="button" onClick={() => setSent((n) => n + 1)}>{sent ? 'Send again' : 'Send'}</button>
        </div>
        <i className={s.wire} />
        <div className={s.contact}>
          <h5>CRM</h5>
          <div><b aria-hidden="true">S</b><p>Sara<small>New customer</small></p></div>
        </div>
        <i className={s.wire} />
        <div className={s.chat}>
          <h5>Team chat</h5>
          <p>Sara wants it in green.</p>
          <p>I’ll reply to her now.</p>
        </div>
      </div>
    ),
  };

  // Under the screen: the website's slider, or the way to where the thing you just did shows up next.
  const under: Record<View, ReactNode> = {
    website: (
      <label className={s.range}>
        <span>Desktop</span>
        <input type="range" min={30} max={100} value={130 - share} onChange={(e) => setShare(130 - Number(e.target.value))} aria-label="Resize the page from desktop to phone" />
        <span>Phone</span>
      </label>
    ),
    cms: <button type="button" className={s.next} onClick={() => show('website')}>See it on the website</button>,
    shop: <span>The order shows up in the app and the office.</span>,
    booking: slot ? <button type="button" className={s.next} onClick={() => show('office')}>See the booking in the office</button> : null,
    app: approved.includes('order') ? null : <button type="button" className={s.next} onClick={() => show('office')}>Approve the order in the office</button>,
    office: approved.includes('order') ? <button type="button" className={s.next} onClick={() => show('app')}>See it on the customer’s phone</button> : null,
    links: null,
  };

  const begin = () => {
    const field = document.querySelector<HTMLInputElement>('#contact input[name="company"]');
    if (field && !field.value && name.trim()) field.value = name.trim();
  };

  return (
    <section id="build" className={s.build} data-8b-section="build" aria-labelledby="build-title">
      <header className={s.head}>
        <h2 className="m-text-3" id="build-title">What we build<span className="m-dot" aria-hidden="true" /></h2>
        <label className={s.who}>
          See it with your own name on it
          <input value={name} dir="auto" maxLength={24} autoComplete="off" placeholder="Your business name" onChange={(e) => setName(e.target.value)} />
        </label>
      </header>
      <div className={s.bench}>
        <ul className={s.services} ref={services}>
          {VIEWS.map((item) => (
            <li key={item.id} data-view={item.id} data-on={view === item.id}>
              <h3><button type="button" aria-pressed={view === item.id} onClick={() => show(item.id)}>{item.title}</button></h3>
              <p>{item.line}</p>
            </li>
          ))}
        </ul>
        <div className={s.play}>
          <div className={s.table} ref={table}>
            <canvas ref={canvas} aria-hidden="true" />
            <div className={s.device} ref={device} data-phone={view === 'app'} style={{ '--accent': colour } as CSSProperties} role="group" aria-label={`Example: ${VIEWS.find((item) => item.id === view)!.title}`}>
              {view !== 'app' && <div className={s.address} aria-hidden="true"><b /><b /><b /><span>{business}</span></div>}
              <div className={s.view} key={view}>{screens[view]}</div>
            </div>
          </div>
          <div className={s.under}>{under[view]}</div>
        </div>
      </div>
      <p className={s.begin}>
        <a className="m-btn" href="#contact" onClick={begin}><span className="m-btn__label" dir="auto">{name.trim() ? `Build this for ${name.trim()}` : 'Start a project'}</span></a>
      </p>
    </section>
  );
}
