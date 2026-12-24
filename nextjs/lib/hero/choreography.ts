import gsap from 'gsap';

/** Everything the hero sequence animates, in layout-free units, so a resize never invalidates the timeline. */
export interface HeroState {
  fx: number;
  grav: number;
  bond: number;
  approach: number;
  recoil: number;
  strand: number;
  pinch: number;
  wick: number;
  sweepX: number;
  sweepY: number;
  size: number;
  copy: number;
  /** The line that arrives above Over. */
  line: number;
  /** Quarter-turn progress for the C, l, i and q positions. */
  turn0: number;
  turn1: number;
  turn2: number;
  turn3: number;
}

export const restState = (): HeroState => ({
  fx: 0, grav: 0, bond: 0, approach: 0, recoil: 0, strand: 0, pinch: 0.1, wick: 0,
  sweepX: 0, sweepY: 0, size: 0, copy: 1, line: 0, turn0: 0, turn1: 0, turn2: 0, turn3: 0,
});

/** One paused timeline, one second long, scrubbed by the pinned hero in both directions. */
export function buildHeroTimeline(s: HeroState) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
  const to = (at: number, end: number, vars: gsap.TweenVars) => tl.to(s, { ...vars, duration: end - at }, at);

  // 1. Approach: the q feels the sphere before it is touched.
  to(0.02, 0.1, { fx: 1 });
  to(0.03, 0.18, { grav: 0.75 });
  to(0.04, 0.17, { approach: 1 });
  // 2. Contact and one bold stretch.
  to(0.12, 0.2, { bond: 1 });
  to(0.13, 0.2, { strand: 1 });
  to(0.15, 0.33, { wick: 1 });
  to(0.19, 0.39, { recoil: 1 });
  to(0.18, 0.34, { grav: 1.15 });
  to(0.2, 0.37, { pinch: 0.6 });
  // 3. The strand necks, parts, and both ends spring home.
  to(0.37, 0.425, { pinch: 1.5, ease: 'power2.in' });
  to(0.41, 0.47, { strand: 0, ease: 'power2.out' });
  to(0.4, 0.45, { grav: -0.35, ease: 'power2.out' });
  to(0.4, 0.5, { bond: 0.5 });
  to(0.42, 0.55, { wick: 0 });
  to(0.42, 0.56, { copy: 0, ease: 'power1.inOut' });
  // 4. Eclipse: the sphere crosses the word, each letter turning a quarter as it is covered.
  to(0.45, 0.56, { grav: 1 });
  to(0.42, 0.86, { sweepX: 1, ease: 'power2.inOut' });
  to(0.42, 0.66, { sweepY: 1 });
  to(0.5, 0.86, { size: 1 });
  to(0.565, 0.755, { turn3: 1, ease: 'power2.inOut' });
  to(0.605, 0.79, { turn2: 1, ease: 'power2.inOut' });
  to(0.645, 0.825, { turn1: 1, ease: 'power2.inOut' });
  to(0.66, 0.82, { turn0: 1, ease: 'power2.inOut' });
  to(0.67, 0.92, { line: 1, ease: 'none' });
  // 5. Over settles and holds.
  to(0.78, 0.92, { grav: 0 });
  to(0.76, 0.9, { bond: 0 });
  to(0.88, 0.965, { fx: 0 });
  tl.set({}, {}, 1);
  return tl;
}
