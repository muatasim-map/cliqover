'use client';

import { useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface ProcessStage {
  num: string;
  discipline: string;
  name: string;
  description: string;
  x: string;
  y: string;
}

const STAGES: ProcessStage[] = [
  {
    num: '01',
    discipline: 'RESEARCH & STRATEGY',
    name: 'Discover',
    description:
      'Understand your business, your audience and the challenge before we create.',
    x: '0',
    y: '-1',
  },
  {
    num: '02',
    discipline: 'BRAND & INTERFACE',
    name: 'Design',
    description:
      'Shape the strategy, identity and digital experience around your goals.',
    x: '1',
    y: '0',
  },
  {
    num: '03',
    discipline: 'CODE & MOTION',
    name: 'Build',
    description:
      'Bring ideas to life through creativity, code, content and technology.',
    x: '0',
    y: '1',
  },
  {
    num: '04',
    discipline: 'LAUNCH & SCALE',
    name: 'Grow',
    description:
      'Launch, measure, refine and turn good work into lasting growth.',
    x: '-1',
    y: '0',
  },
];

/** method (S07): Editorial Orbit — vertical "HOW WE WORK." rail, radial progress ring, and active-only stage display */
export default function Method() {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const verticalRef = useRef<HTMLHeadingElement>(null);
  const arcRef = useRef<SVGCircleElement>(null);
  const armRef = useRef<HTMLSpanElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const numFillRef = useRef<HTMLSpanElement>(null);
  const stageRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [dialActive, setDialActive] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const prevDirectionRef = useRef(1);

  useGSAP(
    () => {
      if (typeof window === 'undefined') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const section = sectionRef.current;
      const pin = pinRef.current;
      const vertical = verticalRef.current;
      const arc = arcRef.current;
      const arm = armRef.current;
      if (!section || !pin || !vertical || !arc || !arm) return;

      setDialActive(true);
      const stations = gsap.utils.toArray<HTMLElement>('.method__station', section);

      // Masked vertical heading reveal on entry
      gsap.fromTo(
        vertical,
        { yPercent: 100, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 82%',
            end: 'top 25%',
            scrub: 0.6,
          },
        }
      );

      // Initialize radial arc, runner arm, and stations
      gsap.set(arc, { attr: { 'stroke-dashoffset': 100 } });
      gsap.set(arm, { rotation: 0 });
      stations.forEach((st, idx) => {
        gsap.set(st, {
          scale: idx === 0 ? 1.05 : 0.68,
          opacity: idx === 0 ? 1 : 0.42,
        });
      });

      // Initialize right-side stage panels: only stage 0 visible
      stageRefs.current.forEach((el, idx) => {
        if (!el) return;
        const heading = el.querySelector('.method__heading');
        const desc = el.querySelector('.method__desc');
        const counter = el.querySelector('.method__counter');
        if (idx === 0) {
          gsap.set(el, { autoAlpha: 1 });
          gsap.set([heading, desc, counter], { yPercent: 0, opacity: 1, scaleY: 1 });
        } else {
          gsap.set(el, { autoAlpha: 0 });
        }
      });

      // Transition helper (fully reversible for forward & backward scroll)
      const transitionToStage = (nextIdx: number, dir: number) => {
        const prevIdx = activeIndexRef.current;
        if (nextIdx === prevIdx) return;
        activeIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);

        const prevEl = stageRefs.current[prevIdx];
        const nextEl = stageRefs.current[nextIdx];
        const travel = dir >= 0 ? 1 : -1;

        // Animate inside-circle contour number + outline-to-solid fill reveal
        if (numRef.current) {
          gsap.fromTo(
            numRef.current,
            { yPercent: travel * 55, opacity: 0, scaleY: 1.08 },
            { yPercent: 0, opacity: 1, scaleY: 1, duration: 0.45, ease: 'power3.out', overwrite: 'auto' }
          );
        }
        if (numFillRef.current) {
          gsap.fromTo(
            numFillRef.current,
            { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0.12 },
            { clipPath: 'inset(0% 0% 0% 0%)', opacity: 0.92, duration: 0.58, delay: 0.08, ease: 'power3.out', overwrite: 'auto' }
          );
        }

        // Hide previous right-side stage cleanly before revealing next (no overlap)
        if (prevEl) {
          gsap.to(prevEl, {
            autoAlpha: 0,
            duration: 0.12,
            ease: 'power2.in',
            overwrite: 'auto',
          });
        }

        // Reveal active right-side stage with masked vertical heading + subtle typographic stretch
        if (nextEl) {
          const heading = nextEl.querySelector('.method__heading');
          const desc = nextEl.querySelector('.method__desc');
          const counter = nextEl.querySelector('.method__counter');

          gsap.killTweensOf(nextEl);
          gsap.set(nextEl, { autoAlpha: 1 });
          gsap.fromTo(
            counter,
            { yPercent: travel * 40, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 0.34, delay: 0.1, ease: 'power2.out', overwrite: 'auto' }
          );
          gsap.fromTo(
            heading,
            { yPercent: travel * 110, scaleY: 1.14, opacity: 0 },
            { yPercent: 0, scaleY: 1, opacity: 1, duration: 0.45, delay: 0.1, ease: 'power3.out', overwrite: 'auto' }
          );
          gsap.fromTo(
            desc,
            { y: travel * 18, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.4, delay: 0.14, ease: 'power2.out', overwrite: 'auto' }
          );
        }
      };

      // Master pinned radial progress timeline (0 -> 1 across 4 quadrants)
      const master = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=245%',
          pin: pin,
          scrub: 0.35,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            prevDirectionRef.current = self.direction;
            const idx = p < 0.22 ? 0 : p < 0.48 ? 1 : p < 0.74 ? 2 : 3;
            if (idx !== activeIndexRef.current) {
              transitionToStage(idx, self.direction);
            }
          },
        },
      });

      // Continuous radial progress arc & orbiting runner arm
      master
        .to(arc, { attr: { 'stroke-dashoffset': 0 }, ease: 'none', duration: 1 }, 0)
        .to(arm, { rotation: 360, ease: 'none', duration: 1 }, 0);

      // Progressive red node activation synced to quadrant thresholds
      stations.forEach((station, idx) => {
        if (idx === 0) return;
        const at = idx * 0.25;
        master
          .to(station, { scale: 1.38, opacity: 1, duration: 0.05, ease: 'power2.out' }, at - 0.02)
          .to(station, { scale: 1, opacity: 1, duration: 0.06, ease: 'power2.inOut' }, at + 0.03);
      });
    },
    { scope: sectionRef }
  );

  const activeStage = STAGES[activeIndex] ?? STAGES[0]!;

  return (
    <section
      ref={sectionRef}
      id="method"
      data-8b-section="method"
      aria-labelledby="method-title"
    >
      <div ref={pinRef} className="method__pin">
        <div className="method__rail">
          <div className="method__rail-inner">
            <h2 ref={verticalRef} className="method__vertical" id="method-title">
              HOW WE WORK<span className="m-dot" aria-hidden="true" />
            </h2>
          </div>
        </div>

        <div className="method__grid">
          <div className="method__orbit-wrap">
            <div className="method__ring">
              <svg className="method__svg" viewBox="0 0 400 400" aria-hidden="true">
                <g className="method__dial-marks" stroke="currentColor" opacity=".32">
                  {Array.from({ length: 60 }, (_, tick) => (
                    <path key={tick} d={tick % 5 === 0 ? 'M200 39v9' : 'M200 39v3'} transform={`rotate(${tick * 6} 200 200)`} />
                  ))}
                </g>
                <circle className="method__track-inner" cx="200" cy="200" r="142" />
                <circle className="method__track" cx="200" cy="200" r="170" />
                <circle
                  ref={arcRef}
                  className="method__arc"
                  cx="200"
                  cy="200"
                  r="170"
                  pathLength="100"
                  strokeDasharray="100 100"
                  strokeDashoffset="100"
                />
              </svg>

              {STAGES.map((stage) => (
                <span
                  key={stage.num}
                  className="method__station"
                  style={{ '--x': stage.x, '--y': stage.y } as CSSProperties}
                  aria-hidden="true"
                />
              ))}

              <span ref={armRef} className="method__arm" aria-hidden="true">
                <span className="method__runner" />
              </span>

              <div className="method__core" aria-hidden="true">
                <div className="method__num-mask">
                  <span ref={numRef} className="method__num">
                    <span className="method__num-outline">{activeStage.num}</span>
                    <span ref={numFillRef} className="method__num-fill" aria-hidden="true">
                      {activeStage.num}
                    </span>
                  </span>
                </div>
                <span className="method__core-label">THE CLIQOVER METHOD</span>
              </div>
            </div>
          </div>

          <div className="method__panel" aria-live="polite">
            {STAGES.map((stage, idx) => {
              const isActive = idx === activeIndex;
              return (
                <div
                  key={stage.num}
                  ref={(el) => {
                    stageRefs.current[idx] = el;
                  }}
                  className="method__stage-item"
                  aria-hidden={dialActive && !isActive}
                >
                  <span className="method__counter">
                    <strong>{stage.num}</strong> / 04 <span className="method__discipline">· {stage.discipline}</span>
                  </span>
                  <div className="method__heading-mask">
                    <h3 className="method__heading">
                      {stage.name}
                      <span className="m-dot" aria-hidden="true" />
                    </h3>
                  </div>
                  <p className="m-text-5 method__desc">{stage.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
