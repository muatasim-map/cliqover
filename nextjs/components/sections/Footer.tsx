'use client';

import { useRef, type CSSProperties, type MouseEvent } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import OffscreenSection from '@/components/ui/OffscreenSection';
import FooterSculpture from '@/components/ui/FooterSculpture';
import { ABOUT_PAGE, SERVICE_PAGE } from '@/lib/site';

gsap.registerPlugin(useGSAP);

const EXPLORE_LINKS = [
  { href: '#capabilities', label: 'Services' },
  { href: SERVICE_PAGE, label: 'Websites & apps' },
  { href: ABOUT_PAGE, label: 'About us' },
  { href: '#work', label: 'Work' },
  { href: '#method', label: 'Approach' },
  { href: '#contact', label: 'Contact' },
];

const CONNECT_EMAILS = [
  { href: 'mailto:info@cliqover.com', label: 'info@cliqover.com' },
  { href: 'mailto:cliqover@gmail.com', label: 'cliqover@gmail.com' },
];

const CONNECT_SOCIALS = [
  { href: 'https://www.linkedin.com/company/cliqover/', label: 'LinkedIn' },
  { href: 'https://www.instagram.com/cliqover/', label: 'Instagram' },
  { href: 'https://youtube.com/@cliqover', label: 'YouTube' },
];

/** footer (S09): "Over." signature + 4-column editorial utility footer + magnetic Back to Top + open-source licences */
export default function Footer({ base = '' }: { base?: '' | '/' }) {
  const footerRef = useRef<HTMLDivElement>(null);
  const magneticRef = useRef<HTMLAnchorElement>(null);

  useGSAP(
    () => {
      if (typeof window === 'undefined') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (!window.matchMedia('(hover: hover)').matches) return;

      const btn = magneticRef.current;
      if (!btn) return;

      const xTo = gsap.quickTo(btn, 'x', { duration: 0.45, ease: 'power3.out' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.45, ease: 'power3.out' });

      const onMove = (e: globalThis.MouseEvent) => {
        const rect = btn.getBoundingClientRect();
        const relX = e.clientX - (rect.left + rect.width / 2);
        const relY = e.clientY - (rect.top + rect.height / 2);
        xTo(relX * 0.36);
        yTo(relY * 0.36);
      };

      const onLeave = () => {
        xTo(0);
        yTo(0);
      };

      btn.addEventListener('mousemove', onMove);
      btn.addEventListener('mouseleave', onLeave);
      return () => {
        btn.removeEventListener('mousemove', onMove);
        btn.removeEventListener('mouseleave', onLeave);
      };
    },
    { scope: footerRef }
  );

  const handleBackToTop = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <OffscreenSection as="footer" id="footer" data-8b-section="footer">
      <div ref={footerRef}>
        <FooterSculpture />
        <p className="m-text-2 footer__bye" style={{ '--len': '4' } as CSSProperties}>
          <span className="footer__word">Over</span>
          <a
            href="#top"
            onClick={handleBackToTop}
            className="footer__period footer__top"
            aria-label="Back to top"
            title="Back to top"
          >
            <span className="footer__aperture">
              <img className="footer__img" src="/images/hero-sphere.jpg" width="1200" height="1200" alt="" />
              <span className="footer__tint" />
            </span>
          </a>
        </p>

        <div className="footer__grid">
          {/* Column 01 — Brand */}
          <div className="footer__col footer__col--brand">
            <a href="#top" onClick={handleBackToTop} className="footer__brand-link" aria-label="Cliqover, back to top">
              <span className="footer__logo-wrap">
                <img
                  className="footer__logo-svg"
                  src="/images/logo/logo.svg"
                  alt="Cliqover Digital"
                  width={2401}
                  height={719}
                />
              </span>
            </a>
            <p className="m-text-5 footer__tagline">Because every click matters.</p>
            <p className="m-text footer__location">Dubai, UAE · Working worldwide.</p>
          </div>

          {/* Column 02 — Explore */}
          <nav className="footer__col" aria-label="Footer navigation">
            <p className="m-text-6 footer__label">Explore</p>
            <ul className="footer__list">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.href}>
                  <a className="m-link-2 footer__link" href={link.href.startsWith('#') && link.href !== '#contact' ? base + link.href : link.href}>
                    <span>{link.label}</span>
                    <svg className="footer__arrow" viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Column 03 — Connect */}
          <div className="footer__col">
            <p className="m-text-6 footer__label">Connect</p>
            <ul className="footer__list">
              {CONNECT_EMAILS.map((item) => (
                <li key={item.href}>
                  <a className="m-link-2 footer__link" href={item.href}>
                    <span>{item.label}</span>
                    <svg className="footer__arrow" viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" />
                    </svg>
                  </a>
                </li>
              ))}
              {CONNECT_SOCIALS.map((social) => (
                <li key={social.label}>
                  <a
                    className="m-link-2 footer__link footer__link--ext"
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>{social.label}</span>
                    <svg className="footer__arrow" viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 04 — Brand statement & magnetic Back to Top */}
          <div className="footer__col footer__col--statement">
            <p className="footer__statement">
              Always thinking <span className="footer__end"><em className="t-serif footer__serif">ahead</em><span className="m-dot" aria-hidden="true" /></span>
            </p>
            <a
              ref={magneticRef}
              href="#top"
              onClick={handleBackToTop}
              className="footer__backtop"
              aria-label="Back to top"
              title="Back to top"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </a>
          </div>
        </div>

        <div className="footer__legal m-text-6">
          <p>© 2026 Cliqover Digital.</p>
          <p>
            <a href="/licences.txt" className="m-link-2" style={{ color: 'inherit' }}>
              Open-source licences
            </a>
          </p>
        </div>
      </div>
    </OffscreenSection>
  );
}
