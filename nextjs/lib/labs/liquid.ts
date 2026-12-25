import { Spring } from '@/lib/hero/spring';

/** Points along the surface of each vessel. */
const N = 40;
const STEP = 1 / 120;
/** Room above a full score, so even 100 has space to slosh. */
const HEADROOM = .09;
const TAU = Math.PI * 2;
const clamp = (n: number, a: number, b: number) => (n < a ? a : n > b ? b : n);

interface Drop { x: number; y: number; vx: number; vy: number; r: number }

/**
 * The marbled crimson as jelly in a glass. The surface is a row of joined springs, so a push travels as a wave and comes
 * back off the glass; its volume never changes, so it always settles at the score. Drops leave it and fall back in, and
 * the glass itself gives a little.
 */
class Vessel {
  y = new Float32Array(N);
  v = new Float32Array(N);
  level: Spring;
  squash = new Spring(0, 210, 7);
  lean = new Spring(0, 150, 6);
  /** The marbling is dragged along behind the surface. */
  drag = new Spring(0, 38, 3.2);
  drops: Drop[] = [];
  w = 0;
  h = 0;

  constructor(public to: number, public delay: number, still: boolean) {
    this.level = new Spring(still ? to : 0, 48, 5);
  }

  get top() { return this.h - this.level.x * this.h * (1 - HEADROOM); }
  surface(x: number, clock: number, seed: number) {
    const at = clamp(x / this.w, 0, 1) * (N - 1), i = Math.min(N - 2, Math.floor(at)), t = at - i;
    const swell = Math.sin(at * .16 + clock * 1.5 + seed) * 1.5 + Math.sin(at * .27 - clock * 1.05 + seed * 2) * .9;
    return this.top + this.y[i]! * (1 - t) + this.y[i + 1]! * t + swell;
  }

  /** Press the surface down (or up, when negative) around x. */
  push(x: number, force: number, spread = 4) {
    const at = (x / this.w) * (N - 1);
    for (let i = 0; i < N; i++) this.v[i]! += force * Math.exp(-(((i - at) / spread) ** 2));
  }
  /** Tip the whole body to one side. */
  tip(force: number) {
    for (let i = 0; i < N; i++) this.v[i]! += force * (i / (N - 1) - .5) * 2;
    this.drag.v += force * .35;
    this.lean.v += force * .06;
  }
  splash(x: number, count: number, power: number) {
    if (this.level.x < .05) return;
    for (let i = 0; i < count && this.drops.length < 22; i++) {
      this.drops.push({
        x: x + (Math.random() - .5) * 16, y: this.top - 2,
        vx: (Math.random() - .5) * power * .75, vy: -power * (.55 + Math.random() * .6), r: 2 + Math.random() * 4,
      });
    }
  }

  step(dt: number, clock: number, seed: number) {
    if (this.delay > 0) { this.delay -= dt; return; }
    const { y, v, w, h } = this;
    this.level.step(this.to, dt);
    this.squash.step(0, dt);
    this.lean.step(0, dt);
    this.drag.step(0, dt);
    // While it pours in, the stream keeps the surface busy.
    if (this.level.v > .25) this.push(w * (.5 + Math.sin(clock * 9 + seed) * .22), 34 * this.level.v, 3);

    for (let left = dt; left > 0; left -= STEP) {
      const t = Math.min(STEP, left);
      for (let i = 0; i < N; i++) {
        const a = i ? i - 1 : 0, b = i < N - 1 ? i + 1 : i;
        v[i]! += ((y[a]! + y[b]! - 2 * y[i]!) * 5200 + (v[a]! + v[b]! - 2 * v[i]!) * 16 - y[i]! * 46 - v[i]! * 1.5) * t;
      }
      let mean = 0;
      for (let i = 0; i < N; i++) { y[i]! += v[i]! * t; mean += y[i]!; }
      mean /= N;
      const most = h * .17;
      for (let i = 0; i < N; i++) y[i] = clamp(y[i]! - mean, -most, most);
    }

    this.drops = this.drops.filter(d => {
      d.vy += 1150 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.x < d.r || d.x > w - d.r) { d.x = clamp(d.x, d.r, w - d.r); d.vx *= -.6; }
      if (d.vy > 0 && d.y > this.surface(d.x, clock, seed)) { this.push(d.x, d.r * 16, 2); return false; }
      return true;
    });
  }
}

