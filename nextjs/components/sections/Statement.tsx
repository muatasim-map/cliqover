'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const STATEMENT_LINKS = [
  { href: '#capabilities', label: 'Our services' },
  { href: '#work', label: 'Selected work' },
  { href: '#method', label: 'How we work' },
  { href: '#contact', label: 'Start a project' },
];

/** statement (S02): Manifesto with variable-weight Gabarito scroll motion, word-by-word illumination, and Living Ribbon origin dot */
export default function Statement() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (typeof window === 'undefined') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const section = sectionRef.current;
      if (!section) return;

      // Pure composited entrance (keeps resting font-weight & letter-spacing invariant
      // so .statement__dot stays pixel-locked to the Hero sphere & Crimson Unfurl origin)
      const indexNav = section.querySelector<HTMLElement>('.statement__index');
      if (indexNav) {
        gsap.fromTo(
          indexNav,
          { y: 24 },
          {
            y: -14,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 75%',
              end: 'bottom 20%',
              scrub: 0.6,
            },
          }
        );
      }
    },
    { scope: sectionRef }
  );

  return (
    <section ref={sectionRef} id="statement" data-8b-section="statement" aria-labelledby="statement-title">
      <h2 className="m-text-3 statement__title" id="statement-title">
        <span className="statement__line">
          <span className="statement__line-inner">Built to be seen.</span>
        </span>
        <span className="statement__line">
          <span className="statement__line-inner">
            Made to <em className="t-serif statement__serif">matter</em>
          </span>
          <span className="m-dot statement__dot" aria-hidden="true" />
        </span>
      </h2>
      <div className="statement__body">
        <p className="m-text-5 statement__lead" data-8b-motion="ink" data-8b-split="words">
          We bring marketing, design and technology together for one reason: growth. From reaching the right audiences to building brands, websites and automation, we make the things people come back&nbsp;to.
        </p>
        <nav className="statement__index" aria-label="On this page" data-8b-motion="arrive" data-8b-enter="85%">
          <ul data-8b-items=":scope > li">
            {STATEMENT_LINKS.map(({ href, label }) => (
              <li key={href}>
                <a className="m-link" href={href}>
                  <span className="m-link__label">{label}</span>
                  <svg className="m-link__arrow" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M2 8h11M9 3.5 13.5 8 9 12.5" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
