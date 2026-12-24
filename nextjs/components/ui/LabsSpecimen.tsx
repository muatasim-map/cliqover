'use client';

import { useEffect, useRef, useState } from 'react';
import { Spring } from '@/lib/hero/spring';
import type { Category, SpecimenData } from '@/lib/labs/contract';
import s from './labs-specimen.module.css';

const flagged = (status: string) => status === 'issue_detected' || status === 'needs_attention';

// The score is the liquid: each category is a vessel of the hero's marbled crimson, filled to its score.
// It pours when first seen, overshoots on the hero's heavy spring and sloshes when touched.
// Text stays outside the glass.
function useLiquid(scores: (number | null)[]) {
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const kick = useRef<(index: number) => void>(() => {});
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLUListElement>(null);
  const key = scores.join();

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) { setSeen(true); observer.disconnect(); } }, { threshold: .3 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const photo = new Image();
    photo.src = '/images/hero-sphere.jpg';
    const vessels = scores.map((score, i) => {
      const to = typeof score === 'number' && (seen || still) ? Math.min(100, Math.max(0, score)) / 100 : 0;
      return { to, level: new Spring(still ? to : 0, 62, 6.2), slosh: new Spring(0, 90, 4.2), delay: i * .09 };
    });
    let raf = 0, last = 0, clock = 0;

    const draw = () => vessels.forEach((v, i) => {
      const canvas = canvases.current[i];
      const g = canvas?.getContext('2d');
      if (!canvas || !g) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      if (v.level.x <= .002) return;
      const top = h - v.level.x * (h - 4);
      const tilt = v.slosh.x;
      const swell = Math.min(7, Math.abs(v.level.v) * 9 + Math.abs(tilt) * .5);
      const surface = (x: number) => top + tilt * (x / w - .5) * 2 + swell * Math.sin((x / w) * Math.PI * 2 + clock * 7 + i);
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 3) g.lineTo(x, surface(x));
      g.lineTo(w, surface(w));
      g.lineTo(w, h);
      g.closePath();
      g.save();
      g.clip();
      g.fillStyle = '#8f0d10';
      g.fillRect(0, 0, w, h);
      if (photo.complete && photo.naturalWidth) {
        // A different fold of the same photo in every vessel; the folds lag behind the surface.
        const side = photo.naturalWidth, cut = side * .3;
        const sx = side * .14 + (i % 4) * side * .14, sy = side * .14 + Math.floor(i / 4) * side * .2;
        g.drawImage(photo, sx, sy, cut, cut * 1.9, -6, Math.min(top, h) * .3 - 10 + tilt, w + 12, h * 1.1);
      }
      const shade = g.createLinearGradient(0, 0, w, 0);
      shade.addColorStop(0, 'rgba(255,190,180,.22)');
      shade.addColorStop(.3, 'rgba(255,190,180,0)');
      shade.addColorStop(1, 'rgba(20,0,4,.55)');
      g.fillStyle = shade;
      g.fillRect(0, 0, w, h);
      g.restore();
      g.beginPath();
      for (let x = 0; x <= w; x += 3) g.lineTo(x, surface(x));
      g.lineTo(w, surface(w));
      g.strokeStyle = 'rgba(255,200,192,.85)';
      g.lineWidth = 1.5;
      g.stroke();
    });

    const frame = (now: number) => {
      const dt = Math.min(.05, last ? (now - last) / 1000 : .016);
      last = now;
      clock += dt;
      let moving = false;
      for (const v of vessels) {
        if (v.delay > 0) { v.delay -= dt; moving = true; continue; }
        v.level.step(v.to, dt);
        v.slosh.step(0, dt);
        if (!v.level.resting(v.to, .002) || !v.slosh.resting(0, .2)) moving = true;
      }
      draw();
      raf = moving ? requestAnimationFrame(frame) : 0;
      if (!moving) last = 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

    kick.current = index => {
      if (still || !vessels[index]) return;
      vessels[index].slosh.v += 190;
      wake();
    };
    photo.onload = () => { if (!raf) draw(); };
    const resize = new ResizeObserver(() => { if (!raf) draw(); });
    canvases.current.forEach(canvas => canvas && resize.observe(canvas));
    if (still) draw(); else wake();

    return () => { cancelAnimationFrame(raf); resize.disconnect(); photo.onload = null; };
    // `key` stands for `scores`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, seen]);

  return { root, canvases, kick, seen };
}

function useCount(target: number | null) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (target === null) { setValue(0); return; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setValue(target); return; }
    const start = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const t = Math.max(0, Math.min(1, (now - start) / 1300));
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return value;
}

export default function LabsSpecimen({ data, example = false, selected, onSelect, askHref, onAsk }: {
  data: SpecimenData;
  example?: boolean;
  selected?: string;
  onSelect?: (id: string) => void;
  askHref?: string;
  onAsk?: (category: Category) => void;
}) {
  const { categories, checks, overallScore } = data;
  const [own, setOwn] = useState('');
  const picked = selected ?? own;
  // With nothing picked, open on the weakest area so there is always a real finding on show.
  const weakest = [...categories].sort((a, b) => (a.score ?? 101) - (b.score ?? 101))[0];
  const open = categories.find(item => item.id === picked) ?? weakest;
  const { root, canvases, kick, seen } = useLiquid(categories.map(item => item.score));
  const count = useCount(seen ? overallScore : null);
  const inOpen = checks.filter(check => check.categoryId === open?.id);
  const gaps = inOpen.filter(check => flagged(check.status));
  const passed = inOpen.filter(check => check.status === 'passed').length;
  const site = data.finalUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');

  return <div className={s.specimen}>
    <div className={s.head}>
      <p className={s.total}>
        <b aria-hidden="true">{typeof overallScore === 'number' ? count : '—'}</b>
        <span aria-hidden="true">/100</span>
        <span className={s.spoken}>{typeof overallScore === 'number' ? `Website score ${overallScore} out of 100` : 'Website score not assessed'}</span>
      </p>
      <div className={s.whose}>
        <p className={s.tag}>{example ? 'Example · real audit' : 'Your audit'}</p>
        <p className={s.site}>{example ? `Our own site, ${site}, audited December 2026` : site}</p>
      </div>
    </div>
    <ul className={s.vessels} ref={root}>
      {categories.map((item, i) => <li key={item.id}>
        <button type="button" aria-pressed={item.id === open?.id}
          onPointerEnter={() => kick.current(i)}
          onClick={() => { kick.current(i); setOwn(item.id); onSelect?.(item.id); }}>
          <span className={s.glass} data-empty={item.score === null} aria-hidden="true">
            <canvas ref={node => { canvases.current[i] = node; }} />
          </span>
          <strong>{item.score ?? '—'}</strong>
          <span>{item.label}</span>
        </button>
      </li>)}
    </ul>
    {open && <div className={s.detail} aria-live="polite">
      <div>
        <h3>{open.label}</h3>
        <p>{passed} of {inOpen.length} checks passed{(open.coveragePercent ?? 100) < 100 ? ` · ${open.coveragePercent}% could be measured` : ''}</p>
        {askHref && onAsk && <a href={askHref} onClick={() => onAsk(open)}>Ask Cliqover about this →</a>}
      </div>
      {gaps.length
        ? <ul>{gaps.map(check => <li key={check.id}><b>{check.name}</b>{check.observedResult && <span>{check.observedResult}</span>}</li>)}</ul>
        : <p className={s.clear}>Nothing flagged here.</p>}
    </div>}
  </div>;
}
