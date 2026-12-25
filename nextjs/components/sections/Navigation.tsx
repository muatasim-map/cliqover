'use client';

import { useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import NavMenu from '@/components/ui/NavMenu';
import { ABOUT_PAGE, SERVICE_PAGE } from '@/lib/site';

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
  contact: 'red',
  footer: 'dark',
  fold: 'dark',
  build: 'light',
  projects: 'dark',
  steps: 'light',
  about: 'dark',
  team: 'light',
  growth: 'dark',
};

/** navigation: fixed top bar with transparent adaptive Cliqover logo, section links, Start a project CTA, and phone menu */
export default function Navigation({ base = '' }: { /** '/' on pages other than the homepage, so section links lead back to it. */ base?: '' | '/' }) {
  const path = usePathname();
  const onServicePage = path === SERVICE_PAGE;
  const onAboutPage = path === ABOUT_PAGE;
  const headerRef = useRef<HTMLElement>(null);
  const [logoTheme, setLogoTheme] = useState<LogoTheme>('dark');
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');

  useGSAP(
    () => {
      if (typeof window === 'undefined') return;

      const probeY = 38;
      const sections = Array.from(
        document.querySelectorAll<HTMLElement>('main [data-8b-section], footer[data-8b-section]')
      );
      let currentTheme: LogoTheme = 'dark';
      let currentScrolled = false;
      let currentActive = '';
      let rafId = 0;

      const syncAtProbe = () => {
        rafId = 0;
        const scrolledNow = window.scrollY > 36;
        if (scrolledNow !== currentScrolled) {
          currentScrolled = scrolledNow;
          setIsScrolled(scrolledNow);
        }

        let nextTheme: LogoTheme = currentTheme;
        let nextActive = '';

        for (const section of sections) {
          const rect = section.getBoundingClientRect();
          if (rect.top <= probeY && rect.bottom > probeY) {
            const key = section.getAttribute('data-8b-section') ?? '';
            if (['capabilities', 'work', 'labs', 'method'].includes(key)) {
              nextActive = key;
            }
            const mapped = SECTION_THEME[key];
            if (mapped) {
              nextTheme = mapped;
              // The showreel's dark stage has closed over the white process section beneath it.
              if (section.hasAttribute('data-handoff')) {
                nextTheme = 'light';
                nextActive = 'method';
              }
            }
            break;
          }
        }

        if (nextTheme !== currentTheme) {
          currentTheme = nextTheme;
          setLogoTheme(nextTheme);
        }
        if (nextActive !== currentActive) {
          currentActive = nextActive;
          setActiveSection(nextActive);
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
      <a className="nav__brand" href={base || '#hero'} aria-label={base ? 'Cliqover home' : 'Cliqover, back to the top'}>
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
            <a className="m-link-2" href={`${base}#capabilities`} data-active={activeSection === 'capabilities' ? 'true' : undefined}>Services</a>
          </li>
          <li>
            <a className="m-link-2" href={SERVICE_PAGE} data-active={onServicePage ? 'true' : undefined} aria-current={onServicePage ? 'page' : undefined}>Websites &amp; apps</a>
          </li>
          <li>
            <a className="m-link-2" href={`${base}#work`} data-active={activeSection === 'work' ? 'true' : undefined}>Work</a>
          </li>
          <li>
            <a className="m-link-2" href={`${base}#labs`} data-active={activeSection === 'labs' ? 'true' : undefined}>Labs</a>
          </li>
          <li>
            <a className="m-link-2" href={`${base}#method`} data-active={activeSection === 'method' ? 'true' : undefined}>Approach</a>
          </li>
          <li>
            <a className="m-link-2" href={ABOUT_PAGE} data-active={onAboutPage ? 'true' : undefined} aria-current={onAboutPage ? 'page' : undefined}>About</a>
          </li>
        </ul>
      </nav>{" "}
      <a className="m-btn nav__cta" href="#contact">
        <span className="m-btn__label">Start a project</span>
      </a>{" "}
      <NavMenu base={base} />
    </header>
  );
}
