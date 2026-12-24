import gsap from 'gsap';

/** Where things are on screen, in viewport pixels, measured once the fonts have settled. */
export interface IntroLayout {
  vw: number;
  vh: number;
  /** Centre of the logo symbol and the drop's radius when it is the symbol's ring. */
  symX: number;
  symY: number;
  symR: number;
  seedR: number;
  be: Array<{ x: number; y: number }>;
  discovered: DOMRect;
  desired: DOMRect;
  /** Centre and radius of the full stop after "chosen". */
  stop: { x: number; y: number; r: number };
}

/** The drop of liquid that carries the whole intro, in layout-free terms the painter turns into one body. */
export interface DropState {
  x: number;
  y: number;
  r: number;
  /** Flattening on impact: positive is squat, negative is tall. */
  squash: number;
  /** How strongly letters lean towards the drop and catch its light. */
  grav: number;
  glow: number;
  /** 0 is a plain bead, 1 is the hero's silk. */
  silk: number;
  /** Extra turn of the silk, in degrees, on top of the hero's own slow drift. */
  roll: number;
  iris: number;
  /** 0 to 1 along the last flight; the destination is read live from the hero. */
  flight: number;
  lamp: number;
  swell: number;
  /** Lights down on "chosen" while the drop hangs, then the wave of light that runs back through it. */
  dark: number;
  wave: number;
  /** Droplets thrown off by the landing and drawn back in. */
  burst: number;
}

export const seedState = (l: IntroLayout): DropState => ({
  x: l.vw / 2, y: l.vh / 2, r: l.seedR, squash: 0, grav: 0, glow: 0, silk: 0, roll: -150,
  iris: 0, flight: 0, lamp: 0, swell: 0, dark: 0, wave: 0, burst: 0,
});

/** Beats in seconds. Each word is written, held, then handed on. */
export const BEAT = {
  sweep: 0.5,
  sweepEnd: 1.14,
  desired: 1.66,
  chosen: 2.62,
  land: 3.6,
  swallow: 4.66,
  brand: 5.36,
  release: 6.66,
  end: 7.96,
} as const;

/** Seconds the lamp needs from lifting off to reaching its orbit. */
export const LAMP_FLIGHT = BEAT.end - (BEAT.release + 0.02);

export interface IntroParts {
  stage: HTMLElement;
  be: HTMLElement;
  pulse: HTMLElement;
  brand: HTMLElement;
  withLine: HTMLElement;
  wordmark: HTMLElement;
  discovered: HTMLElement[];
  desired: HTMLElement[];
  chosen: HTMLElement[];
  /** Horizontal centre of every letter. */
  centres: Map<HTMLElement, { x: number; y: number }>;
}

/** When a tween with this ease has covered `share` of its distance, as a share of its duration. */
const timeAt = (ease: gsap.EaseFunction, share: number) => {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    if (ease(mid) < share) low = mid;
    else high = mid;
  }
  return low;
};

