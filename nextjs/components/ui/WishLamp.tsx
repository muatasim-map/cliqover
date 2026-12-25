'use client';

import { useEffect, useRef, useState } from 'react';
import { LAMP_BODY, LAMP_LID } from '@/lib/lamp-paths';
import { Spring } from '@/lib/hero/spring';

const VIEW = { x: 1086, y: 200, w: 312, h: 182 };
/** The mouth of the spout, as a share of the drawing. */
const SPOUT = { x: 0.045, y: 0.37 };
/** Pixels of rubbing that grant the wish. */
const RUB = 1100;

/** The drops of one pour: made once, then thrown by the browser's compositor, so the page is never redrawn. */
const DROPS = Array.from({ length: 14 }, (_, i) => ({ size: [30, 14, 22, 10, 36, 16, 12][i % 7]!, out: 70 + ((i * 53) % 130), up: 34 + ((i * 37) % 62), wait: i * 85 }));
const FALL = 460;

/** The logo's lamp: rub it (or press it) and the liquid pours from its spout, down behind the enquiry cards. */
export default function WishLamp() {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pourRef = useRef<HTMLSpanElement>(null);
  const grantRef = useRef<() => void>(() => {});
  const [granted, setGranted] = useState(false);

  useEffect(() => {
    const button = buttonRef.current;
    const beads = pourRef.current ? (Array.from(pourRef.current.children) as HTMLElement[]) : [];
    const lamp = button?.querySelector<SVGSVGElement>('svg');
    const lid = button?.querySelector<SVGPathElement>('.wish__lid');
    if (!button || !lamp || !lid) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const tilt = new Spring(0, 150, 7);
    const lift = new Spring(0, 210, 9);
    const squash = new Spring(0, 260, 9);
    let charge = 0;
    let pour = 0;
    let lean = 0;
    let raf = 0;
    let last = 0;

    const frame = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(0.04, (now - last) / 1000) : 0.016;
      last = now;
      pour = Math.max(0, pour - dt);
      lean *= Math.exp(-dt * 7);
      charge = Math.max(0, charge - dt * 0.09);
      const pouring = pour > 0;
      tilt.step(pouring ? -17 : lean, dt);
      lift.step(pouring ? 1 : charge * 0.45, dt);
      squash.step(0, dt);
      const rattle = pouring ? 0 : Math.sin(now / 26) * charge * 5;
      lamp.style.transform = `rotate(${tilt.x.toFixed(2)}deg) scale(${(1 + squash.x).toFixed(4)}, ${(1 - squash.x).toFixed(4)})`;
      lid.style.transform = `translateY(${(-34 * lift.x).toFixed(2)}px) rotate(${(rattle + lift.x * 9).toFixed(2)}deg)`;
      button.style.setProperty('--charge', Math.min(1, pouring ? 1 : charge).toFixed(3));

      const still = !pouring && charge === 0 && Math.abs(lean) < 0.05 && tilt.resting(0, 0.05) && lift.resting(0, 0.004) && squash.resting(0, 0.002);
      if (still) last = 0;
      else raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

    // Each drop's arc, worked out once per pour and handed to the browser as one transform animation
    const throwDrops = () => {
      const x = lamp.clientWidth * SPOUT.x;
      const y = lamp.clientHeight * (SPOUT.y + 0.14);
      beads.forEach((bead, i) => {
        const drop = DROPS[i]!;
        const frames = Array.from({ length: 9 }, (_, k) => {
          const t = k / 8;
          const rise = -4 * drop.up * t + (FALL + 4 * drop.up) * t * t;
          return {
            transform: `translate(${(x - drop.out * t - drop.size / 2).toFixed(1)}px, ${(y + rise - drop.size / 2).toFixed(1)}px) scale(${(0.5 + Math.min(0.5, t * 3)).toFixed(2)}, ${(0.5 + Math.min(0.5, t * 3) + t * 0.45).toFixed(2)})`,
            opacity: 1,
          };
        });
        bead.getAnimations().forEach((animation) => animation.cancel());
        bead.animate(frames, { duration: 950, delay: 120 + drop.wait });
      });
    };

    const grant = () => {
      charge = 0;
      pour = 1.7;
      squash.v += 3.2;
      lift.v += 14;
      setGranted(true);
      throwDrops();
      wake();
    };
    grantRef.current = grant;

    let from: { x: number; y: number } | null = null;
    const rub = (event: PointerEvent) => {
      if (from) {
        const dx = event.clientX - from.x;
        const way = Math.min(60, Math.hypot(dx, event.clientY - from.y));
        lean = Math.max(-12, Math.min(12, lean + dx * 0.16));
        if (pour <= 0) charge += way / RUB;
        if (charge >= 1) grant();
        wake();
      }
      from = { x: event.clientX, y: event.clientY };
    };
    const leave = () => { from = null; };
    button.addEventListener('pointermove', rub);
    button.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      button.removeEventListener('pointermove', rub);
      button.removeEventListener('pointerleave', leave);
      grantRef.current = () => {};
    };
  }, []);

  return (
    <div className="wish">
      <span ref={pourRef} className="wish__pour" aria-hidden="true">
        {DROPS.map((drop, i) => <i key={i} style={{ width: drop.size, height: drop.size }} />)}
      </span>
      <button ref={buttonRef} type="button" className="wish__lamp" onClick={() => { setGranted(true); grantRef.current(); }}>
        <span className="wish__glow" aria-hidden="true" />
        <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} aria-hidden="true">
          <defs>
            <linearGradient id="wish-metal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset=".55" stopColor="#ffeede" />
              <stop offset="1" stopColor="#ffc98a" />
            </linearGradient>
          </defs>
          <path className="wish__lid" d={LAMP_LID} fill="#fff" />
          <path d={LAMP_BODY} fill="url(#wish-metal)" fillRule="evenodd" />
        </svg>
        <span className="wish__hint" aria-live="polite">{granted ? 'Wish granted. Choose it below.' : 'Rub the lamp. Make a wish.'}</span>
      </button>
    </div>
  );
}
