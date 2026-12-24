'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * WorkTitle — Outline × Kinetic Typography for "Ideas WE made real."
 * Makes only "WE" animate: transparent white outline -> subtle horizontal expansion
 * (adjacent words yield gently without layout shift) -> directional masked crimson
 * (#c50e0d) fill synchronized with the #work horizontal portfolio entrance.
 */
export default function WorkTitle() {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      if (typeof window === 'undefined') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const title = titleRef.current;
      const section = title?.closest('#work') as HTMLElement | null;
      if (!title || !section) return;

      const we = title.querySelector<HTMLElement>('.work__we');
      const weOutline = title.querySelector<HTMLElement>('.work__we-outline');
      const weFill = title.querySelector<HTMLElement>('.work__we-fill');
      const before = title.querySelector<HTMLElement>('.work__word--before');
      const after = title.querySelector<HTMLElement>('.work__word--after');
      const dot = title.querySelector<HTMLElement>('.m-dot');
      if (!we || !weOutline || !weFill || !before || !after) return;

      // Single reversible ScrollTrigger timeline aligned 1:1 with #work entrance -> pin handoff
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 86%',
          end: 'top 4%',
          scrub: 0.45,
        },
      });

      // Stage 01 -> Stage 02: restrained 4% horizontal expansion (fixed tracking keeps W & E crisp)
      tl.fromTo(
        we,
        { scaleX: 1 },
        { scaleX: 1.04, ease: 'power2.inOut', duration: 0.72 },
        0
      );

      // Adjacent words yield subtly via pure composited transform (zero layout reflow/overlap)
      tl.fromTo(
        before,
        { x: '0em' },
        { x: '-0.03em', ease: 'power2.inOut', duration: 0.72 },
        0
      );
      tl.fromTo(
        [after, dot].filter(Boolean),
        { x: '0em' },
        { x: '0.03em', ease: 'power2.inOut', duration: 0.72 },
        0
      );

      // Stage 03: directional masked crimson fill sweeping left -> right in sync with expansion
      tl.fromTo(
        weFill,
        { clipPath: 'inset(0% 100% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut', duration: 0.8 },
        0.16
      );

      // Stage 04: retire crisp white stroke once solid crimson fill locks in (zero halo)
      tl.fromTo(
        weOutline,
        { opacity: 1 },
        { opacity: 0, ease: 'power1.out', duration: 0.14 },
        0.86
      );

      // The ribbon's heavy drop lands in "WE" just as the fill starts: it gives under the weight, its neighbours hop
      const landing = gsap
        .timeline({ paused: true })
        .fromTo(
          [weOutline, weFill],
          { scaleY: 1, scaleX: 1 },
          { scaleY: 0.72, scaleX: 1.07, transformOrigin: '50% 100%', duration: 0.13, ease: 'power2.out' },
          0
        )
        .to([weOutline, weFill], { scaleY: 1, scaleX: 1, duration: 1.3, ease: 'elastic.out(1.15, 0.36)' }, 0.13)
        .fromTo([before, after, dot].filter(Boolean), { y: 0 }, { y: '-0.09em', duration: 0.16, ease: 'power2.out' }, 0.06)
        .to([before, after, dot].filter(Boolean), { y: 0, duration: 0.9, ease: 'bounce.out' }, 0.22);
      ScrollTrigger.create({
        trigger: section,
        start: 'top 73%',
        onEnter: () => landing.restart(),
        onLeaveBack: () => landing.pause(0),
      });
    },
    { scope: titleRef }
  );

  return (
    <h2 ref={titleRef} className="m-text-3 work__title" id="work-title" aria-label="Ideas WE made real.">
      <span className="work__word work__word--before" aria-hidden="true">Ideas</span>
      <span className="work__we" aria-hidden="true">
        <span className="work__we-outline">WE</span>
        <span className="work__we-fill">WE</span>
      </span>
      <span className="work__word work__word--after" aria-hidden="true">made real</span>
      <span className="m-dot" aria-hidden="true" />
    </h2>
  );
}
