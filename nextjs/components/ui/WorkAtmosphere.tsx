'use client';

import { useEffect, useRef } from 'react';
import { PORTFOLIO_PROJECTS } from '@/lib/portfolio-projects';

/** The light each project throws on the room behind the track. */
const GLOW: Record<string, string> = {
  district1: '150, 210, 40',
  arkan: '20, 140, 200',
  precisign: '20, 160, 150',
  azmeel: '50, 105, 215',
  deenflix: '205, 130, 40',
  blindbuy: '214, 24, 20',
  sehrifinder: '18, 150, 105',
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Depth for the project track: the cards stand on a curve round the viewer, lean with the speed of the scroll,
 * catch a streak of light as they come through the middle, and colour the room behind them.
 */
export default function WorkAtmosphere() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const work = rootRef.current?.closest<HTMLElement>('#work');
    if (!work || !document.querySelector('[data-8b-live]')) return;
    if (!window.matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)').matches) return;

    const cards = Array.from(work.querySelectorAll<HTMLElement>('.case'));
    const links = cards.map((card) => card.querySelector<HTMLElement>('.case__link'));
    const sheens = cards.map((card) => card.querySelector<HTMLElement>('.case__sheen'));
    const glows = Array.from(rootRef.current!.children) as HTMLElement[];
    const bead = work.querySelector<HTMLElement>('.work__bead');
    let raf = 0;
    let near = false;
    let lastY = window.scrollY;
    let lean = 0;

    const frame = () => {
      raf = 0;
      if (!near) return;
      const y = window.scrollY;
      const target = clamp((y - lastY) * 0.16, -7, 7);
      lastY = y;
      lean += (target - lean) * 0.14;

      const width = window.innerWidth;
      const box = work.getBoundingClientRect();
      const spots = cards.map((card) => {
        const r = card.getBoundingClientRect();
        return (r.left + r.width / 2 - width / 2) / (width * 0.64);
      });
      spots.forEach((p, i) => {
        const link = links[i];
        const glow = glows[i];
        const shown = Math.abs(p) < 1.35;
        if (link && shown) {
          const c = clamp(p, -1.2, 1.2);
          link.style.transform = `perspective(1300px) translateZ(${(-90 * Math.abs(c) ** 1.6).toFixed(1)}px) rotateY(${(-c * 17 - lean).toFixed(2)}deg)`;
        }
        if (sheens[i] && shown) sheens[i]!.style.transform = `translateX(${(clamp(0.55 - p, -1, 1) * 260 - 130).toFixed(1)}%) skewX(-16deg)`;
        if (glow) {
          const strength = clamp(1 - Math.abs(p) * 1.5, 0, 1);
          glow.style.opacity = strength.toFixed(3);
          glow.style.visibility = strength ? 'visible' : 'hidden';
        }
      });
      if (bead) bead.style.transform = `translateX(${(clamp(-box.top / Math.max(1, box.height - window.innerHeight), 0, 1) * 100).toFixed(2)}%)`;
      if (Math.abs(lean) > 0.03 || target) raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf && near) raf = requestAnimationFrame(frame); };
    const observer = new IntersectionObserver(([entry]) => {
      near = Boolean(entry?.isIntersecting);
      lastY = window.scrollY;
      wake();
    }, { rootMargin: '10%' });
    observer.observe(work);
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake, { passive: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      links.forEach((link) => link?.style.removeProperty('transform'));
    };
  }, []);

  return (
    <div ref={rootRef} className="work__glow" aria-hidden="true">
      {PORTFOLIO_PROJECTS.map((project) => (
        <span key={project.id} style={{ '--glow': GLOW[project.slug] ?? GLOW.blindbuy } as React.CSSProperties} />
      ))}
    </div>
  );
}
