'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { measureFont } from '@/lib/hero/glyph-field';
import { createSculpture, readSpin, type Sculpture } from '@/lib/hero/sculpture-renderer';
import { Spring } from '@/lib/hero/spring';

const WORD = ['O', 'v', 'e', 'r'] as const;
const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const ease = (n: number) => n * n * (3 - 2 * n);

/**
 * The closing "Over" in the hero's material. The DOM word and sphere keep their scroll motion and stay in charge of
 * layout, links and hover; this draws them as one liquid body, with crimson climbing into the r and e.
 * Without WebGL 2, or with reduced motion, the DOM version is simply what is seen.
 */
export default function FooterSculpture() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = canvasRef.current;
    const footer = document.getElementById('footer');
    const word = footer?.querySelector<HTMLElement>('.footer__word');
    const aperture = footer?.querySelector<HTMLElement>('.footer__aperture');
    const img = footer?.querySelector<HTMLImageElement>('.footer__img');
    const text = word?.firstChild;
    if (!canvas || !footer || !word || !aperture || !img || !(text instanceof Text)) return;

    let disposed = false;
    let sculpture: Sculpture | null = null;
    let near = false;
    let ticking = false;
    let last = 0;
    let dirty = true;
    let prevY: number | null = null;
    let nudgeX = 0;
    let nudgeY = 0;
    const size = { w: 0, h: 0, em: 0 };
    const wobX = new Spring();
    const wobY = new Spring();
    const bond = new Spring(0, 60, 7);
    const wick = new Spring(0, 26, 6);
    const swell = new Spring(1, 130, 8);
    const range = document.createRange();

    const style = getComputedStyle(word);
    let metrics: ReturnType<typeof measureFont> = null;

    const tick = (time: number) => {
      if (!sculpture || !metrics) return;
      const dt = last ? Math.min(time - last, 0.05) : 0.016;
      last = time;
      const own = canvas.getBoundingClientRect();
      if (own.bottom < 0 || own.top > window.innerHeight) return;

      const em = parseFloat(style.fontSize);
      const m = metrics.glyphs;
      const content = (metrics.fontAscent + metrics.fontDescent) * em;
      const centres: number[] = [];
      let base = 0;
      let rRight = 0;
      for (let i = 0; i < 4; i++) {
        const g = m[WORD[i]!]!;
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const box = range.getBoundingClientRect();
        const left = box.left - own.left;
        centres.push(left + ((g.left + g.right) / 2) * em);
        base = box.top - own.top + (box.height - content) / 2 + metrics.fontAscent * em;
        rRight = left + g.right * em;
      }
      const ball = aperture.getBoundingClientRect();
      const full = aperture.offsetWidth / 2;
      const live = ball.width / 2;

      if (dirty || size.em !== em) {
        dirty = false;
        size.em = em;
        size.w = canvas.clientWidth;
        size.h = canvas.clientHeight;
        sculpture.resize({ w: size.w, h: size.h, em, base, restR: full, maxDpr: size.w > size.h ? 1.5 : 2 });
      }

      // How far the full stop has grown into the sphere, 0 to 1, is the only thing scroll decides here.
      const seed = em * 0.095;
      const grown = clamp01((live - seed) / Math.max(full - seed, 1));
      const touch = ease(clamp01((grown - 0.25) / 0.6));

      const drop = prevY === null ? 0 : ball.top - own.top - prevY;
      prevY = ball.top - own.top;
      const limit = em * 0.09;
      const pull = (v: number) => Math.max(-limit, Math.min(limit, v));
      const wx = wobX.step(pull(nudgeX), dt);
      const wy = wobY.step(pull((drop / dt) * 0.05 + nudgeY), dt);
      nudgeX *= Math.exp(-dt / 0.09);
      nudgeY *= Math.exp(-dt / 0.09);
      const b = bond.step(touch, dt);
      const breath = Math.sin(time * 0.7) * 0.07;
      const w = wick.step(touch * (1.5 + breath), dt);
      const r = live * (1 + (swell.step(1, dt) - 1) * touch);

      const anchorX = rRight - em * 0.09;
      const anchorY = base - em * 0.4;
      sculpture.paint({
        x: ball.left - own.left + live,
        y: ball.bottom - own.top - r,
        r,
        ...readSpin(img),
        fx: touch,
        grav: 0.3 * b,
        bond: Math.max(0, b) * 0.8,
        wick: Math.max(0, w),
        wobX: wx,
        wobY: wy,
        anchorX,
        anchorY,
        strand: Math.max(0, b) * em * 0.062,
        pinch: 0.12,
        sag: wy * 0.6,
        base,
        slots: WORD.map((ch, i) => ({
          x: centres[i]!, turn: 0, depth: 0, from: ch, fromEm: em, into: '', intoEm: em,
        })),
      });
      if (canvas.style.visibility !== 'visible') {
        canvas.style.visibility = 'visible';
        word.style.opacity = '0';
        aperture.style.opacity = '0';
      }
    };

    const sync = () => {
      const run = near && sculpture !== null;
      if (run === ticking) return;
      ticking = run;
      last = 0;
      prevY = null;
      if (run) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    };

    const showDom = () => {
      canvas.style.visibility = 'hidden';
      word.style.opacity = '';
      aperture.style.opacity = '';
    };

    let booted = false;
    const boot = async () => {
      if (booted) return;
      booted = true;
      await document.fonts?.ready;
      if (!img.complete) await img.decode().catch(() => undefined);
      if (disposed) return;
      metrics = measureFont(style);
      if (!metrics) return;
      const made = await createSculpture(canvas, img, style, metrics, () => disposed, () => {
        sculpture = null;
        sync();
        showDom();
      });
      if (!made) return;
      if (disposed || made.broken) {
        made.release();
        return;
      }
      sculpture = made;
      sync();
    };

    // Prepared one and a half screens early, drawn only while it can be seen.
    const observer = new IntersectionObserver(
      ([entry]) => {
        near = Boolean(entry?.isIntersecting);
        if (near) boot().catch((error) => console.error('[footer] sculpture unavailable', error));
        sync();
      },
      { rootMargin: '150% 0px' }
    );
    observer.observe(canvas);
    const resize = new ResizeObserver(() => {
      dirty = true;
    });
    resize.observe(canvas);

    // The pointer stirs the liquid; entering the sphere makes it bounce.
    const stir = (event: PointerEvent) => {
      nudgeX += event.movementX * 1.1;
      nudgeY += event.movementY * 1.1;
    };
    const bounce = () => {
      swell.v += 1.5;
    };
    const line = word.parentElement!;
    line.addEventListener('pointermove', stir, { passive: true });
    aperture.addEventListener('pointerenter', bounce);

    return () => {
      disposed = true;
      observer.disconnect();
      resize.disconnect();
      line.removeEventListener('pointermove', stir);
      aperture.removeEventListener('pointerenter', bounce);
      gsap.ticker.remove(tick);
      sculpture?.release();
      sculpture = null;
      showDom();
    };
  }, []);

  return <canvas ref={canvasRef} className="footer__canvas" aria-hidden="true" />;
}
