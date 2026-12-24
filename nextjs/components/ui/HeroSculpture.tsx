'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { buildHeroTimeline, restState } from '@/lib/hero/choreography';
import { measureFont, type FontMetrics } from '@/lib/hero/glyph-field';
import { createSculpture, readSpin } from '@/lib/hero/sculpture-renderer';

gsap.registerPlugin(ScrollTrigger);

const FROM = ['C', 'l', 'i', 'q'] as const;
const INTO = ['', 'v', 'e', 'r'] as const;
const TRACK = -0.055;
const OPEN = 0.02; // the DOM headline and sphere cross-fade to the shader over this much progress
const CLOSE = 0.975;

interface Slot {
  fromX: number;
  intoX: number;
  depth: number;
}

interface Layout {
  w: number;
  h: number;
  em: number;
  overEm: number;
  base: number;
  restX: number;
  restY: number;
  restR: number;
  anchorX: number;
  anchorY: number;
  dirX: number;
  dirY: number;
  pull: number;
  endX: number;
  endY: number;
  endR: number;
  slots: Slot[];
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The signature hero sequence: sphere and headline as one physical body, scrubbed by the pinned hero.
 * At rest and during the exit the DOM is on screen and nothing renders; in between, a single shader pass draws both.
 * Without WebGL 2 the same timeline drives the DOM sphere and CSS 3D letters.
 */
export default function HeroSculpture() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const slatsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (!html.hasAttribute('data-8b-live')) return;
    const canvas = canvasRef.current;
    const slats = slatsRef.current;
    const hero = document.getElementById('hero');
    if (!canvas || !slats || !hero) return;
    const $ = (selector: string) => hero.querySelector<HTMLElement>(selector);
    const pin = $('.hero__pin');
    const intro = $('.hero__intro');
    const after = $('.hero__after');
    const afterLink = $('.hero__after-link');
    const afterWords = [...hero.querySelectorAll<HTMLElement>('.hero__after-word')];
    const mask = $('.hero__mask');
    const glyphs = $('.hero__glyphs');
    const over = $('.hero__over');
    const period = $('.hero__period');
    const stage = $('.hero__stage');
    const travel = $('.hero__travel');
    const body = $('.hero__parallax-sphere');
    const aperture = $('.hero__aperture');
    const img = $('.hero__img') as HTMLImageElement | null;
    if (!pin || !intro || !after || !afterLink || !mask || !glyphs || !over || !period || !stage || !travel || !body || !aperture || !img) return;

    let disposed = false;
    let metrics: FontMetrics | null = null;
    let layout: Layout | null = null;
    let dirty = true;
    let target = 0;
    let current = 0;
    let ticking = false;
    let last = 0;
    let prevX = 0;
    let prevY = 0;
    let prevSeen = false;
    const wob = { x: 0, y: 0, vx: 0, vy: 0 };
    let draw: ((l: Layout, sx: number, sy: number, sr: number) => void) | null = null;
    let resizeGl: ((l: Layout) => void) | null = null;
    let releaseGl: (() => void) | null = null;

    const state = restState();
    const timeline = buildHeroTimeline(state);

    // ---------------------------------------------------------------- measuring

