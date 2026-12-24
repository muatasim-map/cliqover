'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import CliqoverSymbol from '@/components/ui/CliqoverSymbol';
import { BEAT, LAMP_FLIGHT, buildIntroTimeline, seedState, type IntroLayout } from '@/lib/hero/intro-choreography';

const WORDS = ['discovered', 'desired', 'chosen'] as const;

/** The symbol's viewBox is wider than its ring by this much, so symbol and drop coincide edge to edge. */
const SYMBOL = 1.144;
/** The hero's own idle motion (styles/sections/hero.css), matched at the handoff so nothing starts or stops. */
const SILK_DRIFT = 360 / 46;
const ORBIT_SPEED = (2 * Math.PI) / 13;

/** Droplets thrown by the big landing: reach, height and size in radii of the full stop, and how soon each returns. */
const BITS = [
  { x: -4.6, y: 3.2, r: 0.2, rate: 1.1 },
  { x: -2.6, y: 5.4, r: 0.3, rate: 1 },
  { x: -1, y: 3.6, r: 0.16, rate: 1.4 },
  { x: 1.3, y: 6.2, r: 0.22, rate: 1.05 },
  { x: 2.9, y: 4.1, r: 0.32, rate: 1.15 },
  { x: 4.9, y: 2.3, r: 0.17, rate: 1.3 },
] as const;

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const bezier = (a: number, b: number, c: number, d: number, t: number) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};

/**
 * The Cliqover Effect (about 8 seconds): one drop of the hero's crimson liquid writes the three promises,
 * swallows the last, opens into the lamp, then lets the lamp go and swells into the hero sphere.
 * The timeline lives in lib/hero/intro-choreography.ts; this component measures, paints and hands over to the hero.
 */