export interface Liquid {
  stir(index: number, x: number, dx: number, dy: number): void;
  poke(index: number, x?: number): void;
  destroy(): void;
}

/** Runs only while the vessels are on screen. With reduced motion it draws the finished levels once. */
export function createLiquid(canvases: (HTMLCanvasElement | null)[], levels: number[], still: boolean): Liquid {
  const vessels = levels.map((to, i) => new Vessel(to, i * .09, still));
  const timers = new Set<number>();
  let photo: HTMLCanvasElement | null = null;
  let raf = 0, last = 0, clock = 0, visible = false, scrolled = window.scrollY;

  const measure = () => vessels.forEach((vessel, i) => {
    const canvas = canvases[i];
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    vessel.w = canvas.clientWidth;
    vessel.h = canvas.clientHeight;
    canvas.width = Math.round(vessel.w * dpr);
    canvas.height = Math.round(vessel.h * dpr);
    canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
  });

  const draw = () => vessels.forEach((vessel, i) => {
    const canvas = canvases[i], g = canvas?.getContext('2d');
    const { w, h } = vessel;
    if (!canvas || !g || !w || !h) return;
    g.clearRect(0, 0, w, h);
    if (vessel.level.x <= .002) return;
    const at = (x: number) => vessel.surface(x, clock, i);
    const line = () => { for (let x = 0; x < w; x += 3) g.lineTo(x, at(x)); g.lineTo(w, at(w)); };

    g.save();
    g.beginPath();
    g.moveTo(0, h);
    line();
    g.lineTo(w, h);
    g.closePath();
    g.clip();
    g.fillStyle = '#8f0d10';
    g.fillRect(0, 0, w, h);
    if (photo) {
      // A different fold of the photo in each vessel, drawn in strips that ride the wave above them.
      const side = photo.width, cut = side * .3, tall = cut * 1.9;
      const sx = side * (.16 + (i % 4) * .14 + Math.sin(clock * .23 + i) * .025) - clamp(vessel.drag.x / w, -.35, .35) * cut * .5;
      const sy = side * (.15 + Math.floor(i / 4) * .2 + Math.cos(clock * .19 + i * 2) * .03);
      const dw = 6, strips = Math.ceil(w / dw), sw = (cut * dw) / w, px = cut / w;
      const depth = clamp((h - vessel.top) / h, .02, 1), left = clamp(sx, 0, side - cut - sw * 2);
      // Each strip slants to meet the next, so the folds bend with the wave without steps.
      let y = at(0);
      for (let n = 0; n < strips; n++) {
        const x = n * dw, next = at(x + dw), slope = (next - y) / dw;
        g.save();
        g.transform(1, slope, 0, 1, 0, y - slope * x);
        g.drawImage(photo, left + n * sw, sy + tall * (1 - depth), sw + px, tall * depth, x, -6, dw + 1, h * depth * 1.2 + 6);
        g.restore();
        y = next;
      }
    }
    const shade = g.createLinearGradient(0, 0, w, 0);
    shade.addColorStop(0, 'rgba(255,190,180,.22)');
    shade.addColorStop(.3, 'rgba(255,190,180,0)');
    shade.addColorStop(1, 'rgba(20,0,4,.55)');
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
    g.restore();

    g.beginPath();
    line();
    g.strokeStyle = 'rgba(255,200,192,.85)';
    g.lineWidth = 1.75;
    g.stroke();

    for (const d of vessel.drops) {
      // Drops stretch along the way they fly.
      const speed = Math.min(.5, Math.hypot(d.vx, d.vy) / 900);
      g.save();
      g.translate(d.x, d.y);
      g.rotate(Math.atan2(d.vy, d.vx));
      g.beginPath();
      g.ellipse(0, 0, d.r * (1 + speed), d.r * (1 - speed * .5), 0, 0, TAU);
      g.fillStyle = '#c4161a';
      g.fill();
      g.restore();
      g.beginPath();
      g.arc(d.x - d.r * .3, d.y - d.r * .35, d.r * .28, 0, TAU);
      g.fillStyle = 'rgba(255,220,214,.9)';
      g.fill();
    }

    const glass = canvas.parentElement;
    if (glass && !still) {
      const s = clamp(vessel.squash.x, -.13, .13);
      glass.style.transform = `skewX(${clamp(vessel.lean.x, -7, 7).toFixed(2)}deg) scale(${(1 + s).toFixed(4)}, ${(1 - s).toFixed(4)})`;
    }
  });

  const frame = (now: number) => {
    const dt = Math.min(.033, last ? (now - last) / 1000 : .016);
    last = now;
    clock += dt;
    vessels.forEach((vessel, i) => vessel.w && vessel.step(dt, clock, i));
    draw();
    raf = visible ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => { if (!still && visible && !raf) { last = 0; raf = requestAnimationFrame(frame); } };

  const later = (run: () => void, ms: number) => {
    const id = window.setTimeout(() => { timers.delete(id); run(); }, ms);
    timers.add(id);
  };
  const onScroll = () => {
    const by = clamp(window.scrollY - scrolled, -90, 90);
    scrolled = window.scrollY;
    if (!visible || still) return;
    vessels.forEach((vessel, i) => {
      vessel.squash.v += by * .006;
      // Edges and middle go opposite ways, a little differently in each glass.
      for (let n = 0; n < N; n++) vessel.v[n]! += by * 1.5 * Math.cos((n / (N - 1)) * TAU + i * .5);
    });
  };

  const image = new Image();
  image.onload = () => {
    const full = document.createElement('canvas');
    full.width = full.height = image.naturalWidth;
    full.getContext('2d')?.drawImage(image, 0, 0, full.width, full.height);
    photo = full;
    if (!raf) draw();
  };
  image.src = '/images/hero-sphere.jpg';

  const resize = new ResizeObserver(() => { measure(); if (!raf) draw(); });
  const seen = new IntersectionObserver(entries => {
    for (const entry of entries) shown.set(entry.target, entry.isIntersecting);
    visible = [...shown.values()].some(Boolean);
    wake();
  });
  const shown = new Map<Element, boolean>();
  canvases.forEach(canvas => { if (canvas) { resize.observe(canvas); seen.observe(canvas); } });
  window.addEventListener('scroll', onScroll, { passive: true });

  return {
    stir(index, x, dx, dy) {
      const vessel = vessels[index];
      if (still || !vessel?.w) return;
      const mx = clamp(dx, -40, 40), my = clamp(dy, -40, 40);
      // The cursor piles the jelly up in front of it and leaves a hollow behind.
      vessel.push(x + Math.sign(mx) * 14, -Math.abs(mx) * 7, 4);
      vessel.push(x - Math.sign(mx) * 14, Math.abs(mx) * 6 + my * 5, 4);
      vessel.tip(-mx * 1.6);
      if (Math.abs(mx) + Math.abs(my) > 22 && Math.random() < .3) vessel.splash(x, 1, 260);
    },
    poke(index, x) {
      const vessel = vessels[index];
      if (still || !vessel?.w) return;
      const hit = x ?? vessel.w / 2;
      vessel.push(hit, 520, 5);
      vessel.splash(hit, 9, 380);
      vessel.squash.v += 1.9;
      vessel.lean.v += (hit / vessel.w - .5) * 90;
      for (const [away, share] of [[1, .45], [2, .2], [3, .08]] as const) {
        later(() => {
          for (const side of [-1, 1]) {
            const next = vessels[index + side * away];
            if (!next?.w) continue;
            next.tip(-side * 260 * share);
            next.squash.v += 1.6 * share;
          }
        }, away * 75);
      }
    },
    destroy() {
      cancelAnimationFrame(raf);
      timers.forEach(id => clearTimeout(id));
      resize.disconnect();
      seen.disconnect();
      image.onload = null;
      window.removeEventListener('scroll', onScroll);
    },
  };
}
