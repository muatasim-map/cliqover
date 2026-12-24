'use client';

import { useEffect, useRef } from 'react';
import { MARKETS } from '@/lib/site';
import { createCasing } from '@/lib/hero/liquid-casing';
import { Spring } from '@/lib/hero/spring';
import s from './service-page.module.css';

const SHOTS = '/images/portfolio-lab/projects/sehri';
const BAR = 30;
const PHONE = 640 / 1385;
const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, n: number) => {
  const t = clamp01((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * A website folds into a phone. The screens are DOM; the hero's crimson liquid is a casing painted behind them, so it
 * never covers a picture or a word. It is dragged along by the fold and swings past it before it settles.
 * With reduced motion, or without scripts, both screens simply stand next to each other.
 */
export default function FoldHero() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const rig = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = section.current, box = stage.current, device = rig.current, view = canvas.current;
    if (!root || !box || !device || !view) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const casing = createCasing(view, box, 'rgba(197,14,13,.5)');
    if (!casing) return;

    // Slow and heavy, so the eye can follow the sides swinging back.
    const fold = new Spring(0, 15, 4.3);
    const open = new Spring(0, 58, 8);
    let raf = 0, last = 0, target = 0, visible = true;

    const aim = () => {
      const run = root.offsetHeight - window.innerHeight;
      const at = run > 0 ? -root.getBoundingClientRect().top / run : 0;
      const next = target ? Number(at > 0.12) : Number(at > 0.24);
      if (next !== target) {
        target = next;
        root.dataset.face = target ? 'app' : 'site';
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.04, last ? (now - last) / 1000 : 0.016);
      last = now;
      const { w: W, h: H } = casing.size;
      const f = fold.step(target, dt);
      const o = open.step(1, dt);
      const p = clamp01(f);

      const bw = Math.min(W * 0.9, (H * 0.76 - BAR) * 1.6);
      const ph = Math.min(H - 84, 660);
      const middle = Math.max(40, mix(bw * 0.36, ph * PHONE, f));
      const height = Math.max(60, mix(bw / 1.6 + BAR, ph, f));
      const angle = p * 176;
      const wing = Math.min(bw * 0.32, mix(bw * 0.32, middle - 12, p));
      const spread = middle + 2 * wing * Math.max(0, Math.cos((angle * Math.PI) / 180));

      // The liquid keeps its volume: the smaller the screen, the thicker the casing.
      const pad = mix(13, 24, p);
      const drop = Math.min(W, H) * 0.3;
      const opened = clamp01(o * 1.1);
      const goalW = mix(drop, spread + pad * 2, opened);
      const goalH = mix(drop, height + pad * 2, opened);
      casing.prime(drop * 0.2);
      casing.paint(goalW, goalH, mix(Math.min(goalW, goalH) / 2, mix(30, 58, p), clamp01(o)), f * 0.7, dt);

      const set = (name: string, value: number, unit = 'px') => device.style.setProperty(name, value.toFixed(2) + unit);
      set('--middle', middle);
      set('--tall', height);
      set('--wing', wing);
      set('--turn', angle, 'deg');
      set('--bar', BAR * (1 - smooth(0.25, 0.6, p)));
      set('--radius', mix(14, 34, p));
      set('--inner', mix(0, 34, smooth(0.35, 0.8, p)));
      set('--mobile', smooth(0.45, 0.78, p), '');
      set('--wings', 1 - smooth(0.82, 0.96, p), '');
      set('--dim', 1 - 0.6 * Math.sin(p * Math.PI * 0.5), '');
      set('--shown', smooth(0.62, 0.95, o), '');
      set('--grow', mix(0.82, 1, clamp01(o)) + (o > 1 ? (o - 1) * 0.4 : 0), '');
      // The whole screen turns while it folds, which is what shows its sides going back.
      set('--yaw', Math.sin(p * Math.PI) * -24 + casing.swayX.x * 0.12, 'deg');
      set('--pitch', Math.sin(p * Math.PI) * 9, 'deg');
      device.style.translate = `${(casing.swayX.x * 0.35).toFixed(2)}px ${(casing.swayY.x * 0.35).toFixed(2)}px`;
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } };

    const { measure, stir } = casing;
    const seen = new IntersectionObserver(([entry]) => { visible = Boolean(entry?.isIntersecting); wake(); });
    const resize = new ResizeObserver(measure);
    measure();
    aim();
    seen.observe(box);
    resize.observe(box);
    window.addEventListener('scroll', aim, { passive: true });
    box.addEventListener('pointermove', stir, { passive: true });
    wake();
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      resize.disconnect();
      window.removeEventListener('scroll', aim);
      box.removeEventListener('pointermove', stir);
    };
  }, []);

  const countries = `${MARKETS.slice(0, -1).join(', ')} and ${MARKETS.at(-1)}`;

  return (
    <section ref={section} id="top" className={s.hero} data-8b-section="fold" data-face="site" aria-labelledby="page-title">
      <div className={s.pin}>
        <div className={s.pitch}>
          <h1 className={s.title} id="page-title">
            We build <span className={s.site}>websites</span> and <span className={s.app}>apps</span><span className="m-dot" aria-hidden="true" />
          </h1>
          <p className={`m-text-5 ${s.lead}`}>
            Designed around your business and built from scratch. Based in Dubai, working across the {countries}.
          </p>
          <div className={s.actions}>
            <a className="m-btn" href="#contact"><span className="m-btn__label">Start a project</span></a>
            <a className="m-btn-2" href="/labs"><span className="m-btn__label">Free audit</span></a>
          </div>
        </div>

        <div className={s.stage} ref={stage}>
          <div className={s.still}>
            <img src={`${SHOTS}-desktop.webp`} alt="Sehri Finder website on a desktop screen" width={1280} height={800} loading="lazy" />
            <img src={`${SHOTS}-mobile.webp`} alt="Sehri Finder on a phone screen" width={640} height={1385} loading="lazy" />
          </div>
          <div className={s.motion} role="img" aria-label="The Sehri Finder website folding into a phone screen">
            <canvas ref={canvas} />
            <div className={s.rig} ref={rig}>
              <div className={s.body}>
                <div className={`${s.panel} ${s.left}`}><i><b /><b /><b /></i><span /></div>
                <div className={`${s.panel} ${s.right}`}><i /><span /></div>
                <div className={`${s.panel} ${s.middle}`}><i>sehrifinder.com</i><span /><em /></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
