'use client';

import { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import NavMenu from '@/components/ui/NavMenu';

gsap.registerPlugin(useGSAP, ScrollTrigger);

type LogoTheme = 'dark' | 'light' | 'red';

const SECTION_THEME: Record<string, LogoTheme> = {
  hero: 'dark',
  statement: 'light',
  capabilities: 'dark',
  work: 'dark',
  labs: 'dark',
  again: 'dark',
  showreel: 'dark',
  method: 'light',
  contact: 'light',
  footer: 'dark',
};

/** navigation: fixed top bar with transparent adaptive Cliqover logo, section links, Start a project CTA, and phone menu */
export default function Navigation() {
  const headerRef = useRef<HTMLElement>(null);
  const [logoTheme, setLogoTheme] = useState<LogoTheme>('dark');
  const [isScrolled, setIsScrolled] = useState(false);

  useGSAP(
    () => {
      if (typeof window === 'undefined') return;

      const probeY = 38;
      const sections = Array.from(
        document.querySelectorAll<HTMLElement>('main [data-8b-section], footer[data-8b-section]')
      );
      const showreelWash = document.querySelector<HTMLElement>('#showreel .showreel__wash');
      let currentTheme: LogoTheme = 'dark';
      let currentScrolled = false;
      let rafId = 0;

      const syncAtProbe = () => {
        rafId = 0;
        const scrolledNow = window.scrollY > 36;
        if (scrolledNow !== currentScrolled) {
          currentScrolled = scrolledNow;
          setIsScrolled(scrolledNow);
        }

        let nextTheme: LogoTheme = currentTheme;

        for (const section of sections) {
          const rect = section.getBoundingClientRect();
          if (rect.top <= probeY && rect.bottom > probeY) {
            const key = section.getAttribute('data-8b-section') ?? '';
            const mapped = SECTION_THEME[key];
            if (mapped) {
              nextTheme = mapped;
              if (key === 'showreel' && showreelWash) {
                const washOpacity = parseFloat(getComputedStyle(showreelWash).opacity || '0');
                if (washOpacity >= 0.5) nextTheme = 'light';
              }
            }
            break;
          }
        }

        if (nextTheme !== currentTheme) {
          currentTheme = nextTheme;
          setLogoTheme(nextTheme);
        }
      };

      const scheduleSync = () => {
        if (!rafId) rafId = requestAnimationFrame(syncAtProbe);
      };

      syncAtProbe();
      window.addEventListener('scroll', scheduleSync, { passive: true });
      window.addEventListener('resize', scheduleSync, { passive: true });
      ScrollTrigger.addEventListener('refresh', scheduleSync);
      ScrollTrigger.addEventListener('scrollEnd', scheduleSync);

      return () => {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('scroll', scheduleSync);
        window.removeEventListener('resize', scheduleSync);
        ScrollTrigger.removeEventListener('refresh', scheduleSync);
        ScrollTrigger.removeEventListener('scrollEnd', scheduleSync);
      };
    },
    { scope: headerRef }
  );

  return (
    <header
      ref={headerRef}
      id="navigation"
      className="nav"
      data-8b-section="navigation"
      data-logo-theme={logoTheme}
      data-scrolled={isScrolled ? 'true' : 'false'}
    >
      <a className="nav__brand" href="#hero" aria-label="Cliqover, back to the top">
        <span className="nav__logo-wrap">
          <img
            className="nav__logo-svg"
            src="/images/logo/logo.svg"
            alt="Cliqover Digital"
            width={2401}
            height={719}
          />
        </span>
      </a>{" "}
      <nav className="nav__links" aria-label="Main">
        <ul data-8b-items=":scope > li">
          <li>
            <a className="m-link-2" href="#capabilities">Services</a>
          </li>
          <li>
            <a className="m-link-2" href="#work">Work</a>
          </li>
          <li>
            <a className="m-link-2" href="#method">Approach</a>
          </li>
        </ul>
      </nav>{" "}
      <a className="m-btn nav__cta" href="#contact">
        <span className="m-btn__label">Start a project</span>
      </a>{" "}
      <NavMenu />
    </header>
  );
}
