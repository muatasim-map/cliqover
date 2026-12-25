'use client';

import { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export interface CampaignPoster {
  id: string;
  num: string;
  client: string;
  category: string;
  delivered: string;
  purposeLead: string;
  purposeAccent: string;
  purposeTail?: string;
  src: string;
  url?: string;
  cursorMode?: 'view-case-study' | 'explore-project';
  ambientRgb: [number, number, number];
}

/** Exact Chromatic Gravity poster sequence with poster-ID-matched contextual storytelling */
const POSTERS: CampaignPoster[] = [
  {
    id: 'blind-buy',
    num: '01',
    client: 'Blind Buy',
    category: 'Creative Brand Experience',
    delivered: 'Created a distinctive digital experience.',
    purposeLead: 'To stand',
    purposeAccent: 'out.',
    src: '/images/case-studies/blind-buy.webp',
    url: 'https://blind-buy-landingpage.vercel.app/',
    cursorMode: 'explore-project',
    ambientRgb: [197, 14, 13],
  },
  {
    id: 'salama-radiator',
    num: '02',
    client: 'Salama Radiator',
    category: 'Google Ads & B2B Acquisition',
    delivered: 'Refined their Google Ads strategy.',
    purposeLead: 'To make every ad',
    purposeAccent: 'count.',
    src: '/images/case-studies/salama-radiator.webp',
    ambientRgb: [215, 38, 42],
  },
  {
    id: 'precisign',
    num: '03',
    client: 'PreciSign',
    category: 'Business Process Automation',
    delivered: 'Built a digital approval system.',
    purposeLead: 'To work',
    purposeAccent: 'smarter.',
    src: '/images/case-studies/precisign.webp',
    url: 'https://precisign-showcase.vercel.app/',
    cursorMode: 'explore-project',
    ambientRgb: [195, 40, 58],
  },
  {
    id: 'shopelegancia',
    num: '04',
    client: 'Shopelegancia',
    category: 'E-commerce Performance Marketing',
    delivered: 'Developed a performance marketing strategy.',
    purposeLead: 'To turn browsers into',
    purposeAccent: 'buyers.',
    src: '/images/case-studies/shopelegancia.webp',
    ambientRgb: [159, 18, 57],
  },
  {
    id: 'glowing-girl-spa',
    num: '05',
    client: 'Glowing Girl Spa',
    category: 'Instagram Lead Generation',
    delivered: 'Created targeted Instagram campaigns.',
    purposeLead: 'To attract the',
    purposeAccent: 'right',
    purposeTail: 'customers.',
    src: '/images/case-studies/glowing-girl-spa.webp',
    ambientRgb: [232, 84, 128],
  },
  {
    id: 'azmeel-travels',
    num: '06',
    client: 'Azmeel Travels',
    category: 'Destination-led Digital Experiences',
    delivered: 'Designed an immersive travel website.',
    purposeLead: 'To turn discovery into',
    purposeAccent: 'demand.',
    src: '/images/case-studies/azmeel-travels.webp',
    url: 'https://azmeel-demowebsite.vercel.app/',
    cursorMode: 'explore-project',
    ambientRgb: [242, 118, 92],
  },
  {
    id: 'arkan',
    num: '07',
    client: 'Arkan',
    category: 'B2B Digital Positioning',
    delivered: 'Designed a modern industrial website.',
    purposeLead: 'To build digital',
    purposeAccent: 'credibility.',
    src: '/images/case-studies/arkan.webp',
    url: 'https://arkandemo.vercel.app/',
    cursorMode: 'explore-project',
    ambientRgb: [245, 130, 32],
  },
  {
    id: 'kinzaad',
    num: '08',
    client: 'Kinzaad',
    category: 'B2B Lead Generation',
    delivered: 'Developed a B2B acquisition strategy.',
    purposeLead: 'To unlock new',
    purposeAccent: 'opportunities.',
    src: '/images/case-studies/kinzaad.webp',
    ambientRgb: [218, 172, 62],
  },
  {
    id: 'district-1',
    num: '09',
    client: 'District 1',
    category: 'Digital Product Strategy',
    delivered: 'Designed a multi-sport booking app.',
    purposeLead: 'To simplify every',
    purposeAccent: 'booking.',
    src: '/images/case-studies/district-1.webp',
    url: 'https://district1-demo1.vercel.app/',
    cursorMode: 'explore-project',
    ambientRgb: [185, 240, 58],
  },
  {
    id: 'sehri-finder',
    num: '10',
    client: 'Sehri Finder',
    category: 'SEO & GEO',
    delivered: 'Optimized their search visibility.',
    purposeLead: 'To get',
    purposeAccent: 'discovered.',
    src: '/images/case-studies/sehri-finder.webp',
    url: 'https://www.sehrifinder.com/',
    cursorMode: 'view-case-study',
    ambientRgb: [20, 175, 120],
  },
];

/** again (S05): Beyond the click — scroll-driven radial wheel with synchronized 2-line contextual storytelling */
export default function Again() {
  const sectionRef = useRef<HTMLElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const wheelRef = useRef<HTMLUListElement>(null);
  const ambientRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const line1Ref = useRef<HTMLParagraphElement>(null);
  const line2Ref = useRef<HTMLParagraphElement>(null);
  const orbitRefs = useRef<(HTMLLIElement | null)[]>([]);
  const perspRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tiltRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [heroIndex, setHeroIndex] = useState(0);
  const heroIndexRef = useRef(0);

  const total = POSTERS.length;

  useGSAP(
    () => {
      if (typeof window === 'undefined') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const section = sectionRef.current;
      const field = fieldRef.current;
      const wheel = wheelRef.current;
      const ambient = ambientRef.current;
      const fill = fillRef.current;
      if (!section || !field || !wheel || !ambient || !fill) return;

      const names = Array.from(section.querySelectorAll<HTMLElement>('.gw__name'));
      const sheens = Array.from(section.querySelectorAll<HTMLElement>('.gw__sheen'));

      // The heading swings up into place as the section arrives
      gsap.fromTo(
        section.querySelector('#again-title'),
        { yPercent: 90, rotation: 5, transformOrigin: '0% 100%', opacity: 0 },
        { yPercent: 0, rotation: 0, opacity: 1, ease: 'power3.out', scrollTrigger: { trigger: section, start: 'top 70%', end: 'top 8%', scrub: 0.5 } }
      );

      // The whole wheel leans into a fast scroll and swings back when it stops
      const swing = gsap.quickTo(wheel, 'rotationY', { duration: 0.7, ease: 'power3.out' });
      const dip = gsap.quickTo(wheel, 'rotationZ', { duration: 0.9, ease: 'back.out(2.2)' });
      const settle = gsap.delayedCall(0.09, () => { swing(0); dip(0); }).pause();
      const leanInto = (velocity: number) => {
        const v = gsap.utils.clamp(-1, 1, velocity / 2600);
        swing(v * -16);
        dip(v * 3.5);
        settle.restart(true);
      };

      const animateStoryChange = (dir: number) => {
        const l1 = line1Ref.current;
        const l2 = line2Ref.current;
        if (!l1 || !l2) return;

        const travel = dir >= 0 ? 1 : -1;
        gsap.fromTo(
          l1,
          { yPercent: travel * 105, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.42, ease: 'power3.out', overwrite: 'auto' }
        );
        gsap.fromTo(
          l2,
          { yPercent: travel * 115, rotation: travel * 5, transformOrigin: '100% 100%', opacity: 0 },
          { yPercent: 0, rotation: 0, opacity: 1, duration: 0.62, delay: 0.05, ease: 'back.out(1.7)', overwrite: 'auto' }
        );
      };

      const renderFromProgress = (rawProgress: number, dir: number) => {
        // Hold final card cleanly through 0.90..0.96, gentle depth settle only in final 4%
        const orbitT = Math.max(0, Math.min(1, (rawProgress - 0.02) / 0.88));
        const exitT = rawProgress > 0.96 ? (rawProgress - 0.96) / 0.04 : 0;
        const focus = orbitT * (total - 1);

        fill.style.transform = `scaleX(${Math.max(0.06, Math.min(1, 0.06 + orbitT * 0.94)).toFixed(4)})`;

        const i0 = Math.floor(focus);
        const i1 = Math.min(total - 1, i0 + 1);
        const frac = focus - i0;
        const c0 = POSTERS[i0]?.ambientRgb ?? [197, 14, 13];
        const c1 = POSTERS[i1]?.ambientRgb ?? [197, 14, 13];
        const r = Math.round(c0[0] + (c1[0] - c0[0]) * frac);
        const g = Math.round(c0[1] + (c1[1] - c0[1]) * frac);
        const b = Math.round(c0[2] + (c1[2] - c0[2]) * frac);
        ambient.style.setProperty('--gw-amb-rgb', `${r}, ${g}, ${b}`);
        ambient.style.opacity = String((1 - exitT * 0.35).toFixed(3));

        const nextHero = Math.round(focus);
        if (nextHero !== heroIndexRef.current) {
          heroIndexRef.current = nextHero;
          setHeroIndex(nextHero);
          animateStoryChange(dir);
        }

        const vw = window.innerWidth;
        const spreadX = vw < 640 ? vw * 0.52 : Math.min(vw * 0.215, 310);

        for (let i = 0; i < total; i++) {
          const orbitEl = orbitRefs.current[i];
          const perspEl = perspRefs.current[i];
          const tiltEl = tiltRefs.current[i];
          if (!orbitEl || !perspEl) continue;

          const d = i - focus;
          const absD = Math.abs(d);

          // The client's name goes by behind the posters, faster than they do
          const name = names[i];
          if (name) {
            const seen = Math.max(0, 1 - absD * 1.35) * (1 - exitT);
            name.style.visibility = seen ? 'visible' : 'hidden';
            name.style.opacity = seen.toFixed(3);
            name.style.transform = `translate(-50%, -50%) translateX(${(d * 62).toFixed(2)}vw) skewX(${(d * -9).toFixed(2)}deg)`;
          }

          if (absD > 2.4) {
            if (orbitEl.style.visibility !== 'hidden') {
              orbitEl.style.opacity = '0';
              orbitEl.style.visibility = 'hidden';
              orbitEl.style.pointerEvents = 'none';
              orbitEl.style.willChange = 'auto';
            }
            continue;
          }

          // Tangential spacing stays wide at the focal plane. Neighbours recede
          // around the same arc on forward and reverse scroll.
          const angle = d * 0.65;
          const depth = 1 - Math.cos(angle);
          const focalLift = Math.exp(-Math.pow(absD / 0.55, 2));
          const x = Math.sin(angle) * spreadX / Math.sin(0.65);
          const y = depth * 158 + exitT * 18;
          const z = -depth * 410 + focalLift * 70 - exitT * 72;
          const orbitScale = 1 - depth * 0.10 - exitT * 0.035;
          const scale = orbitScale * (1 + focalLift * 0.20);
          const rotY = -Math.sin(angle) * 30;
          const rotZ = Math.sin(angle) * 13;
          const brightness = 1 - Math.min(0.44, depth * 0.48);

          const visAlpha = absD > 1.85 ? 1 - (absD - 1.85) / 0.55 : 1;
          const opacity = Math.max(0, visAlpha * (1 - exitT * 0.22));

          orbitEl.style.zIndex = String(Math.round(100 - absD * 30));
          orbitEl.style.opacity = opacity.toFixed(3);
          orbitEl.style.visibility = opacity <= 0.01 ? 'hidden' : 'visible';
          orbitEl.style.willChange = opacity <= 0.01 ? 'auto' : 'transform, opacity';
          orbitEl.style.pointerEvents = absD < 0.45 && exitT < 0.5 ? 'auto' : 'none';
          orbitEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) scale(${scale.toFixed(4)})`;

          perspEl.style.transform = `rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;
          perspEl.style.filter = `brightness(${brightness.toFixed(3)})`;

          // A streak of light crosses each poster on its way in, and is gone once it stands in the middle
          const sheen = sheens[i];
          if (sheen) sheen.style.transform = `translateX(${((1.25 - d * 2.4) * 100).toFixed(1)}%) skewX(-14deg)`;

          if (tiltEl && absD >= 0.35) {
            gsap.set(tiltEl, { rotationX: 0, rotationY: 0 });
          }
        }
      };

      renderFromProgress(0, 1);

      const driver = { progress: 0 };
      let lastFocus = 0;
      gsap.to(driver, {
        onUpdate: () => {
          renderFromProgress(driver.progress, driver.progress >= lastFocus ? 1 : -1);
          lastFocus = driver.progress;
        },
        progress: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.2,
          onUpdate: (self) => leanInto(self.getVelocity()),
          invalidateOnRefresh: true,
          onRefresh: () => renderFromProgress(driver.progress, 1),
        },
      });
    },
    { scope: sectionRef }
  );

  const handlePointerMove = (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
    if (idx !== heroIndexRef.current) return;
    const tiltEl = tiltRefs.current[idx];
    if (!tiltEl) return;
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(tiltEl, {
      rotationY: nx * 3.5,
      rotationX: -ny * 3.0,
      duration: 0.4,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handlePointerLeave = (idx: number) => {
    const tiltEl = tiltRefs.current[idx];
    if (!tiltEl) return;
    gsap.to(tiltEl, {
      rotationX: 0,
      rotationY: 0,
      duration: 0.55,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  const activePoster = POSTERS[heroIndex] ?? POSTERS[0]!;

  return (
    <section ref={sectionRef} id="again" data-8b-section="again" aria-labelledby="again-title">
      <div className="gw__stage">
        <div ref={ambientRef} className="gw__ambient" aria-hidden="true" />
        <div className="gw__names" aria-hidden="true">
          {POSTERS.map((poster) => (
            <span
              key={poster.id}
              className="gw__name"
              style={{ '--glow': poster.ambientRgb.join(', '), fontSize: `min(${Math.min(23, 165 / poster.client.length).toFixed(1)}vw, 46svh)` } as React.CSSProperties}
            >
              {poster.client}
            </span>
          ))}
        </div>

        <div className="again__head">
          <h2 className="m-text-3" id="again-title">
            Beyond the click<span className="m-dot" aria-hidden="true" />
          </h2>
          <div className="gw__story" aria-live="polite">
            <div className="gw__story-mask">
              <p ref={line1Ref} className="gw__story-line1">
                {activePoster.delivered}
              </p>
            </div>
            <div className="gw__story-mask gw__story-mask--benefit">
              <p ref={line2Ref} className="gw__story-line2">
                {activePoster.purposeLead}{' '}
                <em className="t-serif gw__story-accent">{activePoster.purposeAccent}</em>
                {activePoster.purposeTail ? ` ${activePoster.purposeTail}` : null}
              </p>
            </div>
          </div>
        </div>

        <div ref={fieldRef} className="gw__field">
          <ul ref={wheelRef} className="gw__wheel">
            {POSTERS.map((poster, idx) => {
              const isHero = idx === heroIndex;
              const posterImg = (
                <img
                  className="gw__poster-img"
                  src={poster.src}
                  width="1086"
                  height="1448"
                  alt={`${poster.client} — ${poster.category}`}
                  loading={idx <= 3 ? 'eager' : 'lazy'}
                  decoding="async"
                />
              );

              return (
                <li
                  key={poster.id}
                  ref={(el) => {
                    orbitRefs.current[idx] = el;
                  }}
                  className="gw__orbit"
                  style={{ '--glow': poster.ambientRgb.join(', ') } as React.CSSProperties}
                >
                  <div
                    ref={(el) => {
                      perspRefs.current[idx] = el;
                    }}
                    className="gw__persp"
                  >
                    <div
                      ref={(el) => {
                        tiltRefs.current[idx] = el;
                      }}
                      className="gw__tilt"
                      onPointerMove={(e) => handlePointerMove(idx, e)}
                      onPointerLeave={() => handlePointerLeave(idx)}
                    >
                      {poster.url ? (
                        <a
                          className="gw__poster"
                          href={poster.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-hero={isHero ? 'true' : 'false'}
                          data-cursor={isHero ? poster.cursorMode : undefined}
                        >
                          {posterImg}
                          <span className="gw__sheen" aria-hidden="true" />
                        </a>
                      ) : (
                        <div className="gw__poster" data-hero={isHero ? 'true' : 'false'}>
                          {posterImg}
                          <span className="gw__sheen" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="gw__nav">
          <span className="gw__index" aria-live="polite">
            <strong>{activePoster.num}</strong> / {String(total).padStart(2, '0')}
          </span>
          <div className="gw__track" aria-hidden="true">
            <span ref={fillRef} className="gw__fill" style={{ transform: 'scaleX(0.06)' }} />
          </div>
        </div>
      </div>
    </section>
  );
}
