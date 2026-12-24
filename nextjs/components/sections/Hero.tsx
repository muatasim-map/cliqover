'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import OffscreenSection from '@/components/ui/OffscreenSection';
import HeroSculpture from '@/components/ui/HeroSculpture';
import CliqoverSymbol from '@/components/ui/CliqoverSymbol';

/** Easily replaceable media source for the hero sphere (future 3D/creative upgrade). */
const HERO_SPHERE_MEDIA = '/images/hero-sphere.jpg';

/** Arrives above "Over" as the letters turn (the footer tagline; its full stop is the crimson dot). */
const AFTER_LINE = ['Because', 'every', 'click', 'matters'];

/** hero: first screen: "Cliq." whose full stop is a giant liquid-textured sphere orbited by the CliqOver lamp (animation: scene:hero) */
export default function Hero() {
  const sheenRef = useRef<HTMLSpanElement>(null);
  const sphereDepthRef = useRef<HTMLSpanElement>(null);
  const orbitDepthRef = useRef<HTMLSpanElement>(null);

  // Subtle pointer-responsive depth parallax & specular sheen (zero WebGL, decoupled from CSS view-timeline)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const heroEl = document.getElementById('hero');
    const sheen = sheenRef.current;
    const sphereDepth = sphereDepthRef.current;
    const orbitDepth = orbitDepthRef.current;
    if (!heroEl || !sheen || !sphereDepth || !orbitDepth) return;

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId = 0;
    let isActive = true;

    let previousFrame = 0;
    const tick = (now: number) => {
      const elapsed = previousFrame ? Math.min(now - previousFrame, 48) : 16;
      previousFrame = now;
      const follow = 1 - Math.exp(-elapsed / 125);
      rafId = 0;
      const dx = targetX - curX;
      const dy = targetY - curY;
      curX += dx * follow;
      curY += dy * follow;

      sphereDepth.style.transform = `translate3d(${(curX * 10).toFixed(2)}px, ${(curY * 8).toFixed(2)}px, 0)`;
      orbitDepth.style.transform = `translate3d(${(curX * -14).toFixed(2)}px, ${(curY * -11).toFixed(2)}px, 0)`;
      sheen.style.setProperty('--sheen-x', `${(50 + curX * 26).toFixed(1)}%`);
      sheen.style.setProperty('--sheen-y', `${(38 + curY * 24).toFixed(1)}%`);

      if (isActive && (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002)) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (!rafId && isActive) rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (heroEl.classList.contains('is-offscreen')) return;
      targetX = (e.clientX / window.innerWidth) * 2 - 1;
      targetY = (e.clientY / window.innerHeight) * 2 - 1;
      schedule();
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    // Phase-lock hero-moon-counter startTime to hero-orbit via Web Animations API (0.00° net drift)
    const syncOrbitPhase = () => {
      const orbitEl = heroEl.querySelector('.hero__orbit');
      const uprightEl = heroEl.querySelector('.hero__moon-upright');
      if (!orbitEl || !uprightEl) return;
      const orbitAnim = orbitEl.getAnimations().find((a) => (a as CSSAnimation).animationName === 'hero-orbit');
      const counterAnim = uprightEl
        .getAnimations()
        .find((a) => (a as CSSAnimation).animationName === 'hero-moon-counter');
      if (orbitAnim && counterAnim && orbitAnim.startTime !== null) {
        counterAnim.startTime = orbitAnim.startTime;
      }
    };

    syncOrbitPhase();
    const mo = new MutationObserver(syncOrbitPhase);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-intro'] });
    const phaseTimer = window.setTimeout(syncOrbitPhase, 120);

    return () => {
      isActive = false;
      if (rafId) cancelAnimationFrame(rafId);
      window.clearTimeout(phaseTimer);
      mo.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <OffscreenSection id="hero" data-8b-section="hero" aria-labelledby="hero-title">
      <div className="hero__pin">
      <HeroSculpture />
      <div className="hero__intro">
        <p className="m-text-6 hero__eyebrow">Independent Digital Agency · Dubai</p>
        <p className="m-text-5 hero__lead">
          We&apos;re Cliqover, an independent digital agency. We design, build and grow brands, websites and digital products that people love. We&apos;d love to hear what you&apos;re working on.
        </p>{" "}
        <a className="m-link hero__link" href="#capabilities">
          <span className="m-link__label">Explore our services</span>
          <svg className="m-link__arrow" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 8h11M9 3.5 13.5 8 9 12.5" />
          </svg>
        </a>
      </div>
      <div className="hero__after">
        <p className="hero__after-line">
          {AFTER_LINE.map((word, i) => (
            <span key={word}>
              <span className="hero__after-mask">
                <span className="hero__after-word">
                  {word}
                  {i === AFTER_LINE.length - 1 && <span className="m-dot" aria-hidden="true" />}
                </span>
              </span>{' '}
            </span>
          ))}
        </p>
        <a className="m-link hero__link hero__after-link" href="#capabilities">
          <span className="m-link__label">Explore our services</span>
          <svg className="m-link__arrow" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 8h11M9 3.5 13.5 8 9 12.5" />
          </svg>
        </a>
      </div>
      <h1 className="m-text-2 hero__title" id="hero-title" style={{ '--len': '4' } as CSSProperties}>
        <span className="hero__word">
          <span className="hero__mask">
            <span className="hero__glyphs">Cliq</span>
          </span>
          <span className="hero__over" aria-hidden="true">ver</span>
        </span>
        <span className="hero__period" aria-hidden="true">
          <span className="hero__stage">
            <span className="hero__travel">
            <span ref={orbitDepthRef} className="hero__parallax-orbit">
              <span className="hero__orbit">
                <span className="hero__moon">
                  <span className="hero__moon-upright">
                    <span className="hero__moon-float">
                      <CliqoverSymbol className="hero__moon-svg" />
                    </span>
                  </span>
                </span>
              </span>
            </span>
            <span ref={sphereDepthRef} className="hero__parallax-sphere">
              <span className="hero__aperture">
                <img className="hero__img" src={HERO_SPHERE_MEDIA} width="1200" height="1200" alt="" fetchPriority="high" />
                <span ref={sheenRef} className="hero__sheen" />
                <span className="hero__tint" />
              </span>
            </span>
            </span>
          </span>
        </span>
      </h1>
      </div>
    </OffscreenSection>
  );
}
