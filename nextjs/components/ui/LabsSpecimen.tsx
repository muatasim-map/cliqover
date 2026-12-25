'use client';

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { createLiquid, type Liquid } from '@/lib/labs/liquid';
import type { Category, SpecimenData } from '@/lib/labs/contract';
import s from './labs-specimen.module.css';

const flagged = (status: string) => status === 'issue_detected' || status === 'needs_attention';

// The score is the liquid: each category is a vessel of the hero's marbled crimson, filled to its score.
// It pours in when first seen and can be stirred and poked. Text stays outside the glass.
function useLiquid(scores: (number | null)[]) {
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const liquid = useRef<Liquid | null>(null);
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
    if (!seen && !still) return;
    const levels = scores.map(score => (typeof score === 'number' ? Math.min(100, Math.max(0, score)) / 100 : 0));
    const running = createLiquid(canvases.current.slice(0, scores.length), levels, still);
    liquid.current = running;
    return () => { running.destroy(); liquid.current = null; };
    // `key` stands for `scores`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, seen]);

  return { root, canvases, liquid, seen };
}

/** Where the pointer is across the glass of this button. */
const across = (event: MouseEvent<HTMLElement>, canvas: HTMLCanvasElement | null | undefined) =>
  canvas ? event.clientX - canvas.getBoundingClientRect().left : 0;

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
  const { root, canvases, liquid, seen } = useLiquid(categories.map(item => item.score));
  const count = useCount(seen ? overallScore : null);
  const inOpen = checks.filter(check => check.categoryId === open?.id);
  const gaps = inOpen.filter(check => flagged(check.status));
  const passed = inOpen.filter(check => check.status === 'passed').length;
  const site = data.finalUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');

  return <div className={s.specimen} style={{ '--count': categories.length, '--pick': categories.findIndex(item => item.id === open?.id) } as CSSProperties}>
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
          onPointerMove={event => liquid.current?.stir(i, across(event, canvases.current[i]), event.movementX, event.movementY)}
          onClick={event => { liquid.current?.poke(i, event.detail ? across(event, canvases.current[i]) : undefined); setOwn(item.id); onSelect?.(item.id); }}>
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