    const offsetIn = (element: HTMLElement) => {
      let x = 0;
      let y = 0;
      let node: HTMLElement | null = element;
      while (node && node !== pin) {
        x += node.offsetLeft;
        y += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      return { x, y };
    };

    /** Left edge of every character and the shared baseline, relative to the pin and free of any entrance transform. */
    const readText = (element: HTMLElement, font: FontMetrics) => {
      const text = element.firstChild;
      if (!(text instanceof Text)) return null;
      const pinBox = pin.getBoundingClientRect();
      const own = element.getBoundingClientRect();
      const cs = getComputedStyle(element);
      const still = cs.transform === 'none' && (cs.translate === 'none' || cs.translate === '0px');
      const at = offsetIn(element);
      const dx = still ? -pinBox.left : at.x - own.left;
      const dy = still ? -pinBox.top : at.y - own.top;
      const em = parseFloat(cs.fontSize);
      const range = document.createRange();
      const lefts: number[] = [];
      let base = 0;
      for (let i = 0; i < text.length; i++) {
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const box = range.getBoundingClientRect();
        lefts.push(box.left + dx);
        const content = (font.fontAscent + font.fontDescent) * em;
        base = box.top + dy + (box.height - content) / 2 + font.fontAscent * em;
      }
      return { lefts, base, em };
    };

    const measure = () => {
      if (!metrics) metrics = measureFont(getComputedStyle(glyphs));
      if (!metrics) return false;
      const m = metrics.glyphs;
      const word = readText(glyphs, metrics);
      if (!word || word.lefts.length < 4) return false;
      const { em, base } = word;
      const w = pin.clientWidth;
      const h = pin.clientHeight;
      const restR = stage.offsetWidth / 2;
      const at = offsetIn(stage);
      const restX = at.x + restR;
      const restY = at.y + restR;

      // Over: the sphere stands in for the O, a touch taller than the capitals, as in the logo.
      const margin = word.lefts[0]! + m.C!.left * em;
      const cap = m.C!.ascent;
      const tail = m.v!.advance + m.e!.advance + m.r!.right - m.v!.left + 2 * TRACK;
      const wide = cap * 1.1 + 0.025 + tail;
      const fit = Math.min(1, (w - 2 * margin) / (wide * em));
      const overEm = em * fit;
      const endR = cap * overEm * 0.55;
      const endX = margin + endR;
      const endY = base - (cap - m.C!.descent) * overEm * 0.5;
      hero.style.setProperty('--over-f', fit.toFixed(4));
      hero.style.setProperty('--over-x', '0px');
      hero.style.setProperty('--over-y', '0px');
      let tailText = readText(over, metrics);
      if (!tailText || tailText.lefts.length < 3) return false;
      const shiftX = endX + endR + 0.025 * overEm - (tailText.lefts[0]! + m.v!.left * overEm);
      const shiftY = base - tailText.base;
      hero.style.setProperty('--over-x', `${shiftX.toFixed(2)}px`);
      hero.style.setProperty('--over-y', `${shiftY.toFixed(2)}px`);
      tailText = { ...tailText, lefts: tailText.lefts.map((x) => x + shiftX) };

      const centre = (left: number, ch: string, size: number) => left + ((m[ch]!.left + m[ch]!.right) / 2) * size;
      const slots = FROM.map((ch, i): Slot => {
        const fromX = centre(word.lefts[i]!, ch, em);
        const next = INTO[i]!;
        const half = ((m[ch]!.right - m[ch]!.left) / 2) * em;
        if (!next) return { fromX, intoX: fromX, depth: half };
        const nextHalf = ((m[next]!.right - m[next]!.left) / 2) * overEm;
        return { fromX, intoX: centre(tailText!.lefts[i - 1]!, next, overEm), depth: (half + nextHalf) / 2 };
      });

      // The q's nearest shoulder to the sphere is where the liquid starts.
      const qLeft = word.lefts[3]! + m.q!.left * em;
      const qRight = word.lefts[3]! + m.q!.right * em;
      const qTop = base - m.q!.ascent * em;
      const anchorX = Math.max(qLeft + 0.28 * em, Math.min(qRight - 0.05 * em, restX));
      const anchorY = Math.max(qTop + 0.15 * em, Math.min(base - 0.1 * em, restY));
      const length = Math.hypot(restX - anchorX, restY - anchorY) || 1;
      layout = {
        w, h, em, overEm, base, restX, restY, restR, anchorX, anchorY,
        dirX: (restX - anchorX) / length,
        dirY: (restY - anchorY) / length,
        pull: (w > h ? 0.5 : 0.34) * em,
        endX, endY, endR, slots,
      };
      hero.style.setProperty('--seq-x', `${(endX - restX).toFixed(2)}px`);
      hero.style.setProperty('--seq-y', `${(endY - restY).toFixed(2)}px`);
      hero.style.setProperty('--seq-s', (endR / restR).toFixed(5));
      dirty = false;
      resizeGl?.(layout);
      buildSlats(layout);
      return true;
    };

    // ---------------------------------------------------------------- CSS 3D letters, for browsers without WebGL 2

    let slatNodes: Array<{ from: HTMLElement; into: HTMLElement | null }> = [];
    const buildSlats = (l: Layout) => {
      if (draw || !metrics) return;
      const font = metrics;
      const make = (ch: string, em: number) => {
        const node = document.createElement('span');
        const g = font.glyphs[ch]!;
        node.textContent = ch;
        node.style.fontSize = `${em}px`;
        node.style.left = `${(-(g.left + g.right) / 2) * em}px`;
        node.style.top = `${l.base - ((1 - font.fontAscent - font.fontDescent) / 2 + font.fontAscent) * em}px`;
        node.style.transformOrigin = `${((g.left + g.right) / 2) * em}px 50%`;
        return node;
      };
      slats.style.perspective = `${l.em * 3}px`;
      slats.style.perspectiveOrigin = `50% ${l.base - l.em * 0.35}px`;
      slatNodes = FROM.map((ch, i) => ({ from: make(ch, l.em), into: INTO[i] ? make(INTO[i]!, l.overEm) : null }));
      slats.replaceChildren(...slatNodes.flatMap((n) => (n.into ? [n.from, n.into] : [n.from])));
    };

    const turns = () => [state.turn0, state.turn1, state.turn2, state.turn3];

    const drawSlats = (l: Layout) => {
      const t = turns();
      slatNodes.forEach((node, i) => {
        const slot = l.slots[i]!;
        const x = mix(slot.fromX, slot.intoX, t[i]!);
        const place = (el: HTMLElement, degrees: number) => {
          const light = Math.round(255 * mix(0.1, 1, Math.pow(Math.max(0, Math.cos((degrees * Math.PI) / 180)), 0.75)));
          el.style.opacity = Math.abs(degrees) > 88 ? '0' : '1';
          el.style.color = `rgb(${light} ${light} ${light})`;
          el.style.transform = `translateX(${x.toFixed(1)}px) translateZ(${-slot.depth}px) rotateY(${degrees.toFixed(2)}deg) translateZ(${slot.depth}px)`;
        };
        place(node.from, -90 * t[i]!);
        if (node.into) place(node.into, 90 - 90 * t[i]!);
      });
    };

    // ---------------------------------------------------------------- one frame

    const spherePose = (l: Layout) => {
      const touchX = l.anchorX + l.dirX * l.restR;
      const touchY = l.anchorY + l.dirY * l.restR;
      let x = mix(l.restX, touchX, state.approach);
      let y = mix(l.restY, touchY, state.approach);
      x = mix(x, touchX + l.dirX * l.pull, state.recoil);
      y = mix(y, touchY + l.dirY * l.pull, state.recoil);
      return {
        x: mix(x, l.endX, state.sweepX),
        y: mix(y, l.endY, state.sweepY),
        r: mix(l.restR, l.endR, state.size),
      };
    };

    const setMode = (mode: 'rest' | 'play' | 'over') => {
      if (hero.dataset.heroSeq !== mode) hero.dataset.heroSeq = mode;
    };

    const render = (dt: number) => {
      if (dirty && !measure()) return;
      const l = layout!;
      timeline.progress(current);
      const pose = spherePose(l);
      travel.style.translate = `${(pose.x - l.restX).toFixed(2)}px ${(pose.y - l.restY).toFixed(2)}px`;
      travel.style.scale = (pose.r / l.restR).toFixed(5);

      const opening = 1 - clamp01(current / OPEN);
      const closing = clamp01((current - CLOSE) / OPEN);
      const playing = current > 0 && current < 1;
      const gl = playing && draw !== null;
      const leaving = target >= 1;
      body.style.opacity = gl && !leaving ? Math.max(opening, closing).toFixed(3) : '';
      mask.style.opacity = playing ? (gl ? opening.toFixed(3) : '0') : current >= 1 ? '0' : '';
      over.style.opacity = playing ? (gl ? closing.toFixed(3) : '0') : current >= 1 ? '1' : '';
      slats.style.visibility = playing && !gl ? 'visible' : 'hidden';
      canvas.style.visibility = gl ? 'visible' : 'hidden';
      intro.style.opacity = state.copy >= 1 ? '' : state.copy.toFixed(3);
      intro.style.visibility = state.copy <= 0.01 ? 'hidden' : '';
      placeLine();
      period.style.setProperty('--dot-a', `${Math.round(100 * (1 - clamp01(current / 0.1)))}%`);
      setMode(current <= 0 ? 'rest' : current >= 1 ? 'over' : 'play');
      if (!playing) {
        prevSeen = false;
        wob.x = wob.y = wob.vx = wob.vy = 0;
        return;
      }

      // Underdamped spring on the sphere's velocity: letters are dragged along, overshoot and settle.
      if (prevSeen && dt > 0) {
        const limit = l.em * 0.09;
        const pullX = Math.max(-limit, Math.min(limit, ((pose.x - prevX) / dt) * 0.06));
        const pullY = Math.max(-limit, Math.min(limit, ((pose.y - prevY) / dt) * 0.06));
        const steps = Math.max(1, Math.ceil(dt / 0.008));
        const h = dt / steps;
        for (let i = 0; i < steps; i++) {
          wob.vx += ((pullX - wob.x) * 170 - wob.vx * 11) * h;
          wob.vy += ((pullY - wob.y) * 170 - wob.vy * 11) * h;
          wob.x += wob.vx * h;
          wob.y += wob.vy * h;
        }
      }
      prevX = pose.x;
      prevY = pose.y;
      prevSeen = true;

      if (!gl) {
        drawSlats(l);
        return;
      }
      // Read the DOM sphere back so the pointer parallax and the shader can never disagree.
      const pinBox = pin.getBoundingClientRect();
      const box = aperture.getBoundingClientRect();
      const sx = leaving ? pose.x : box.left + box.width / 2 - pinBox.left;
      const sy = leaving ? pose.y : box.top + box.height / 2 - pinBox.top;
      draw!(l, sx, sy, pose.r);
    };

    /** Words rise out of their own baseline one after another, timed with the turning letters below. */
    const placeLine = () => {
      after.style.visibility = state.line > 0 ? 'visible' : '';
      const beats = afterWords.length + 1;
      const beat = (i: number) => 1 - Math.pow(1 - clamp01((state.line * (beats + 1.2) - i) / 2.2), 3);
      afterWords.forEach((word, i) => {
        const p = beat(i);
        word.style.transform = p >= 1 ? '' : `translateY(${((1 - p) * 118).toFixed(2)}%) rotate(${((1 - p) * 5).toFixed(2)}deg)`;
      });
      const p = beat(afterWords.length);
      afterLink.style.opacity = p.toFixed(3);
      afterLink.style.translate = `0 ${((1 - p) * 16).toFixed(1)}px`;
    };

    const introBusy = () => html.getAttribute('data-intro') === 'active';

    const tick = (time: number) => {
      const dt = last ? Math.min(time - last, 0.05) : 0.016;
      last = time;
      if (introBusy()) return;
      current += (target - current) * (1 - Math.exp(-dt / (target >= 1 || target <= 0 ? 0.06 : 0.1)));
      if (Math.abs(target - current) < 0.0006) current = target;
      render(dt);
      if (current === target && (current <= 0 || current >= 1)) stop();
    };
    const start = () => {
      if (ticking || disposed) return;
      ticking = true;
      last = 0;
      gsap.ticker.add(tick);
    };
    const stop = () => {
      ticking = false;
      gsap.ticker.remove(tick);
    };

    // ---------------------------------------------------------------- wiring

    const read = (self: ScrollTrigger) => {
      target = self.progress;
      if (target !== current) start();
    };
    const trigger = ScrollTrigger.create({
      trigger: hero,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: read,
      onRefresh: read,
    });
    // Arriving part-way down the page (reload, back button, anchor): do not replay the sequence off screen.
    if (trigger.progress >= 1) current = target = 1;

    const remeasure = () => {
      if (disposed) return;
      dirty = true;
      if (introBusy()) return;
      render(0);
      if (current > 0 && current < 1) start();
    };
    const resize = new ResizeObserver(remeasure);
    resize.observe(pin);
    const introWatch = new MutationObserver(() => {
      if (!introBusy()) {
        remeasure();
        ScrollTrigger.refresh();
      }
    });
    introWatch.observe(html, { attributes: true, attributeFilter: ['data-intro'] });
    document.fonts?.ready.then(() => {
      metrics = null;
      remeasure();
    });

    // The shader is prepared once the intro has finished, so it never competes with it for frames.
    const boot = async () => {
      await document.fonts?.ready;
      if (!img.complete) await img.decode().catch(() => undefined);
      if (disposed) return;
      metrics ??= measureFont(getComputedStyle(glyphs));
      if (!metrics) return;
      const sculpture = await createSculpture(canvas, img, getComputedStyle(glyphs), metrics, () => disposed, () => {
        draw = null;
        remeasure();
      });
      if (!sculpture) return;
      if (disposed) {
        sculpture.release();
        return;
      }

      resizeGl = (l) =>
        sculpture.resize({ w: l.w, h: l.h, em: l.em, base: l.base, restR: l.restR, maxDpr: l.w > l.h ? 1.75 : 2 });

      const paint = (l: Layout, sx: number, sy: number, sr: number) => {
        const t = turns();
        sculpture.paint({
          x: sx,
          y: sy,
          r: sr,
          ...readSpin(img),
          fx: state.fx,
          grav: state.grav,
          bond: state.bond,
          wick: state.wick,
          wobX: wob.x * state.fx,
          wobY: wob.y * state.fx,
          anchorX: l.anchorX,
          anchorY: l.anchorY,
          strand: state.strand * l.em * 0.105,
          pinch: state.pinch,
          sag: l.em * 0.07 * state.recoil + wob.y * 0.8,
          base: l.base,
          slots: l.slots.map((slot, i) => ({
            x: mix(slot.fromX, slot.intoX, t[i]!),
            turn: t[i]!,
            depth: slot.depth,
            from: FROM[i]!,
            fromEm: l.em,
            into: INTO[i]!,
            intoEm: l.overEm,
          })),
        });
      };

      releaseGl = () => {
        draw = null;
        resizeGl = null;
        sculpture.release();
      };

      if (dirty && !measure()) return;
      resizeGl(layout!);
      // Compile and upload now, while the canvas is still hidden, not on the first scroll.
      paint(layout!, layout!.restX, layout!.restY, layout!.restR);
      if (sculpture.broken) {
        releaseGl();
        releaseGl = null;
        return;
      }
      draw = paint;
      slats.replaceChildren();
      slatNodes = [];
    };

    let booted = false;
    const bootWhenReady = () => {
      if (booted || disposed || introBusy()) return;
      booted = true;
      boot().catch((error) => console.error('[hero] sculpture unavailable, using the CSS version', error));
    };
    bootWhenReady();
    const bootWatch = new MutationObserver(bootWhenReady);
    bootWatch.observe(html, { attributes: true, attributeFilter: ['data-intro'] });

    return () => {
      disposed = true;
      stop();
      trigger.kill();
      timeline.kill();
      resize.disconnect();
      introWatch.disconnect();
      bootWatch.disconnect();
      releaseGl?.();
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="hero__canvas" aria-hidden="true" />
      <div ref={slatsRef} className="hero__slats" aria-hidden="true" />
    </>
  );
}
