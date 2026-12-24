export type RibbonPoint = [x: number, y: number, z: number];

/** All positions are px relative to .living-ribbon-band, except the `...Scroll` values, which are page scroll. */
export interface RibbonMetrics {
  width: number;
  height: number;
  bandHeight: number;
  bandDocTop: number;
  halfW: number;
  dotX: number;
  dotY: number;
  dotR: number;
  navTop: number;
  navBottom: number;
  capTop: number;
  deckLeft: number;
  deckRight: number;
  /** Gap above cards 02 to 04, where the ribbon crosses in full view. */
  gap: number;
  cards: Array<{ top: number; bottom: number }>;
  weX: number;
  weY: number;
  landingScroll: number;
  fillStartScroll: number;
  fillEndScroll: number;
}

export interface RibbonRoute {
  points: RibbonPoint[];
  /** Index of the point the tip reaches at a given page scroll. */
  stops: Array<{ scroll: number; point: number }>;
}

export const clamp = (v: number, min: number, max: number) => (v < min ? min : v > max ? max : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

function offsetWithin(el: HTMLElement, ancestor: HTMLElement) {
  let x = 0;
  let y = 0;
  let cur: HTMLElement | null = el;
  while (cur && cur !== ancestor) {
    x += cur.offsetLeft;
    y += cur.offsetTop;
    cur = cur.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

export function measureRibbon(band: HTMLElement): RibbonMetrics {
  const rect = band.getBoundingClientRect();
  const width = Math.max(320, rect.width || window.innerWidth);
  const height = Math.max(400, window.innerHeight);
  const bandHeight = Math.max(height * 2, rect.height);
  const bandDocTop = rect.top + window.scrollY;

  const dot = band.querySelector<HTMLElement>('#statement .statement__dot');
  const dotAt = dot ? offsetWithin(dot, band) : { x: width * 0.6, y: height * 0.36 };
  const dotR = Math.max(6, (dot?.offsetWidth ?? 22) / 2);

  const nav = band.querySelector<HTMLElement>('#statement .statement__index');
  const navTop = nav ? offsetWithin(nav, band).y : dotAt.y + 140;
  const navBottom = navTop + (nav?.offsetHeight ?? 170);

  const cap = band.querySelector<HTMLElement>('#capabilities');
  const capTop = cap?.offsetTop ?? height * 0.92;
  const deck = band.querySelector<HTMLElement>('.capabilities__deck');
  const deckAt = deck ? offsetWithin(deck, band) : { x: 24, y: capTop + 320 };
  const gap = deck ? parseFloat(getComputedStyle(deck).rowGap) || 0 : 0;
  // Summed up rather than read, because a card that is stuck reports where it is stuck.
  let y = deckAt.y;
  const cards = Array.from(band.querySelectorAll<HTMLElement>('.capabilities__deck > .service'), (card) => {
    const top = y;
    y += card.offsetHeight + gap;
    return { top, bottom: top + card.offsetHeight };
  });

  const work = band.querySelector<HTMLElement>('#work');
  const workTop = work ? work.getBoundingClientRect().top - rect.top : bandHeight;
  const we = work?.querySelector<HTMLElement>('.work__we');
  const stage = work?.querySelector<HTMLElement>('.work__stage');
  let weX = width * 0.28;
  let weY = workTop + 120;
  if (work && we && stage) {
    // Measured inside the stage, which is pinned and so moves against the page.
    const r = we.getBoundingClientRect();
    weX = r.left - rect.left + r.width / 2;
    weY = workTop + parseFloat(getComputedStyle(work).paddingTop) + r.top - stage.getBoundingClientRect().top + r.height / 2;
  }

  // WorkTitle.tsx fills "WE" between these two positions.
  const titleStart = bandDocTop + workTop - height * 0.86;
  const titleSpan = height * 0.82;

  const hero = document.getElementById('hero');
  const heroBottom = hero ? hero.getBoundingClientRect().bottom + window.scrollY : height;

  return {
    width,
    height,
    bandHeight,
    bandDocTop,
    halfW: clamp(width * 0.032, 18, 46),
    dotX: dotAt.x + dotR,
    dotY: dotAt.y + (dot?.offsetHeight ?? dotR * 2) / 2,
    dotR,
    navTop,
    navBottom,
    capTop,
    deckLeft: deckAt.x,
    deckRight: deckAt.x + (deck?.offsetWidth ?? width - 48),
    gap,
    cards,
    weX,
    weY,
    landingScroll: Math.max(120, heroBottom - height * 0.3),
    fillStartScroll: titleStart + titleSpan * 0.14,
    fillEndScroll: titleStart + titleSpan * 0.97,
  };
}

/**
 * From the full stop of "Made to matter", above the links and down the right side, behind "What we do", then once
 * across the page behind the cards ahead of each new one, and finally down into "WE".
 */
export function ribbonRoute(m: RibbonMetrics): RibbonRoute {
  const w = m.width;
  const H = m.height;
  const points: RibbonPoint[] = [];
  const stops: RibbonRoute['stops'] = [];
  const add = (x: number, y: number, z: number) => points.push([x, y, z]) - 1;
  const stop = (scroll: number, point: number) => {
    const last = stops[stops.length - 1];
    stops.push({ scroll: last ? Math.max(scroll, last.scroll + 80) : scroll, point });
  };

  // Straight down out of the dot, so bead and ribbon share one outline.
  stop(m.landingScroll, add(m.dotX, m.dotY, 0));
  add(m.dotX, m.dotY + m.dotR * 1.45, 0);
  if (w >= 900) {
    const clear = Math.max(m.dotY + m.dotR * 2.7, m.navTop - m.halfW - 40);
    const right = w - m.halfW - 34;
    add(m.dotX + 40, clear - 8, 6);
    add(lerp(m.dotX, right, 0.55), clear, 18);
    stop(m.landingScroll + H * 0.33, add(right, lerp(clear, m.navBottom, 0.55), 24));
    add(right - 40, Math.max(m.navBottom + 40, m.capTop - 130), 8);
    add(w * 0.66, m.capTop - 20, -12);
  } else {
    const right = w - m.halfW - 4;
    add(Math.min(right, m.dotX + 26), m.dotY + 46, 6);
    stop(m.landingScroll + H * 0.33, add(right, m.dotY + 138, 14));
    add(right, Math.max(m.dotY + 320, m.capTop - 130), -8);
    add(w * 0.62, m.capTop - 24, 14);
  }
  stop(m.bandDocTop + m.capTop - H * 0.5, add(w * 0.22, m.capTop + 112, 16));

  // Behind the stack it crosses from side to side, coming into view in the gap ahead of each new card.
  const left = m.deckLeft - m.halfW - 3;
  const right = m.deckRight + m.halfW + 3;
  m.cards.slice(1).forEach((card, i) => {
    const y = card.top - m.gap / 2;
    const [from, to] = i % 2 ? [right, left] : [left, right];
    const start = add(from, y - m.gap * 1.1, -14);
    add(lerp(from, to, 0.2), y + m.gap * 0.04, 10);
    add(lerp(from, to, 0.5), y - m.gap * 0.16, 22);
    add(lerp(from, to, 0.8), y - m.gap * 0.04, 10);
    const end = add(to, y + m.gap * 1.1, -14);
    // Done while the gap is still open below the card that is stuck (styles/scenes/capabilities.css).
    const before = m.cards[i]!;
    const stuckBottom = clamp(H * 0.12, 80, 108) + i * 14 + before.bottom - before.top;
    stop(m.bandDocTop + y - H * 1.16, start);
    stop(m.bandDocTop + y - Math.min(H * 0.92, stuckBottom + m.gap * 0.55), end);
  });

  const last = m.cards[m.cards.length - 1];
  if (last) {
    const room = m.weY - last.bottom;
    add(lerp(m.weX, right, 0.72), lerp(last.top, last.bottom, 0.72), 0);
    add(lerp(m.weX, right, 0.34), last.bottom + room * 0.1, 14);
    add(m.weX + Math.min(w * 0.05, 60), last.bottom + room * 0.4, 14);
  }
  stop(m.fillStartScroll, add(m.weX, m.weY, -10));
  return { points, stops };
}

/** Smooth curve through the given values that never runs backwards or overshoots between them (Fritsch-Carlson). */
export function monotone(xs: number[], ys: number[]): (x: number) => number {
  const n = xs.length;
  const slope = xs.slice(1).map((x, i) => (ys[i + 1]! - ys[i]!) / (x - xs[i]!));
  const tangent = xs.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const a = slope[i - 1]!;
    const b = slope[i]!;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (x) => {
    if (x <= xs[0]!) return ys[0]!;
    if (x >= xs[n - 1]!) return ys[n - 1]!;
    let i = 0;
    while (x > xs[i + 1]!) i++;
    const h = xs[i + 1]! - xs[i]!;
    const t = (x - xs[i]!) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * ys[i]! + (t3 - 2 * t2 + t) * h * tangent[i]! +
      (3 * t2 - 2 * t3) * ys[i + 1]! + (t3 - t2) * h * tangent[i + 1]!
    );
  };
}