/** One timeline from the first spark to the finished drop; the hero's own pieces are added by the component. */
export function buildIntroTimeline(tl: gsap.core.Timeline, s: DropState, l: IntroLayout, p: IntroParts) {
  const at = (el: HTMLElement) => p.centres.get(el)!;
  const { discovered: dw, desired: ew, stop } = l;
  const bead = Math.max(7, stop.r * 0.72);
  const line = dw.bottom - dw.height * 0.14;
  const fromX = Math.max(bead + 6, dw.left - bead * 2.2);
  const toX = Math.min(l.vw - bead - 6, dw.right + bead * 1.9);

  // 1. Spark: the waiting ember catches.
  tl.to(s, { r: bead * 1.25, glow: 0.7, duration: 0.2, ease: 'power3.out' }, 0)
    .to(s, { r: bead, duration: 0.3, ease: 'sine.inOut' }, 0.2)
    .fromTo(p.pulse, { scale: 0.3, opacity: 0.8 }, { scale: 3, opacity: 0, duration: 0.7, ease: 'power3.out' }, 0.04)
    .to(s, { x: fromX, duration: 0.3, ease: 'power2.inOut' }, 0.2)
    .to(s, { y: line, duration: 0.3, ease: 'sine.in' }, 0.2)
    .to(s, { grav: 1, duration: 0.3 }, 0.4);

  /** One wobble of the liquid: pushed out of shape, then ringing back to round. */
  const jelly = (time: number, amount: number, ring = 0.8) => {
    tl.to(s, { squash: amount, duration: 0.08, ease: 'power2.out' }, time)
      .to(s, { squash: 0, duration: ring, ease: 'elastic.out(1.2, 0.32)' }, time + 0.08);
  };

  // 2. Discovered: every letter springs up as the drop passes under it.
  const sweepTime = BEAT.sweepEnd - BEAT.sweep;
  const sweep = gsap.parseEase('power2.inOut');
  tl.fromTo(p.be, { x: l.be[0]!.x, y: l.be[0]!.y + 22, opacity: 0 }, { y: l.be[0]!.y, duration: 0.8, ease: 'elastic.out(1, 0.55)' }, 0.5)
    .to(p.be, { opacity: 1, duration: 0.2, ease: 'none' }, 0.5)
    .to(s, { x: toX, duration: sweepTime, ease: 'power2.inOut' }, BEAT.sweep)
    .to(s, { grav: 0.55, duration: 0.4, ease: 'sine.inOut' }, BEAT.sweepEnd + 0.05);
  p.discovered.forEach((ch) => {
    const pass = BEAT.sweep + sweepTime * timeAt(sweep, gsap.utils.clamp(0, 1, (at(ch).x - fromX) / (toX - fromX)));
    tl.fromTo(ch, { yPercent: 64, scaleX: 1.35, scaleY: 0.45, rotation: -16, opacity: 0 }, { yPercent: 0, scaleX: 1, scaleY: 1, rotation: 0, duration: 0.9, ease: 'elastic.out(1.15, 0.33)' }, pass - 0.03)
      .to(ch, { opacity: 1, duration: 0.12, ease: 'none' }, pass - 0.03);
  });
  jelly(BEAT.sweepEnd - 0.06, -0.2, 0.6);

  // 3. Desired: the drop climbs, swells, and the letters are drawn to it.
  const highX = Math.min(l.vw - bead * 1.7 - 6, ew.right + bead * 1.9);
  const highY = ew.top + ew.height * 0.36;
  tl.to([...p.discovered].reverse(), { x: 22, yPercent: -22, scaleX: 0.7, scaleY: 1, rotation: 0, opacity: 0, duration: 0.28, stagger: 0.01, ease: 'power2.in' }, BEAT.desired - 0.12)
    .to(p.be, { x: l.be[1]!.x, y: l.be[1]!.y, duration: 0.66, ease: 'back.inOut(1.5)' }, BEAT.desired - 0.06)
    .to(s, { x: highX, duration: 0.5, ease: 'sine.inOut' }, BEAT.desired)
    .to(s, { y: highY, duration: 0.95, ease: 'elastic.out(1, 0.6)' }, BEAT.desired)
    .to(s, { r: bead * 1.5, silk: 0.12, duration: 0.8, ease: 'elastic.out(1, 0.5)' }, BEAT.desired + 0.1)
    .to(s, { grav: 1.5, duration: 0.5, ease: 'power2.inOut' }, BEAT.desired)
    .fromTo(p.desired, { x: -l.vw * 0.04, skewX: -26, scaleY: 0.6, rotation: 10, opacity: 0 }, { x: 0, skewX: 0, scaleY: 1, rotation: 0, duration: 0.95, stagger: 0.03, ease: 'elastic.out(1.15, 0.33)' }, BEAT.desired + 0.18)
    .to(p.desired, { opacity: 1, duration: 0.14, stagger: 0.03, ease: 'none' }, BEAT.desired + 0.18)
    .to(s, { grav: 0.7, duration: 0.42, ease: 'sine.inOut' }, BEAT.desired + 0.6);

  // 4. Chosen, the climax. The word locks together, the lights go down, the drop climbs and hangs.
  const fall = 0.216;
  const height = Math.min(l.vh * 0.36, stop.y - stop.r * 2.5);
  const climb = 0.53;
  tl.to(p.desired, { yPercent: 26, rotation: 0, opacity: 0, duration: 0.24, stagger: 0.012, ease: 'power2.in' }, BEAT.chosen - 0.14)
    .to(p.be, { x: l.be[2]!.x, y: l.be[2]!.y, duration: 0.6, ease: 'back.inOut(1.5)' }, BEAT.chosen - 0.08)
    .to(s, { x: stop.x, duration: climb, ease: 'sine.inOut' }, BEAT.chosen)
    .to(s, { y: stop.y - height, duration: climb, ease: 'power2.out' }, BEAT.chosen)
    .to(s, { r: stop.r, duration: climb }, BEAT.chosen)
    .to(s, { grav: 0.25, duration: 0.4 }, BEAT.chosen)
    .fromTo(p.chosen, { x: (i: number) => (i - (p.chosen.length - 1) / 2) * l.desired.height * 0.07, scaleX: 1.3, scaleY: 0.6, rotation: (i: number) => (i % 2 ? 9 : -9), opacity: 0 }, { x: 0, scaleX: 1, scaleY: 1, rotation: 0, duration: 0.85, ease: 'elastic.out(1.15, 0.33)' }, BEAT.chosen + 0.15)
    .to(p.chosen, { opacity: 1, duration: 0.16, ease: 'none' }, BEAT.chosen + 0.15)
    .to(s, { dark: 1, glow: 0.3, duration: 0.32, ease: 'sine.inOut' }, BEAT.chosen + 0.36)
    .to(p.be, { opacity: 0.16, duration: 0.32, ease: 'sine.inOut' }, BEAT.chosen + 0.36)
    // A last lift and a gathering of weight, then the plunge.
    .to(s, { y: `-=${(height * 0.05).toFixed(1)}`, duration: BEAT.land - fall - BEAT.chosen - climb, ease: 'sine.inOut' }, BEAT.chosen + climb)
    .to(s, { squash: 0.16, duration: 0.19, ease: 'sine.inOut' }, BEAT.land - fall - 0.19)
    .to(s, { squash: -0.24, duration: 0.112, ease: 'power2.in' }, BEAT.land - fall)
    .to(s, { y: stop.y, duration: fall, ease: 'power3.in' }, BEAT.land - fall);

  // Impact: flash, wave of light, droplets, and the letters knocked off the line.
  tl.to(s, { glow: 2.5, duration: 0.07, ease: 'power2.out' }, BEAT.land)
    .to(s, { glow: 0.75, duration: 0.9, ease: 'power2.out' }, BEAT.land + 0.07)
    .to(s, { wave: 1, duration: 0.5, ease: 'power1.out' }, BEAT.land)
    .set(s, { dark: 0, wave: 0 }, BEAT.land + 0.56)
    .to(p.be, { opacity: 1, duration: 0.2, ease: 'none' }, BEAT.land + 0.34)
    .to(s, { burst: 1, duration: 0.95, ease: 'none' }, BEAT.land)
    .set(s, { burst: 0 }, BEAT.land + 0.96)
    .fromTo(p.pulse, { scale: 0.5, opacity: 0.9 }, { scale: 7, opacity: 0, duration: 0.85, ease: 'power3.out', immediateRender: false }, BEAT.land)
    .to(s, { grav: 0.34, duration: 0.3 }, BEAT.land + 0.1)
    .to(p.stage, { y: stop.r * 0.42, duration: 0.05, ease: 'power2.out' }, BEAT.land)
    .to(p.stage, { y: 0, duration: 0.7, ease: 'elastic.out(1.1, 0.3)' }, BEAT.land + 0.05);
  const knock = [...p.chosen, p.be].map((el) => ({ el, x: el === p.be ? l.be[2]!.x : at(el).x })).sort((a, b) => b.x - a.x);
  knock.forEach(({ el, x }, i) => {
    const near = Math.exp(-(stop.x - x) / (l.desired.height * 3.2));
    const t = BEAT.land + 0.02 + i * 0.045;
    tl.to(el, { yPercent: -38 * near, rotation: -14 * near, duration: 0.15, ease: 'power2.out' }, t)
      .to(el, { yPercent: 0, duration: 0.62, ease: 'bounce.out' }, t + 0.15)
      .to(el, { rotation: 0, duration: 0.75, ease: 'elastic.out(1.2, 0.26)' }, t + 0.15)
      .to(el, { scaleX: 1 + 0.3 * near, scaleY: 1 - 0.32 * near, duration: 0.08, ease: 'power2.out' }, t + 0.34)
      .to(el, { scaleX: 1, scaleY: 1, duration: 0.66, ease: 'elastic.out(1.2, 0.26)' }, t + 0.42);
  });
  // The drop itself bounces three times, each lower and shorter, squashing on every touch.
  let touch = BEAT.land;
  jelly(touch, 0.62, 0.2);
  for (const [share, half] of [[0.3, 0.19], [0.1, 0.115], [0.03, 0.065]] as const) {
    tl.to(s, { y: stop.y - height * share, duration: half, ease: 'power2.out' }, touch + 0.05)
      .to(s, { y: stop.y, duration: half, ease: 'power2.in' }, touch + 0.05 + half);
    touch += 0.05 + half * 2;
    jelly(touch, 0.16 + share * 0.9, share === 0.03 ? 0.7 : 0.13);
  }

  // 5. The drop swallows the word, gulping with every letter, and opens into the lamp.
  tl.to(s, { grav: 1.4, duration: 0.24, ease: 'power2.in' }, BEAT.swallow - 0.08);
  [...p.chosen].reverse().forEach((ch, i) => {
    const t = BEAT.swallow + i * 0.046;
    tl.to(ch, { x: stop.x - at(ch).x, y: stop.y - at(ch).y, scaleX: 0.14, scaleY: 0.14, duration: 0.3, ease: 'power3.in' }, t)
      .to(ch, { opacity: 0, duration: 0.07, ease: 'none' }, t + 0.23);
  });
  tl.to(p.be, { x: `+=${Math.round(l.vw * 0.03)}`, opacity: 0, duration: 0.3, ease: 'power2.in' }, BEAT.swallow + 0.08)
    .to(s, { r: stop.r * 1.55, silk: 0.7, duration: 0.4, ease: 'power1.in' }, BEAT.swallow + 0.16)
    .to(s, { squash: 0.14, duration: 0.09, repeat: 3, yoyo: true, ease: 'sine.inOut' }, BEAT.swallow + 0.2)
    .to(s, { squash: 0.3, duration: 0.12, ease: 'power2.out' }, BEAT.swallow + 0.57)
    .to(s, { squash: 0, duration: 0.95, ease: 'elastic.out(1.2, 0.32)' }, BEAT.swallow + 0.69)
    .to(s, { x: l.symX, duration: 0.56, ease: 'power2.inOut' }, BEAT.swallow + 0.62)
    .to(s, { y: l.symY, duration: 0.95, ease: 'elastic.out(1, 0.62)' }, BEAT.swallow + 0.66)
    .to(s, { r: l.symR, duration: 1.05, ease: 'elastic.out(1.1, 0.45)' }, BEAT.swallow + 0.7)
    .to(s, { grav: 0, glow: 1, duration: 0.5 }, BEAT.swallow + 0.5)
    .to(s, { iris: 1, duration: 0.7, ease: 'back.out(1.7)' }, BEAT.brand + 0.26)
    .set(p.brand, { opacity: 1 }, BEAT.brand)
    .fromTo(p.withLine, { yPercent: 145 }, { yPercent: 0, duration: 0.7, ease: 'back.out(1.8)' }, BEAT.brand + 0.36)
    .fromTo(p.wordmark, { yPercent: 130 }, { yPercent: 0, duration: 0.8, ease: 'back.out(1.6)' }, BEAT.brand + 0.42);

  // 6. A breath in; the lamp lifts off and the bare liquid swells past its size, then rings into the hero sphere.
  const lift = BEAT.release + 0.02;
  tl.to([p.withLine, p.wordmark], { yPercent: -145, duration: 0.36, stagger: 0.04, ease: 'back.in(1.4)' }, BEAT.release - 0.32)
    .to(s, { r: l.symR * 0.92, duration: 0.2, ease: 'sine.inOut' }, BEAT.release - 0.2)
    // The ring settles into the flat logo, so the lamp that lifts off is the very thing it leaves; the silk waits beneath.
    .to(s, { silk: 0, duration: 0.7, ease: 'sine.inOut' }, BEAT.release - 0.75)
    .set(s, { silk: 1 }, lift)
    .to(s, { roll: 0, duration: BEAT.end - BEAT.brand, ease: 'power2.inOut' }, BEAT.brand)
    .to(s, { lamp: 1, duration: LAMP_FLIGHT, ease: 'none' }, lift)
    .to(s, { flight: 1, duration: 0.74, ease: 'power2.inOut' }, lift)
    .to(s, { swell: 1.13, duration: 0.6, ease: 'power2.inOut' }, lift)
    .to(s, { swell: 1, duration: LAMP_FLIGHT - 0.6, ease: 'elastic.out(1.1, 0.42)' }, lift + 0.6)
    .to(s, { squash: 0.055, duration: 0.1, ease: 'sine.out' }, lift + 0.58)
    .to(s, { squash: 0, duration: LAMP_FLIGHT - 0.68, ease: 'elastic.out(1.1, 0.4)' }, lift + 0.68)
    .to(s, { glow: 0, duration: 0.7, ease: 'sine.inOut' }, BEAT.end - 0.75)
    .set({}, {}, BEAT.end);
}
