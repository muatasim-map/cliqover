'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

type CursorMode = 'default' | 'lens' | 'context' | 'magnetic' | 'hidden';
type CursorContrast = 'red' | 'white';

const MONUMENTAL_SELECTOR = [
  '#hero-title',
  '#statement-title',
  '#capabilities-title',
  '#work-title',
  '#again-title',
  '#method-title',
  '.method__heading',
  '#contact-title',
  '.footer__bye',
].join(',');

const MAGNETIC_SELECTOR = '.m-btn, .m-btn-2, .nav__cta, .nav__brand, .showreel__ctrl, .hero__moon, #statement .statement__dot';
const FORM_SELECTOR = 'input, textarea, select, [contenteditable="true"]';

/**
 * The Fluid Cliq: a single living drop of Cliqover red ink.
 * Combines velocity-driven elastic stretch, SVG metaball magnetic fusion,
 * circular mix-blend-mode lens over monumental type, contextual morphing,
 * and restrained tactile click micro-burst.
 */
export default function FluidCursor() {
  const [enabled, setEnabled] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLDivElement>(null);
  const labelMaskRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const bridgeRef = useRef<SVGPathElement>(null);
  const burstRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced) return;

    setEnabled(true);
    document.documentElement.setAttribute('data-fluid-cursor', 'true');
    return () => {
      document.documentElement.removeAttribute('data-fluid-cursor');
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const root = rootRef.current;
    const core = coreRef.current;
    const labelMask = labelMaskRef.current;
    const labelEl = labelRef.current;
    const bridge = bridgeRef.current;
    const burst = burstRef.current;
    if (!root || !core || !labelMask || !labelEl || !bridge || !burst) return;

    let mouseX = -100;
    let mouseY = -100;
    let posX = -100;
    let posY = -100;
    let hasMoved = false;

    let currentMode: CursorMode = 'default';
    let currentLabel = '';
    let currentContrast: CursorContrast = 'red';
    let magneticTarget: HTMLElement | null = null;
    let isPressed = false;

    const applyContrast = (contrast: CursorContrast) => {
      if (contrast === currentContrast) return;
      currentContrast = contrast;
      if (contrast === 'white') {
        root.style.setProperty('--cliq-color', '#ffffff');
        root.style.setProperty('--cliq-ink', '#0d0c11');
      } else {
        root.style.setProperty('--cliq-color', 'var(--color-3)');
        root.style.setProperty('--cliq-ink', 'var(--color-2)');
      }
    };

    const setMode = (nextMode: CursorMode, nextLabel = '') => {
      const cleanLabel = nextLabel.trim();
      const resolvedMode: CursorMode =
        nextMode === 'context' && !cleanLabel ? 'default' : nextMode;

      if (resolvedMode === currentMode && cleanLabel === currentLabel) return;
      currentMode = resolvedMode;
      currentLabel = resolvedMode === 'context' ? cleanLabel : '';

      core.setAttribute('data-mode', resolvedMode);
      root.setAttribute('data-mode', resolvedMode);

      gsap.killTweensOf([core, labelMask, labelEl]);

      if (resolvedMode === 'hidden') {
        gsap.to(core, { opacity: 0, duration: 0.16, ease: 'power2.out' });
        gsap.set(labelMask, { opacity: 0 });
        gsap.set(labelEl, { yPercent: 115 });
        labelEl.textContent = '';
        return;
      }

      if (resolvedMode === 'lens') {
        gsap.set(labelMask, { opacity: 0 });
        gsap.set(labelEl, { yPercent: 115 });
        labelEl.textContent = '';
        gsap.to(core, {
          width: 88,
          height: 88,
          opacity: 1,
          duration: 0.36,
          ease: 'power3.out',
        });
        return;
      }

      if (resolvedMode === 'context' && currentLabel) {
        labelEl.textContent = currentLabel;
        const measuredWidth = Math.ceil(labelEl.getBoundingClientRect().width) + 28;
        const targetWidth = Math.max(76, measuredWidth, currentLabel.length * 8.4 + 34);
        gsap.to(core, {
          width: targetWidth,
          height: 34,
          opacity: 1,
          duration: 0.34,
          ease: 'back.out(1.28)',
        });
        gsap.to(labelMask, { opacity: 1, duration: 0.18, delay: 0.04, ease: 'power2.out' });
        gsap.fromTo(
          labelEl,
          { yPercent: 115 },
          { yPercent: 0, duration: 0.28, delay: 0.03, ease: 'power3.out' }
        );
        return;
      }

      if (resolvedMode === 'magnetic') {
        gsap.set(labelMask, { opacity: 0 });
        gsap.set(labelEl, { yPercent: 115 });
        labelEl.textContent = '';
        gsap.to(core, {
          width: 11,
          height: 11,
          opacity: 1,
          duration: 0.26,
          ease: 'power2.out',
        });
        return;
      }

      // Default 7px living dot (clear label text immediately so an empty pill never flashes)
      gsap.set(labelMask, { opacity: 0 });
      gsap.set(labelEl, { yPercent: 115 });
      labelEl.textContent = '';
      gsap.to(core, {
        width: 7,
        height: 7,
        opacity: hasMoved ? 1 : 0,
        duration: 0.28,
        ease: 'power3.out',
      });
    };

    const resolveTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) {
        magneticTarget = null;
        applyContrast('red');
        setMode('default');
        return;
      }

      // Adaptive contrast on red #contact, crimson buttons, back-to-top circle, and red periods
      const inContact = Boolean(target.closest('#contact'));
      const inSurface = Boolean(target.closest('.m-surface'));
      const onRedSurface = Boolean(
        target.closest('.m-btn, .footer__backtop, .showreel__ctrl[data-active="true"], .footer__aperture, .hero__aperture')
      );
      applyContrast((inContact && !inSurface) || onRedSurface ? 'white' : 'red');

      // Preserve native form controls
      if (target.closest(FORM_SELECTOR)) {
        magneticTarget = null;
        setMode('hidden');
        return;
      }

      // Contextual morphing targets (genuine actions & destinations only)
      const backTopEl = target.closest('.footer__top, .footer__backtop');
      if (backTopEl) {
        magneticTarget = backTopEl instanceof HTMLElement ? backTopEl : null;
        setMode('context', 'Back to Top');
        return;
      }

      const videoEl = target.closest('.showreel__video');
      if (videoEl instanceof HTMLVideoElement) {
        magneticTarget = null;
        setMode('context', videoEl.paused ? 'Play' : 'Pause');
        return;
      }

      if (target.closest('[data-cursor="explore-project"]')) {
        magneticTarget = null;
        setMode('context', 'Explore Project');
        return;
      }

      if (target.closest('[data-cursor="view-case-study"]')) {
        magneticTarget = null;
        setMode('context', 'View Case Study');
        return;
      }

      if (target.closest('[data-cursor="start-project"], #statement .statement__index a[href="#contact"]')) {
        magneticTarget = null;
        setMode('context', 'Start a Project');
        return;
      }

      if (target.closest('#work .case__link, [data-cursor="view-project"]')) {
        magneticTarget = null;
        setMode('context', 'View Project');
        return;
      }

      if (target.closest('.hero__link, #statement .statement__index a')) {
        magneticTarget = null;
        setMode('context', 'Explore');
        return;
      }

      // Hero orbiting genie lamp -> crisp magnetic fusion cue with white ink on crimson mark
      const heroMoon = target.closest<HTMLElement>('.hero__moon');
      if (heroMoon) {
        magneticTarget = heroMoon;
        applyContrast('white');
        setMode('magnetic');
        return;
      }

      // Hero liquid-silk sphere -> subtle white circular lens response
      if (target.closest('.hero__aperture')) {
        magneticTarget = null;
        applyContrast('white');
        setMode('lens');
        return;
      }

      // Manifesto crimson punctuation dot -> restrained magnetic pull cue
      const stmtDot = target.closest<HTMLElement>('#statement .statement__dot');
      if (stmtDot) {
        magneticTarget = stmtDot;
        applyContrast('red');
        setMode('magnetic');
        return;
      }

      // Monumental typography -> circular Magnetic Lens
      if (target.closest(MONUMENTAL_SELECTOR)) {
        magneticTarget = null;
        setMode('lens');
        return;
      }

      // Designated CTAs & playback icons -> Magnetic Fusion
      const magEl = target.closest<HTMLElement>(MAGNETIC_SELECTOR);
      if (magEl) {
        magneticTarget = magEl;
        setMode('magnetic');
        return;
      }

      magneticTarget = null;
      setMode('default');
    };

    let cachedMagneticNodes = Array.from(document.querySelectorAll<HTMLElement>(MAGNETIC_SELECTOR));
    const refreshMagneticNodes = () => {
      cachedMagneticNodes = Array.from(document.querySelectorAll<HTMLElement>(MAGNETIC_SELECTOR));
    };

    const findNearbyMagnetic = (x: number, y: number): HTMLElement | null => {
      const halo = 38;
      for (const el of cachedMagneticNodes) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (x >= r.left - halo && x <= r.right + halo && y >= r.top - halo && y <= r.bottom + halo) {
          return el;
        }
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!hasMoved) {
        hasMoved = true;
        posX = mouseX;
        posY = mouseY;
        gsap.set(core, { opacity: 1 });
      }
      resolveTarget(e.target);

      // Proximity magnetic halo check when in default mode
      if (currentMode === 'default' || currentMode === 'magnetic') {
        const near = findNearbyMagnetic(mouseX, mouseY);
        if (near && currentMode === 'default') {
          magneticTarget = near;
          setMode('magnetic');
        } else if (!near && currentMode === 'magnetic') {
          magneticTarget = null;
          setMode('default');
        }
      }
    };

    const onPointerDown = () => {
      isPressed = true;
      if (currentMode === 'hidden') return;
      gsap.to(core, { scale: 0.74, duration: 0.1, ease: 'power2.out', overwrite: 'auto' });
    };

    const onPointerUp = (e: PointerEvent) => {
      isPressed = false;
      if (currentMode === 'hidden') return;
      gsap.to(core, { scale: 1, duration: 0.28, ease: 'back.out(1.6)', overwrite: 'auto' });

      // Short restrained radial micro-burst
      gsap.killTweensOf(burst);
      gsap.set(burst, { x: posX, y: posY, scale: 0.5, opacity: 0.65 });
      gsap.to(burst, { scale: 2.9, opacity: 0, duration: 0.36, ease: 'power2.out' });

      // Update Play/Pause label immediately on video click
      if (e.target instanceof HTMLVideoElement && e.target.classList.contains('showreel__video')) {
        requestAnimationFrame(() => {
          setMode('context', e.target instanceof HTMLVideoElement && e.target.paused ? 'Play' : 'Pause');
        });
      }
    };

    const onMouseLeave = () => {
      hasMoved = false;
      magneticTarget = null;
      gsap.to(core, { opacity: 0, duration: 0.2 });
      gsap.to(bridge, { opacity: 0, duration: 0.15 });
    };

    let settled = false;
    let bridgeVisible = false;

    // Frame-rate-independent ticker for liquid inertia, velocity stretch & metaball bridge
    const tick = (_time: number, deltaMs: number) => {
      if (!hasMoved) return;

      const dt = Math.min(deltaMs, 48) / 1000;
      const follow = 1 - Math.exp(-22 * dt);

      const prevX = posX;
      const prevY = posY;
      posX += (mouseX - posX) * follow;
      posY += (mouseY - posY) * follow;

      const vx = posX - prevX;
      const vy = posY - prevY;
      const speed = Math.hypot(vx, vy);
      const distToTarget = Math.hypot(mouseX - posX, mouseY - posY);

      if (distToTarget < 0.05 && speed < 0.02 && !isPressed && currentMode !== 'magnetic') {
        if (settled) return;
        settled = true;
      } else {
        settled = false;
      }

      // Apply organic directional stretch only when dot/magnetic (never distort text pill or lens)
      if (!isPressed) {
        if (currentMode === 'default' || currentMode === 'magnetic') {
          const stretch = Math.min(speed * 0.032, 0.48);
          const scaleX = 1 + stretch;
          const scaleY = 1 / Math.sqrt(scaleX);
          const angle = speed > 0.35 ? (Math.atan2(vy, vx) * 180) / Math.PI : 0;
          core.style.transform = `translate3d(${posX.toFixed(2)}px, ${posY.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(1)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
        } else {
          core.style.transform = `translate3d(${posX.toFixed(2)}px, ${posY.toFixed(2)}px, 0) translate(-50%, -50%)`;
        }
      } else {
        core.style.transform = `translate3d(${posX.toFixed(2)}px, ${posY.toFixed(2)}px, 0) translate(-50%, -50%) scale(0.74)`;
      }

      // Lightweight SVG metaball bridge when approaching/hovering magnetic CTAs
      if (currentMode === 'magnetic' && magneticTarget && hasMoved) {
        const rect = magneticTarget.getBoundingClientRect();
        const anchorX = Math.max(rect.left, Math.min(posX, rect.right));
        const anchorY = Math.max(rect.top, Math.min(posY, rect.bottom));
        const dx = anchorX - posX;
        const dy = anchorY - posY;
        const dist = Math.hypot(dx, dy);

        if (dist > 3 && dist < 56) {
          const nx = -dy / dist;
          const ny = dx / dist;
          const rDot = 4.5;
          const rBase = Math.max(4, 14 - dist * 0.16);
          const midX = (posX + anchorX) * 0.5;
          const midY = (posY + anchorY) * 0.5;
          const pinch = Math.max(1.5, 4 - dist * 0.05);

          const p1x = posX + nx * rDot;
          const p1y = posY + ny * rDot;
          const p2x = anchorX + nx * rBase;
          const p2y = anchorY + ny * rBase;
          const p3x = anchorX - nx * rBase;
          const p3y = anchorY - ny * rBase;
          const p4x = posX - nx * rDot;
          const p4y = posY - ny * rDot;

          const c1x = midX + nx * pinch;
          const c1y = midY + ny * pinch;
          const c2x = midX - nx * pinch;
          const c2y = midY - ny * pinch;

          bridge.setAttribute(
            'd',
            `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)} L ${p3x.toFixed(1)} ${p3y.toFixed(1)} Q ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p4x.toFixed(1)} ${p4y.toFixed(1)} Z`
          );
          bridge.style.opacity = String(Math.max(0, 1 - dist / 56));
          bridgeVisible = true;
        } else if (bridgeVisible) {
          bridge.style.opacity = '0';
          bridgeVisible = false;
        }
      } else if (bridgeVisible) {
        bridge.style.opacity = '0';
        bridgeVisible = false;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('resize', refreshMagneticNodes, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    gsap.ticker.add(tick);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', refreshMagneticNodes);
      document.removeEventListener('mouseleave', onMouseLeave);
      gsap.ticker.remove(tick);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div ref={rootRef} className="fluid-cliq" aria-hidden="true" data-mode="default">
      <svg className="fluid-cliq__svg">
        <path ref={bridgeRef} className="fluid-cliq__bridge" d="" />
      </svg>
      <div ref={coreRef} className="fluid-cliq__core" data-mode="default">
        <span ref={labelMaskRef} className="fluid-cliq__label-mask">
          <span ref={labelRef} className="fluid-cliq__label" />
        </span>
      </div>
      <span ref={burstRef} className="fluid-cliq__burst" />
    </div>
  );
}