export default function Intro() {
  const rootRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (html.getAttribute('data-intro') !== 'active') return;
    const root = rootRef.current;
    const skip = skipRef.current;
    const hero = document.getElementById('hero');
    if (!root || !skip || !hero) {
      html.setAttribute('data-intro', 'done');
      return;
    }
    const $ = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
    const $h = (selector: string) => hero.querySelector<HTMLElement>(selector);

    const drop = $('.intro__drop');
    const body = $('.intro__body');
    const shade = $('.intro__shade');
    const silk = $('.intro__silk');
    const sheen = $('.intro__sheen');
    const bead = $('.intro__bead');
    const white = $('.intro__sym-white');
    const lamp = root.querySelector<SVGSVGElement>('.intro__sym-lamp')!;
    const tail = $('.intro__tail');
    const glow = $('.intro__glow');
    const sat = $('.intro__sat');
    const seed = $('.intro__seed');
    const bits = [...root.querySelectorAll<HTMLElement>('.intro__bit')];
    const pulse = $('.intro__pulse');

    const heroSphere = $h('.hero__parallax-sphere');
    const heroAperture = $h('.hero__aperture');
    const heroSheen = $h('.hero__sheen');
    const heroOrbit = $h('.hero__parallax-orbit');
    const heroMoon = $h('.hero__moon');
    const heroGlyphs = $h('.hero__glyphs');
    const heroPeriod = $h('.hero__period');
    const copy = ['.hero__eyebrow', '.hero__lead', '.hero__link'].map($h).filter((el) => el !== null);
    const nav = document.getElementById('navigation');
    const borrowed = [heroSphere, heroOrbit, heroMoon, heroGlyphs, heroPeriod, nav, ...copy].filter((el) => el !== null);

    let cancelled = false;
    let leaving = false;
    let timeline: gsap.core.Timeline | null = null;
    let failSafe = 0;

    // ---------------------------------------------------------------- hold the page still

    // The kit's smooth wheel scrolls by script, which overflow: hidden does not stop.
    const hold = (event: Event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const release = () => {
      window.removeEventListener('wheel', hold, true);
      window.removeEventListener('touchmove', hold, true);
    };
    window.addEventListener('wheel', hold, { capture: true, passive: false });
    window.addEventListener('touchmove', hold, { capture: true, passive: false });

    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;width:80px;height:80px;overflow:scroll';
    root.append(probe);
    html.style.setProperty('--intro-gutter', `${probe.offsetWidth - probe.clientWidth}px`);
    probe.remove();

    // ---------------------------------------------------------------- handing over

    const returnHero = () => {
      gsap.killTweensOf(borrowed);
      // The sphere and its orbit also carry the pointer parallax: that transform is the hero's own.
      gsap.set([heroSphere, heroOrbit, heroMoon].filter((el) => el !== null), { clearProps: 'opacity,visibility' });
      gsap.set([heroGlyphs, heroPeriod, nav, ...copy].filter((el) => el !== null), { clearProps: 'transform,translate,rotate,scale,opacity,color' });
    };
    const finish = () => {
      if (html.getAttribute('data-intro') !== 'active') return;
      window.clearTimeout(failSafe);
      try {
        sessionStorage.setItem('cliqover_intro_seen', '1');
      } catch {
        // Ignore storage restrictions
      }
      timeline?.kill();
      release();
      returnHero();
      html.removeAttribute('data-intro-skip');
      // The intro has already delivered the hero in place, so its own CSS entrance must not play a second time.
      html.setAttribute('data-intro-played', '');
      html.setAttribute('data-intro', 'done');
      html.style.removeProperty('--intro-gutter');
    };
    /** Skip: the finished hero is already underneath, so the intro simply dissolves off it. */
    const leave = () => {
      if (leaving) return;
      leaving = true;
      timeline?.kill();
      returnHero();
      html.removeAttribute('data-intro-skip');
      gsap.to(root, { opacity: 0, duration: 0.5, ease: 'power2.inOut', onComplete: finish });
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') leave();
    };
    skip.addEventListener('click', leave);
    window.addEventListener('keydown', onKey);

    // ---------------------------------------------------------------- the hero waits

    gsap.set([heroSphere, heroMoon].filter((el) => el !== null), { visibility: 'hidden' });
    gsap.set([heroOrbit, heroGlyphs, heroPeriod, nav, ...copy].filter((el) => el !== null), { opacity: 0 });

    const run = () => {
      if (cancelled || leaving) return;
      const vw = root.clientWidth;
      const vh = root.clientHeight;
      const phrases = [...root.querySelectorAll<HTMLElement>('.intro__phrase')];
      const slots = phrases.map((phrase) => phrase.querySelector<HTMLElement>('.intro__be-slot')!.getBoundingClientRect());
      const words = phrases.map((phrase) => phrase.querySelector<HTMLElement>('.intro__word')!);
      const letters = words.map((word) => [...word.querySelectorAll<HTMLElement>('.intro__ch')]);
      const inks = letters.flat().map((ch) => {
        const box = ch.getBoundingClientRect();
        return { ch, ink: ch.firstElementChild as HTMLElement, chosen: words[2]!.contains(ch), x: box.left + box.width / 2, y: box.top + box.height / 2, em: parseFloat(getComputedStyle(ch).fontSize) };
      });
      const stop = $('.intro__punct-anchor').getBoundingClientRect();
      const symSize = Math.round(Math.max(108, Math.min(vw * 0.11, 148)));
      const layout: IntroLayout = {
        vw, vh,
        symX: vw / 2,
        symY: vh / 2 - Math.round(Math.min(vh * 0.09, 82)),
        symR: symSize / 2,
        seedR: seed.getBoundingClientRect().width / 2 || 4,
        be: slots.map(({ left, top }) => ({ x: left, y: top })),
        discovered: words[0]!.getBoundingClientRect(),
        desired: words[1]!.getBoundingClientRect(),
        stop: { x: stop.left + stop.width / 2, y: stop.top + stop.height / 2, r: Math.max(9, stop.width / 2) },
      };
      const s = seedState(layout);

      // -------------------------------------------------------------- one frame

      const lag = { x: s.x, y: s.y };
      let prevTime = 0;
      let big = false;
      const paint = () => {
        const time = tl.time();
        const dt = Math.max(0, time - prevTime);
        prevTime = time;

        // The destination is read live, so pointer parallax or a resize can never open a seam at the handoff.
        const goal = heroAperture!.getBoundingClientRect();
        const goalR = goal.width / 2;
        const goalX = goal.left + goalR;
        const goalY = goal.top + goalR;
        const x = bezier(s.x, s.x - vw * 0.03, goalX, goalX, s.flight);
        const y = bezier(s.y, s.y - vh * 0.07, goalY - vh * 0.1, goalY, s.flight);
        const r = Math.max(1, mix(s.r, goalR, s.swell));

        // Squash keeps the drop's foot on the line; volume is preserved.
        const wide = 1 + s.squash;
        const tall = 1 / wide;
        // Small, the drop is redrawn crisp at every size; on its way to the hero it is one full-size layer the GPU scales.
        const grow = s.flight > 0 ? r / goalR : 1;
        drop.style.transform = `translate3d(${x.toFixed(2)}px, ${(y + r * (1 - tall)).toFixed(2)}px, 0) scale(${(wide * grow).toFixed(5)}, ${(tall * grow).toFixed(5)})`;
        const size = `${((2 * r) / grow).toFixed(2)}px`;
        if (body.style.width !== size) body.style.width = body.style.height = shade.style.width = shade.style.height = size;
        if (big !== (s.flight > 0)) {
          big = s.flight > 0;
          silk.style.willChange = big ? 'transform' : '';
        }
        const grown = clamp01((r / goalR - 0.3) / 0.6);
        silk.style.opacity = s.silk.toFixed(3);
        silk.style.transform = `rotate(${(s.roll - SILK_DRIFT * (BEAT.end - time)).toFixed(3)}deg)`;
        sheen.style.opacity = grown.toFixed(3);
        shade.style.opacity = grown.toFixed(3);
        for (const name of ['--sheen-x', '--sheen-y']) {
          const value = heroSheen?.style.getPropertyValue(name);
          if (value) sheen.style.setProperty(name, value);
        }
        bead.style.opacity = ((1 - grown) * (1 - s.iris)).toFixed(3);

        // Surface tension: a thread of liquid that trails fast moves and is pulled back in.
        const catchUp = dt > 0 ? 1 - Math.exp(-dt / 0.075) : 0;
        lag.x += (x - lag.x) * catchUp;
        lag.y += (y - lag.y) * catchUp;
        const dx = x - lag.x;
        const dy = y - lag.y;
        const length = Math.hypot(dx, dy);
        const shown = length > r * 1.05 && s.flight === 0;
        tail.style.visibility = shown ? 'visible' : 'hidden';
        if (shown) {
          tail.style.width = `${length.toFixed(1)}px`;
          tail.style.height = `${(r * 1.84 * Math.min(1, wide)).toFixed(1)}px`;
          tail.style.transform = `translate3d(${lag.x.toFixed(2)}px, ${lag.y.toFixed(2)}px, 0) rotate(${Math.atan2(dy, dx).toFixed(4)}rad) translateY(-50%)`;
        }

        glow.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${((0.55 + r / 150) * (1 + Math.max(0, s.glow - 1) * 0.6)).toFixed(3)})`;
        glow.style.opacity = Math.min(1, s.glow).toFixed(3);

        // Out along an arc and back into the body it came from.
        bits.forEach((bit, i) => {
          const spec = BITS[i]!;
          const t = s.burst * spec.rate;
          const out = t > 0 && t < 1;
          bit.style.visibility = out ? 'visible' : 'hidden';
          if (!out) return;
          const stopR = layout.stop.r;
          const far = Math.sin(Math.PI * Math.pow(t, 0.72));
          const high = Math.sin(Math.PI * Math.pow(t, 0.86));
          const across = 2 * stopR * spec.r;
          bit.style.width = bit.style.height = `${across.toFixed(1)}px`;
          bit.style.transform = `translate3d(${mix(layout.stop.x, x, t).toFixed(2)}px, ${mix(layout.stop.y, y, t).toFixed(2)}px, 0) translate(${(spec.x * stopR * far - across / 2).toFixed(2)}px, ${(-spec.y * stopR * high - across / 2).toFixed(2)}px)`;
        });

        // Letters lean towards the drop and take its colour, both fading with distance.
        if (time < BEAT.brand) {
          const front = mix(layout.stop.x, words[2]!.offsetLeft - vw * 0.05, s.wave);
          for (const { ink, chosen, x: cx, y: cy, em } of inks) {
            const ox = x - cx;
            const oy = y - cy;
            const lit = s.wave > 0 ? clamp01((cx - front) / (em * 0.5) + 0.5) : 0;
            const crest = s.wave > 0 && chosen ? Math.exp(-Math.pow((cx - front) / (em * 0.55), 2)) * (1 - s.wave * 0.5) : 0;
            const near = Math.max(crest, Math.exp(-(ox * ox + oy * oy) / (em * em * 0.72)) * s.grav);
            ink.style.opacity = chosen && s.dark > 0 ? (1 - 0.82 * s.dark * (1 - lit)).toFixed(3) : '';
            const pull = Math.min(0.09, near * 0.075);
            ink.style.transform = near > 0.004 ? `translate(${(ox * pull).toFixed(2)}px, ${(oy * pull).toFixed(2)}px)` : '';
            ink.style.color = near > 0.02 ? `color-mix(in srgb, var(--color-3) ${Math.min(100, near * 105).toFixed(1)}%, var(--color-2))` : '';
          }
        }

        // The lamp: first the drop's own window, then, exactly in its place, the symbol that lifts off.
        const flying = s.lamp > 0;
        white.style.transform = `translate(-50%, -50%) scale(${flying ? 0 : s.iris.toFixed(4)})`;
        lamp.style.opacity = flying ? '0' : clamp01((s.iris - 0.3) / 0.4).toFixed(3);
        lamp.style.clipPath = `circle(${(s.iris * 31.4).toFixed(2)}% at 50% 50%)`;
        lamp.style.transform = `rotate(${((1 - s.iris) * -16).toFixed(2)}deg) scale(${mix(0.8, 1, s.iris).toFixed(4)})`;
        sat.style.visibility = flying ? 'visible' : 'hidden';
        if (flying && heroMoon) {
          const moon = heroMoon.getBoundingClientRect();
          const size = heroMoon.offsetWidth;
          const endX = moon.left + moon.width / 2;
          const endY = moon.top + moon.height / 2 - 2.5;
          // Arrive along the orbit, at the orbit's own speed.
          const speed = Math.abs(goalY - endY) * ORBIT_SPEED;
          const reach = Math.max(60, goalR * 0.62);
          const m = (speed * LAMP_FLIGHT) / (3 * reach);
          const t = s.lamp;
          const e = t * t * (3 - m) + t * t * t * (m - 2);
          const startSize = 2 * layout.symR * 0.92 * SYMBOL;
          const px = bezier(layout.symX, layout.symX - vw * 0.02, endX - reach, endX, e);
          const py = bezier(layout.symY, layout.symY - vh * (vw > vh ? 0.16 : 0.03), endY, endY, e);
          const wide2 = mix(startSize, size, gsap.parseEase('power2.inOut')(t));
          sat.style.width = sat.style.height = `${wide2.toFixed(2)}px`;
          sat.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${(Math.sin(Math.PI * t) * -9 - 3.5 * t).toFixed(2)}deg)`;
        }
      };

      const tl = gsap.timeline({ onUpdate: paint, onComplete: finish });
      timeline = tl;
      gsap.set(pulse, { xPercent: -50, yPercent: -50 });
      buildIntroTimeline(tl, s, layout, {
        stage: $('.intro__stage'),
        be: $('.intro__be'),
        pulse,
        brand: $('.intro__brand'),
        withLine: $('.intro__with'),
        wordmark: $('.intro__logo-svg'),
        discovered: letters[0]!,
        desired: letters[1]!,
        chosen: letters[2]!,
        centres: new Map(inks.map(({ ch, x, y }) => [ch, { x, y }])),
      });
      tl.set(pulse, { left: vw / 2, top: vh / 2 }, 0)
        .set(pulse, { left: layout.stop.x, top: layout.stop.y }, BEAT.land - 0.01)
        .call(() => html.setAttribute('data-intro-skip', ''), undefined, 1)
        .call(() => html.removeAttribute('data-intro-skip'), undefined, BEAT.release + 0.5);

      // The hero arrives around the travelling sphere; its headline cools from crimson to white like every word before it.
      const r = BEAT.release;
      tl.set(root, { backgroundColor: 'transparent' }, r);
      if (heroGlyphs) {
        tl.fromTo(heroGlyphs, { yPercent: 44 }, { yPercent: 0, duration: 1.02, ease: 'elastic.out(1, 0.62)' }, r + 0.26)
          .to(heroGlyphs, { opacity: 1, duration: 0.3, ease: 'none' }, r + 0.26)
          .fromTo(heroGlyphs, { color: '#c50e0d' }, { color: '#ffffff', duration: 0.7, ease: 'power1.inOut' }, r + 0.38);
      }
      if (heroPeriod) tl.to(heroPeriod, { opacity: 1, duration: 0.3, ease: 'none' }, r + 0.6);
      copy.forEach((el, i) => {
        tl.fromTo(el, { y: 24 }, { y: 0, opacity: 1, duration: 0.75, ease: 'power3.out' }, r + 0.34 + i * 0.07);
      });
      if (nav) tl.fromTo(nav, { y: -18 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out' }, r + 0.42);
      if (heroOrbit) tl.to(heroOrbit, { opacity: 1, duration: 0.5, ease: 'sine.inOut' }, r + 0.7);

      gsap.set(seed, { display: 'none' });
      gsap.set([drop, glow], { visibility: 'visible' });
      paint();
      failSafe = window.setTimeout(finish, (tl.duration() + 4) * 1000);
    };

    // Start once the lettering and the liquid can be drawn; the ember glows meanwhile.
    const image = $<HTMLImageElement>('.intro__silk');
    const ready = Promise.all([document.fonts?.ready, image.decode().catch(() => undefined)]);
    const patience = new Promise((resolve) => window.setTimeout(resolve, 1600));
    Promise.race([ready, patience]).then(heroAperture ? run : finish);

    return () => {
      cancelled = true;
      window.clearTimeout(failSafe);
      timeline?.kill();
      release();
      skip.removeEventListener('click', leave);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <>
      <div ref={rootRef} id="intro" aria-hidden="true">
        <span className="intro__glow" />
        <span className="intro__seed" />

        {/* The three lockups share one cell; a hidden "Be" in each marks where the live one has to glide. */}
        <div className="intro__stage">
          {WORDS.map((word, w) => (
            <div key={word} className="intro__phrase">
              <span className="intro__be-slot">Be</span>
              <span className={`intro__word intro__word--${word}`}>
                {word.split('').map((ch, i) => (
                  <span key={i} className="intro__ch"><span className="intro__ink">{ch}</span></span>
                ))}
                {w === WORDS.length - 1 && <span className="intro__punct-anchor" />}
              </span>
            </div>
          ))}
        </div>
        <span className="intro__be">Be</span>

        <div className="intro__brand">
          <p className="intro__with-mask"><span className="intro__with">With</span></p>
          <span className="intro__logo-wrap">
            <img className="intro__logo-svg" src="/images/logo/logo.svg" alt="" width={2401} height={719} />
          </span>
        </div>

        <span className="intro__pulse" />
        <span className="intro__tail" />
        {BITS.map((bit) => <span key={bit.x} className="intro__bit" />)}
        <div className="intro__drop">
          <span className="intro__shade" />
          <div className="intro__body">
            <img className="intro__silk" src="/images/hero-sphere.jpg" width="1200" height="1200" alt="" />
            <span className="intro__sheen" />
            <span className="intro__bead" />
            <span className="intro__sym-white" />
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="990 42 500 500" className="intro__sym-lamp">
              <g fill="#C50E0D">
            <path d="M 1235.5 207 L 1241.5 207 L 1248 212.5 L 1250 218.5 Q 1248.25 219.25 1249 222.5 L 1245 228.5 L 1246 231 L 1248.5 231 L 1255.5 234 L 1266 243.5 L 1270 252 L 1273.5 252 L 1280 257.5 L 1281 261.5 L 1279.5 263 L 1197.5 263 Q 1195.5 262.5 1196 259.5 L 1201.5 253 L 1205.5 252 L 1207 250.5 Q 1210.58 241.08 1218.5 236 L 1225.5 232 L 1230.5 231 L 1232 229.5 L 1232 227.5 L 1230 225.5 L 1230 223.5 L 1228 220.5 L 1228 216.5 Q 1230.33 210.33 1235.5 207 Z " />
            <path d="M 1127.5 246 L 1142.5 249 L 1152.5 255 L 1159 261.5 L 1164 271.5 L 1166.5 274 L 1175.5 273 L 1188.5 267 L 1288.5 267 L 1295.5 270 L 1306.5 270 L 1307.5 269 L 1314.5 268 L 1323.5 264 L 1325.5 264 L 1358.5 249 L 1380.5 249 L 1388.5 253 L 1391 255.5 Q 1391.75 257.75 1389.5 257 L 1388.5 258 L 1381.5 259 L 1372.5 263 L 1370.5 263 L 1360.5 269 L 1357.5 272 L 1356 272 L 1354.5 275 L 1326 302.5 L 1324.5 305 L 1304.5 323 L 1292.5 331 L 1278.5 338 L 1275.5 338 L 1269.5 341 L 1262.5 342 L 1260 344.5 Q 1261.75 345.42 1261 348 Q 1263.5 347.5 1264.5 350 L 1267.5 350 L 1273.5 353 L 1275.5 353 L 1284 358.5 Q 1283.25 360.75 1285.5 360 Q 1290 363 1292 368.5 L 1292 373.5 L 1290.5 375 L 1190.5 375 Q 1187.75 373.75 1189 368.5 L 1192 362 L 1193.5 362 L 1200.5 356 L 1211.5 351 L 1217.5 350 L 1220 347.5 L 1221 343.5 L 1219.5 342 L 1212.5 341 L 1209.5 339 L 1197.5 335 L 1185.5 328 L 1178.5 322 L 1176 322 Q 1176.75 325 1174.5 326 L 1170.5 327 L 1165.5 317 L 1157.5 315 L 1156.5 316 L 1148.5 317 L 1143.5 319 L 1129.5 319 L 1128.5 318 L 1121.5 317 L 1113.5 313 L 1099 299.5 L 1099 297.5 L 1095 290.5 Q 1096.25 285.75 1094 284.5 L 1094 273.5 L 1097 264.5 L 1101 258.5 L 1106.5 253 L 1113.5 249 L 1119.5 248 L 1120.5 247 L 1126.5 247 L 1127.5 246 Z M 1124 264 L 1120 266 L 1113 275 L 1113 288 L 1116 293 L 1122 298 L 1128 302 L 1131 303 L 1136 303 L 1137 304 L 1152 303 Q 1153 301 1158 302 L 1159 301 L 1153 291 L 1152 286 L 1145 273 Q 1141 268 1135 265 L 1132 264 L 1124 264 Z " />
          </g>
            </svg>
          </div>
        </div>
        <div className="intro__sat">
          <CliqoverSymbol className="intro__sat-svg" />
        </div>
      </div>
      <button ref={skipRef} type="button" className="intro__skip">Skip intro</button>
    </>
  );
}
