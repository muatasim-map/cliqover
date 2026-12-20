'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import CliqoverSymbol from '@/components/ui/CliqoverSymbol';

const DISCOVERED = 'discovered'.split('');
const DESIRED = 'desired'.split('');
const CHOSEN = 'chosen'.split('');

/**
 * The Cliqover Effect — Director's Cut (~3.55s)
 * One continuous kinetic typographic composition governed by a single living
 * crimson drop that motivates every reveal, magnetic pull, punctuation snap,
 * full-viewport crimson swell, and seamless curved transformation into the S01 sphere.
 */
export default function Intro() {
  const rootRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const pulseRef = useRef<HTMLSpanElement>(null);
  const beRef = useRef<HTMLSpanElement>(null);

  const beSlot1Ref = useRef<HTMLSpanElement>(null);
  const beSlot2Ref = useRef<HTMLSpanElement>(null);
  const beSlot3Ref = useRef<HTMLSpanElement>(null);

  const discWrapRef = useRef<HTMLSpanElement>(null);
  const desWrapRef = useRef<HTMLSpanElement>(null);
  const chosWrapRef = useRef<HTMLSpanElement>(null);
  const punctAnchorRef = useRef<HTMLSpanElement>(null);

  const portalRef = useRef<HTMLDivElement>(null);
  const symWhiteRef = useRef<HTMLSpanElement>(null);
  const symLampRef = useRef<SVGSVGElement>(null);
  const portalImgRef = useRef<HTMLImageElement>(null);
  const satRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);
  const withRef = useRef<HTMLParagraphElement>(null);
  const wmRef = useRef<HTMLImageElement>(null);
  const ptrRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const html = document.documentElement;
    if (html.getAttribute('data-intro') !== 'active') return;

    const root = rootRef.current;
    const dot = dotRef.current;
    const pulse = pulseRef.current;
    const be = beRef.current;
    const beSlot1 = beSlot1Ref.current;
    const beSlot2 = beSlot2Ref.current;
    const beSlot3 = beSlot3Ref.current;
    const discWrap = discWrapRef.current;
    const desWrap = desWrapRef.current;
    const chosWrap = chosWrapRef.current;
    const punctAnchor = punctAnchorRef.current;
    const portal = portalRef.current;
    const symWhite = symWhiteRef.current;
    const symLamp = symLampRef.current;
    const portalImg = portalImgRef.current;
    const sat = satRef.current;
    const brand = brandRef.current;
    const withEl = withRef.current;
    const wm = wmRef.current;
    const ptr = ptrRef.current;

    if (
      !root || !dot || !pulse || !be || !beSlot1 || !beSlot2 || !beSlot3 ||
      !discWrap || !desWrap || !chosWrap || !punctAnchor ||
      !portal || !symWhite || !symLamp || !portalImg || !sat || !brand || !withEl || !wm || !ptr
    ) {
      html.setAttribute('data-intro', 'done');
      return;
    }

    let cancelled = false;
    let masterTl: gsap.core.Timeline | null = null;

    const heroStage = document.querySelector<HTMLElement>('#hero .hero__stage');
    const heroGlyphs = document.querySelector<HTMLElement>('#hero .hero__glyphs');
    const heroEyebrow = document.querySelector<HTMLElement>('#hero .hero__eyebrow');
    const heroLead = document.querySelector<HTMLElement>('#hero .hero__lead');
    const heroLink = document.querySelector<HTMLElement>('#hero .hero__link');
    const heroOrbit = document.querySelector<HTMLElement>('#hero .hero__orbit');
    const heroMoon = document.querySelector<HTMLElement>('#hero .hero__moon');
    const navEl = document.querySelector<HTMLElement>('#navigation');

    const finishIntro = () => {
      try {
        sessionStorage.setItem('cliqover_intro_seen', '1');
      } catch {
        // Ignore storage restrictions
      }
      if (heroStage) gsap.set(heroStage, { clearProps: 'opacity,visibility' });
      if (heroGlyphs) gsap.set(heroGlyphs, { clearProps: 'transform,opacity,clip-path,letter-spacing' });
      if (heroEyebrow) gsap.set(heroEyebrow, { clearProps: 'transform,opacity' });
      if (heroLead) gsap.set(heroLead, { clearProps: 'transform,opacity' });
      if (heroLink) gsap.set(heroLink, { clearProps: 'transform,opacity' });
      if (heroOrbit) gsap.set(heroOrbit, { clearProps: 'transform,opacity' });
      if (heroMoon) gsap.set(heroMoon, { clearProps: 'transform,opacity' });
      if (navEl) gsap.set(navEl, { clearProps: 'transform,opacity' });
      html.setAttribute('data-intro', 'done');
    };

    const failSafe = window.setTimeout(finishIntro, 8500);

    // Prepare hero elements immediately before fonts resolve
    if (heroStage) gsap.set(heroStage, { opacity: 0 });
    if (heroGlyphs) gsap.set(heroGlyphs, { yPercent: 95, opacity: 0, letterSpacing: '-0.02em' });
    if (heroEyebrow) gsap.set(heroEyebrow, { y: 14, opacity: 0 });
    if (heroLead) gsap.set(heroLead, { y: 22, opacity: 0 });
    if (heroLink) gsap.set(heroLink, { y: 16, opacity: 0 });
    if (heroOrbit) gsap.set(heroOrbit, { scale: 0.84, opacity: 0 });
    if (heroMoon) gsap.set(heroMoon, { scale: 0, opacity: 0 });
    if (navEl) gsap.set(navEl, { y: -18, opacity: 0 });

    const runTimeline = () => {
      if (cancelled) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cx = vw / 2;
      const cy = vh / 2;
      const symSize = Math.round(Math.max(108, Math.min(vw * 0.11, 148)));
      const symCy = cy - Math.round(Math.min(vh * 0.09, 82));

      // Exact optical slot positions measured after webfont metrics settle
      const rBe1 = beSlot1.getBoundingClientRect();
      const rBe2 = beSlot2.getBoundingClientRect();
      const rBe3 = beSlot3.getBoundingClientRect();

      const rDisc = discWrap.getBoundingClientRect();
      const rDes = desWrap.getBoundingClientRect();
      const rPunct = punctAnchor.getBoundingClientRect();

      const punctX = rPunct.left + rPunct.width / 2;
      const punctY = rPunct.top + rPunct.height / 2;
      const punctSize = Math.max(18, Math.round(rPunct.width));

      const stageRect = heroStage?.getBoundingClientRect();
      const targetDiam =
        stageRect && stageRect.width > 0 ? stageRect.width : Math.min(vw * 0.36, vh * 0.6);
      const targetCx = stageRect && stageRect.width > 0 ? stageRect.left + stageRect.width / 2 : vw * 0.66;
      const targetCy = stageRect && stageRect.height > 0 ? stageRect.top + stageRect.height / 2 : vh * 0.66;

      const moonRect = heroMoon?.getBoundingClientRect();
      const moonSize = moonRect && moonRect.width > 0 ? moonRect.width : Math.max(46, Math.min(vw * 0.044, 66));
      const moonCx = moonRect && moonRect.width > 0 ? moonRect.left + moonRect.width / 2 : targetCx;
      const moonCy = moonRect && moonRect.height > 0 ? moonRect.top + moonRect.height / 2 : targetCy - targetDiam * 0.59;

      const discChars = gsap.utils.toArray<HTMLElement>('.intro__ch', discWrap);
      const desChars = gsap.utils.toArray<HTMLElement>('.intro__ch', desWrap);
      const chosChars = gsap.utils.toArray<HTMLElement>('.intro__ch', chosWrap);

      // Initial optical placements
      gsap.set(dot, { xPercent: -50, yPercent: -50, left: cx, top: cy, width: 11, height: 11, opacity: 0, scale: 0 });
      gsap.set(pulse, { xPercent: -50, yPercent: -50, left: cx, top: cy, scale: 0.4, opacity: 0 });
      gsap.set(portal, { xPercent: -50, yPercent: -50 });
      gsap.set(symWhite, { xPercent: -50, yPercent: -50, scale: 0, opacity: 0 });
      gsap.set(sat, { xPercent: -50, yPercent: -50, left: cx, top: symCy, width: symSize, height: symSize, opacity: 0 });
      gsap.set(be, { x: rBe1.left, y: rBe1.top, opacity: 0 });
      gsap.set(discWrap, { clipPath: 'inset(0 100% 0 0)' });
      gsap.set(discChars, { scaleX: 0.62, y: 14, opacity: 0 });
      gsap.set(desWrap, { opacity: 1 });
      gsap.set(desChars, { opacity: 0, y: 18, skewX: -12, x: -16 });
      gsap.set(chosWrap, { opacity: 1 });
      gsap.set(chosChars, {
        opacity: 0,
        scale: 1.08,
        x: (i: number) => (i - (CHOSEN.length - 1) / 2) * 18,
      });

      const tl = gsap.timeline({
        onComplete: () => {
          window.clearTimeout(failSafe);
          finishIntro();
        },
      });
      masterTl = tl;

      // === SCENE 01 — THE SPARK (0.00 -> 0.28s) ===
      tl.to(dot, { scale: 1, opacity: 1, duration: 0.16, ease: 'back.out(3.0)' }, 0)
        .fromTo(
          pulse,
          { scale: 0.3, opacity: 0.85 },
          { scale: 2.35, opacity: 0, duration: 0.3, ease: 'power2.out' },
          0.05
        )
        .to(dot, { scaleX: 1.48, scaleY: 0.62, duration: 0.07, ease: 'power2.in' }, 0.13)
        .to(dot, { scaleX: 0.86, scaleY: 1.18, duration: 0.06, ease: 'power2.out' }, 0.2)
        .to(dot, { scaleX: 1, scaleY: 1, duration: 0.08, ease: 'back.out(2.0)' }, 0.25);

      // === SCENE 02 — BE DISCOVERED (0.28 -> 0.94s) ===
      // Dot rockets left->right across baseline with ink velocity stretch, slicing open "discovered"
      tl.to(be, { opacity: 1, duration: 0.18, ease: 'power2.out' }, 0.26)
        .to(dot, { left: rDisc.left - 8, top: rDisc.bottom - 12, duration: 0.09, ease: 'power2.in' }, 0.24)
        .to(
          dot,
          {
            left: rDisc.right + 16,
            top: rDisc.bottom - 12,
            scaleX: 3.1,
            scaleY: 0.52,
            duration: 0.44,
            ease: 'power3.inOut',
          },
          0.32
        )
        .to(dot, { scaleX: 0.72, scaleY: 1.28, duration: 0.09, ease: 'power2.out' }, 0.74)
        .to(dot, { scaleX: 1, scaleY: 1, duration: 0.12, ease: 'back.out(2.2)' }, 0.82)
        .to(
          discWrap,
          { clipPath: 'inset(-20% 0% -20% 0%)', duration: 0.42, ease: 'power3.inOut' },
          0.32
        )
        .to(
          discChars,
          { scaleX: 1, y: 0, opacity: 1, fontWeight: 800, stagger: 0.025, duration: 0.34, ease: 'back.out(1.9)' },
          0.32
        );

      // === SCENE 03 — BE DESIRED (0.94 -> 1.60s) ===
      // Discovered letters peel toward orb; orb swells with playful bounce & pulls "desired" via gravity
      tl.to(
        discChars,
        {
          scaleX: 0.68,
          y: -16,
          x: 20,
          opacity: 0,
          stagger: 0.012,
          duration: 0.2,
          ease: 'power2.in',
        },
        0.92
      )
        .to(be, { x: rBe2.left, y: rBe2.top, duration: 0.38, ease: 'back.out(1.5)' }, 0.96)
        .to(
          dot,
          {
            left: rDes.right + 20,
            top: rDes.top + rDes.height * 0.44,
            width: 26,
            height: 26,
            duration: 0.4,
            ease: 'back.out(1.9)',
          },
          0.94
        )
        .to(
          desChars,
          {
            opacity: 1,
            y: 0,
            x: (i: number) => 2 + i * 1.4,
            skewX: -6,
            stagger: 0.022,
            duration: 0.36,
            ease: 'back.out(2.1)',
          },
          1.02
        )
        .to(
          desChars,
          {
            x: 0,
            skewX: 0,
            duration: 0.26,
            ease: 'power3.out',
          },
          1.34
        );

      // === SCENE 04 — BE CHOSEN (1.60 -> 2.26s) ===
      // Desired drops seamlessly; bold letters converge tightly with crisp bounce; orb snaps onto period
      tl.to(
        desChars,
        {
          opacity: 0,
          y: -14,
          skewX: 4,
          stagger: 0.01,
          duration: 0.16,
          ease: 'power2.in',
        },
        1.56
      )
        .to(be, { x: rBe3.left, y: rBe3.top, duration: 0.32, ease: 'back.out(1.6)' }, 1.58)
        .to(
          chosChars,
          {
            opacity: 1,
            x: 0,
            scale: 1,
            stagger: { amount: 0.15, from: 'edges' },
            duration: 0.36,
            ease: 'back.out(1.7)',
          },
          1.64
        )
        .to(
          dot,
          {
            left: punctX,
            top: punctY,
            width: punctSize,
            height: punctSize,
            duration: 0.36,
            ease: 'back.out(2.2)',
          },
          1.66
        )
        .to(be, { x: rBe3.left - 5, duration: 0.06, ease: 'power2.out' }, 1.98)
        .to(be, { x: rBe3.left, duration: 0.18, ease: 'back.out(2.0)' }, 2.04);

      // === SCENE 05 — THE LAMP SYMBOL REVEAL & WITH CLIQOVER (2.22 -> 2.88s) ===
      // 1. Red dot pops open -> 2. White center blooms -> 3. Genie lamp reveals -> 4. With Cliqover rises
      tl.set(portal, { left: punctX, top: punctY, width: punctSize, height: punctSize, opacity: 1 }, 2.22)
        .set(dot, { opacity: 0 }, 2.23)
        .to([be, chosWrap], { opacity: 0, duration: 0.16, ease: 'power2.in' }, 2.22)
        .to(
          portal,
          {
            left: cx,
            top: symCy,
            width: symSize,
            height: symSize,
            duration: 0.36,
            ease: 'back.out(1.75)',
          },
          2.22
        )
        .to(symWhite, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(1.9)' }, 2.36)
        .fromTo(
          symLamp,
          { opacity: 0, scale: 0.72, clipPath: 'circle(0% at 50% 50%)' },
          { opacity: 1, scale: 1, clipPath: 'circle(75% at 50% 50%)', duration: 0.36, ease: 'back.out(1.75)' },
          2.46
        )
        .fromTo(brand, { opacity: 0 }, { opacity: 1, duration: 0.24, ease: 'power2.out' }, 2.54)
        .fromTo(withEl, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.22, ease: 'back.out(1.6)' }, 2.54)
        .fromTo(wm, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'back.out(1.6)' }, 2.58);

      // === SCENE 06 — SEAMLESS HERO TRANSFORMATION (2.88 -> 3.65s) ===
      // Symbol expands into crimson liquid-silk Hero sphere with playful overshoot while O-lamp arcs to orbit
      tl.set(root, { backgroundColor: 'transparent' }, 2.88)
        .to(brand, { opacity: 0, y: -14, duration: 0.2, ease: 'power2.in' }, 2.86)
        .to([symWhite, symLamp], { scale: 0.18, opacity: 0, duration: 0.24, ease: 'power2.in' }, 2.88)
        .to(portalImg, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 2.9)
        .to(
          portal,
          {
            keyframes: [
              {
                left: cx + (targetCx - cx) * 0.48 - vw * 0.04,
                top: symCy + (targetCy - symCy) * 0.36 - vh * 0.045,
                width: targetDiam * 1.16,
                height: targetDiam * 1.16,
                duration: 0.38,
                ease: 'power2.inOut',
              },
              {
                left: targetCx,
                top: targetCy,
                width: targetDiam,
                height: targetDiam,
                duration: 0.38,
                ease: 'back.out(1.45)',
              },
            ],
          },
          2.9
        )
        // Satellite O-lamp separates from the expanding symbol and lands on orbit with a lively bounce
        .set(sat, { opacity: 1, left: cx, top: symCy, width: symSize * 0.72, height: symSize * 0.72 }, 2.9)
        .to(
          sat,
          {
            keyframes: [
              {
                left: cx + (moonCx - cx) * 0.52 + vw * 0.055,
                top: Math.min(symCy, moonCy) - vh * 0.055,
                width: moonSize * 1.18,
                height: moonSize * 1.18,
                duration: 0.38,
                ease: 'power2.inOut',
              },
              {
                left: moonCx,
                top: moonCy,
                width: moonSize,
                height: moonSize,
                duration: 0.38,
                ease: 'back.out(1.8)',
              },
            ],
          },
          2.9
        );

      // Simultaneous hero emergence around the travelling sphere & satellite
      if (heroGlyphs) {
        tl.to(heroGlyphs, { yPercent: 0, opacity: 1, letterSpacing: '-0.065em', duration: 0.58, ease: 'power3.out' }, 3.0);
      }
      if (heroEyebrow) {
        tl.to(heroEyebrow, { y: 0, opacity: 1, duration: 0.44, ease: 'power3.out' }, 3.0);
      }
      if (heroLead) {
        tl.to(heroLead, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, 3.06);
      }
      if (heroLink) {
        tl.to(heroLink, { y: 0, opacity: 1, duration: 0.46, ease: 'power3.out' }, 3.14);
      }
      if (navEl) {
        tl.to(navEl, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, 3.08);
      }
      if (heroOrbit) {
        tl.to(heroOrbit, { scale: 1, opacity: 1, duration: 0.46, ease: 'back.out(1.3)' }, 3.14);
      }
      if (heroMoon) {
        tl.set(heroMoon, { scale: 1, opacity: 1 }, 3.63);
      }
      // Exact pixel lock handoff: zero cut, zero texture reset
      if (heroStage) {
        tl.set(heroStage, { opacity: 1 }, 3.63);
      }
      tl.to([portal, sat], { opacity: 0, duration: 0.08, ease: 'none' }, 3.64);
      tl.timeScale(0.82);
    };

    const fontsTimeout = window.setTimeout(runTimeline, 280);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          window.clearTimeout(fontsTimeout);
          if (!masterTl) runTimeline();
        })
        .catch(() => {
          window.clearTimeout(fontsTimeout);
          if (!masterTl) runTimeline();
        });
    } else {
      window.clearTimeout(fontsTimeout);
      runTimeline();
    }

    return () => {
      cancelled = true;
      window.clearTimeout(fontsTimeout);
      window.clearTimeout(failSafe);
      masterTl?.kill();
    };
  }, []);

  return (
    <div ref={rootRef} id="intro" aria-hidden="true">
      <div className="intro__stage">
        {/* Hidden measurement lockups for optical pixel-exact centering of each phrase */}
        <div className="intro__phrase">
          <span ref={beSlot1Ref} className="intro__be-slot">Be</span>
          <span ref={discWrapRef} className="intro__word intro__word--discovered">
            {DISCOVERED.map((ch, i) => (
              <span key={i} className="intro__ch">{ch}</span>
            ))}
          </span>
        </div>

        <div className="intro__phrase">
          <span ref={beSlot2Ref} className="intro__be-slot">Be</span>
          <span ref={desWrapRef} className="intro__word intro__word--desired">
            {DESIRED.map((ch, i) => (
              <span key={i} className="intro__ch">{ch}</span>
            ))}
          </span>
        </div>

        <div className="intro__phrase">
          <span ref={beSlot3Ref} className="intro__be-slot">Be</span>
          <span ref={chosWrapRef} className="intro__word intro__word--chosen">
            {CHOSEN.map((ch, i) => (
              <span key={i} className="intro__ch">{ch}</span>
            ))}
            <span ref={punctAnchorRef} className="intro__punct-anchor" />
          </span>
        </div>
      </div>

      {/* Persistent live "Be" anchor gliding continuously across the three statements */}
      <span ref={beRef} className="intro__be">Be</span>

      <span ref={pulseRef} className="intro__pulse" />
      <span ref={dotRef} className="intro__dot" />

      <div ref={portalRef} className="intro__portal">
        <span ref={symWhiteRef} className="intro__sym-white" />
        <svg
          ref={symLampRef}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="990 42 500 500"
          className="intro__sym-lamp"
          aria-hidden="true"
        >
          <g fill="#C50E0D">
            <path d="M 1235.5 207 L 1241.5 207 L 1248 212.5 L 1250 218.5 Q 1248.25 219.25 1249 222.5 L 1245 228.5 L 1246 231 L 1248.5 231 L 1255.5 234 L 1266 243.5 L 1270 252 L 1273.5 252 L 1280 257.5 L 1281 261.5 L 1279.5 263 L 1197.5 263 Q 1195.5 262.5 1196 259.5 L 1201.5 253 L 1205.5 252 L 1207 250.5 Q 1210.58 241.08 1218.5 236 L 1225.5 232 L 1230.5 231 L 1232 229.5 L 1232 227.5 L 1230 225.5 L 1230 223.5 L 1228 220.5 L 1228 216.5 Q 1230.33 210.33 1235.5 207 Z " />
            <path d="M 1127.5 246 L 1142.5 249 L 1152.5 255 L 1159 261.5 L 1164 271.5 L 1166.5 274 L 1175.5 273 L 1188.5 267 L 1288.5 267 L 1295.5 270 L 1306.5 270 L 1307.5 269 L 1314.5 268 L 1323.5 264 L 1325.5 264 L 1358.5 249 L 1380.5 249 L 1388.5 253 L 1391 255.5 Q 1391.75 257.75 1389.5 257 L 1388.5 258 L 1381.5 259 L 1372.5 263 L 1370.5 263 L 1360.5 269 L 1357.5 272 L 1356 272 L 1354.5 275 L 1326 302.5 L 1324.5 305 L 1304.5 323 L 1292.5 331 L 1278.5 338 L 1275.5 338 L 1269.5 341 L 1262.5 342 L 1260 344.5 Q 1261.75 345.42 1261 348 Q 1263.5 347.5 1264.5 350 L 1267.5 350 L 1273.5 353 L 1275.5 353 L 1284 358.5 Q 1283.25 360.75 1285.5 360 Q 1290 363 1292 368.5 L 1292 373.5 L 1290.5 375 L 1190.5 375 Q 1187.75 373.75 1189 368.5 L 1192 362 L 1193.5 362 L 1200.5 356 L 1211.5 351 L 1217.5 350 L 1220 347.5 L 1221 343.5 L 1219.5 342 L 1212.5 341 L 1209.5 339 L 1197.5 335 L 1185.5 328 L 1178.5 322 L 1176 322 Q 1176.75 325 1174.5 326 L 1170.5 327 L 1165.5 317 L 1157.5 315 L 1156.5 316 L 1148.5 317 L 1143.5 319 L 1129.5 319 L 1128.5 318 L 1121.5 317 L 1113.5 313 L 1099 299.5 L 1099 297.5 L 1095 290.5 Q 1096.25 285.75 1094 284.5 L 1094 273.5 L 1097 264.5 L 1101 258.5 L 1106.5 253 L 1113.5 249 L 1119.5 248 L 1120.5 247 L 1126.5 247 L 1127.5 246 Z M 1124 264 L 1120 266 L 1113 275 L 1113 288 L 1116 293 L 1122 298 L 1128 302 L 1131 303 L 1136 303 L 1137 304 L 1152 303 Q 1153 301 1158 302 L 1159 301 L 1153 291 L 1152 286 L 1145 273 Q 1141 268 1135 265 L 1132 264 L 1124 264 Z " />
          </g>
        </svg>
        <img
          ref={portalImgRef}
          className="intro__portal-img"
          src="/images/hero-sphere.jpg"
          width="1200"
          height="1200"
          alt=""
        />
      </div>

      <div ref={satRef} className="intro__sat">
        <CliqoverSymbol className="intro__sat-svg" />
      </div>

      <div ref={brandRef} className="intro__brand">
        <p ref={withRef} className="intro__with">With</p>
        <span className="intro__logo-wrap">
          <img
            ref={wmRef}
            className="intro__logo-svg"
            src="/images/logo/logo.svg"
            alt=""
            width={2401}
            height={719}
          />
          <span ref={ptrRef} style={{ display: 'none' }} aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}
