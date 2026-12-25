'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { RIBBON_FRAGMENT, RIBBON_VERTEX } from '@/lib/hero/ribbon-shader';
import { clamp, lerp, measureRibbon, monotone, ribbonRoute, smoothstep, type RibbonMetrics } from '@/lib/hero/ribbon-path';
import { silkTexture } from '@/lib/hero/sculpture-renderer';
import { Spring } from '@/lib/hero/spring';

gsap.registerPlugin(ScrollTrigger);

type RibbonMode = 'pending' | 'webgl' | 'svg' | 'reduced';

const SOFTWARE_RENDERER_RE = /swiftshader|llvmpipe|software|basic render driver|microsoft basic/i;

function detectRibbonCapability(): RibbonMode {
  if (typeof window === 'undefined') return 'pending';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reduced';

  const cores = navigator.hardwareConcurrency;
  if (typeof cores === 'number' && cores > 0 && cores < 2) return 'svg';

  const probe = document.createElement('canvas');
  probe.width = 1;
  probe.height = 1;

  const gl =
    (probe.getContext('webgl2', { antialias: true, powerPreference: 'default' }) as WebGL2RenderingContext | null) ||
    (probe.getContext('webgl', { antialias: true, powerPreference: 'default' }) as WebGLRenderingContext | null);

  if (!gl) return 'svg';

  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (SOFTWARE_RENDERER_RE.test(renderer)) {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return 'svg';
      }
    }
  } catch {
    // Allow genuine hardware WebGL contexts when debug info is blocked
  }

  try {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // Ignore cleanup errors
  }

  return 'webgl';
}

function buildSvgPathD(points: Array<[number, number, number]>): string {
  if (points.length < 2) return '';
  let d = `M ${points[0]![0].toFixed(1)} ${points[0]![1].toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const xc = (points[i]![0] + points[i + 1]![0]) * 0.5;
    const yc = (points[i]![1] + points[i + 1]![1]) * 0.5;
    d += ` Q ${points[i]![0].toFixed(1)} ${points[i]![1].toFixed(1)} ${xc.toFixed(1)} ${yc.toFixed(1)}`;
  }
  const last = points[points.length - 1]!;
  d += ` T ${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
  return d;
}

/**
 * One strand of the hero's crimson liquid. Its first bead is the full stop of "Made to matter"; scrolling draws it
 * out across the page, behind the service cards as their light, and into "WE".
 */
export default function LivingRibbon() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const svgBaseRef = useRef<SVGPathElement>(null);
  const svgShadowRef = useRef<SVGPathElement>(null);
  const svgSpecRef = useRef<SVGPathElement>(null);

  const [mode, setMode] = useState<RibbonMode>('pending');
  const [svgState, setSvgState] = useState({ d: '', height: 2400 });

  useEffect(() => {
    setMode(detectRibbonCapability());
  }, []);

  // SVG Fallback + Reduced Motion path
  useEffect(() => {
    if (mode !== 'svg' && mode !== 'reduced') return;

    document.documentElement.removeAttribute('data-ribbon-webgl');
    document.documentElement.removeAttribute('data-ribbon-owner');

    const root = rootRef.current;
    const band = root?.closest('.living-ribbon-band') as HTMLElement | null;
    const svgEl = svgRef.current;
    const basePath = svgBaseRef.current;
    const shadowPath = svgShadowRef.current;
    const specPath = svgSpecRef.current;
    if (!root || !band || !svgEl || !basePath || !shadowPath || !specPath) return;

    let totalLen = 0;

    const layoutSvg = () => {
      const m = measureRibbon(band);
      const pts = ribbonRoute(m).points;
      const d = buildSvgPathD(pts);
      setSvgState({ d, height: m.bandHeight });
      requestAnimationFrame(() => {
        try {
          totalLen = basePath.getTotalLength();
          [basePath, shadowPath, specPath].forEach((p) => {
            p.style.strokeDasharray = `${totalLen} ${totalLen}`;
            p.style.strokeDashoffset = mode === 'reduced' ? '0' : String(totalLen);
          });
        } catch {
          // Ignore SVG length errors before paint
        }
      });
    };

    layoutSvg();
    window.addEventListener('resize', layoutSvg, { passive: true });

    if (mode === 'reduced') {
      return () => window.removeEventListener('resize', layoutSvg);
    }

    const st = ScrollTrigger.create({
      trigger: band,
      start: 'top 65%',
      end: 'bottom bottom',
      scrub: 0.45,
      onUpdate: (self) => {
        const bandRect = band.getBoundingClientRect();
        const scrollOffset = Math.max(0, -bandRect.top);
        svgEl.style.transform = `translate3d(0, ${(-scrollOffset).toFixed(1)}px, 0)`;

        if (totalLen > 0) {
          const reveal = clamp(self.progress, 0, 1);
          const offset = (totalLen * (1 - reveal)).toFixed(1);
          basePath.style.strokeDashoffset = offset;
          shadowPath.style.strokeDashoffset = offset;
          specPath.style.strokeDashoffset = offset;
        }
      },
    });

    return () => {
      window.removeEventListener('resize', layoutSvg);
      st.kill();
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== 'webgl') return;

    const root = rootRef.current;
    const canvas = canvasRef.current;
    const band = root?.closest('.living-ribbon-band') as HTMLElement | null;
    if (!root || !canvas || !band) return;

    const html = document.documentElement;
    let disposed = false;
    let release = () => {};
    html.setAttribute('data-ribbon-webgl', 'true');

    const boot = async () => {
      const THREE = await import('three');
      const photo = new Image();
      photo.src = '/images/hero-sphere.jpg';
      await photo.decode();
      if (disposed) return;

      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      const silk = silkTexture(THREE, photo);
      const darkEl = band.querySelector<HTMLElement>('#capabilities');
      const cardEls = Array.from(band.querySelectorAll<HTMLElement>('.capabilities__deck > .service'));

      const u = {
        uSilk: { value: silk },
        uSpin: { value: new THREE.Vector2(0, 1) },
        uGrain: { value: 300 },
        uFlow: { value: 0 },
      };
      const material = new THREE.ShaderMaterial({
        vertexShader: RIBBON_VERTEX, fragmentShader: RIBBON_FRAGMENT, uniforms: u, transparent: true,
      });

      // One closed skin: a pole, the upper half of the bead, the strand, and a pole at the tip.
      const HEAD = 14;
      const TAIL = 260;
      const RINGS = HEAD + TAIL;
      const SEGS = 28;
      const vertexCount = 2 + RINGS * SEGS;
      const south = vertexCount - 1;
      const ring = (r: number) => 1 + r * SEGS;
      const indices: number[] = [];
      for (let j = 0; j < SEGS; j++) {
        const k = (j + 1) % SEGS;
        indices.push(0, ring(0) + j, ring(0) + k);
        for (let r = 0; r < RINGS - 1; r++) {
          indices.push(ring(r) + j, ring(r + 1) + j, ring(r) + k, ring(r) + k, ring(r + 1) + j, ring(r + 1) + k);
        }
        indices.push(south, ring(RINGS - 1) + k, ring(RINGS - 1) + j);
      }
      const positions = new Float32Array(vertexCount * 3);
      const surface = new Float32Array(vertexCount * 2);
      const geometry = new THREE.BufferGeometry();
      const positionAttr = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
      const surfaceAttr = new THREE.BufferAttribute(surface, 2).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('position', positionAttr);
      geometry.setAttribute('surface', surfaceAttr);
      const normals = new Float32Array(vertexCount * 3);
      const normalAttr = new THREE.BufferAttribute(normals, 3).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('normal', normalAttr);
      normals.set([0, 1, 0], 0);
      normals.set([0, -1, 0], south * 3);
      // The skin is a regular grid, so each normal comes from its four neighbours. Much cheaper than
      // computeVertexNormals(), which walks every triangle on every frame.
      const shade = () => {
        for (let r = 0; r < RINGS; r++) {
          const up = ring(Math.max(0, r - 1));
          const down = ring(Math.min(RINGS - 1, r + 1));
          const own = ring(r);
          for (let j = 0; j < SEGS; j++) {
            const a = (up + j) * 3;
            const b = (down + j) * 3;
            const c = (own + (j ? j - 1 : SEGS - 1)) * 3;
            const e = (own + (j + 1 < SEGS ? j + 1 : 0)) * 3;
            const rx = positions[b]! - positions[a]!;
            const ry = positions[b + 1]! - positions[a + 1]!;
            const rz = positions[b + 2]! - positions[a + 2]!;
            const jx = positions[e]! - positions[c]!;
            const jy = positions[e + 1]! - positions[c + 1]!;
            const jz = positions[e + 2]! - positions[c + 2]!;
            const nx = ry * jz - rz * jy;
            const ny = rz * jx - rx * jz;
            const nz = rx * jy - ry * jx;
            const size = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
            const o = (own + j) * 3;
            normals[o] = nx / size;
            normals[o + 1] = ny / size;
            normals[o + 2] = nz / size;
          }
        }
        normalAttr.needsUpdate = true;
      };
      geometry.setIndex(indices);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      const scene = new THREE.Scene();
      scene.add(mesh);
      const FOV = 38;
      const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 5000);

      const cos = Array.from({ length: SEGS }, (_, j) => Math.cos((j / SEGS) * Math.PI * 2));
      const sin = Array.from({ length: SEGS }, (_, j) => Math.sin((j / SEGS) * Math.PI * 2));

      // The flat stretch of the strand has the same section on every ring: worked out once.
      const flat = { px: 0.74, pz: 0.86 };
      const flatCos = cos.map((c) => Math.sign(c) * Math.abs(c) ** flat.px);
      const flatSin = sin.map((s) => Math.sign(s) * Math.abs(s) ** flat.pz);

      let m: RibbonMetrics = measureRibbon(band);
      let length = 1000;
      let tipR = 40;
      let arcAt: (scroll: number) => number = () => 0;
      // The spine every STEP px: centre (3), across (3), towards the viewer (3).
      const STEP = 7;
      let spine = new Float32Array(9);
      let spineCount = 1;

      const rebuild = () => {
        m = measureRibbon(band);
        renderer.setSize(m.width, m.height, false);
        u.uGrain.value = m.halfW * 6.4;
        const camZ = m.height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
        camera.aspect = m.width / m.height;
        camera.far = Math.max(5000, camZ * 4);
        camera.position.z = camZ;
        camera.updateProjectionMatrix();

        const route = ribbonRoute(m);
        const curve = new THREE.CatmullRomCurve3(
          route.points.map(([x, y, z]) => new THREE.Vector3(x - m.width / 2, -y, z)), false, 'centripetal'
        );
        const PER_SPAN = 60;
        curve.arcLengthDivisions = (route.points.length - 1) * PER_SPAN;
        const lengths = curve.getLengths();
        length = lengths[lengths.length - 1]!;
        tipR = m.halfW * 1.3;
        const arcOf = (point: number) => lengths[point * PER_SPAN]!;
        arcAt = monotone(
          route.stops.map((s) => s.scroll),
          route.stops.map((s) => Math.min(arcOf(s.point), length - tipR * 0.6))
        );

        // Frames are carried along the curve without twisting, once, instead of on every frame.
        spineCount = Math.ceil(length / STEP) + 1;
        spine = new Float32Array(spineCount * 9);
        const at = new THREE.Vector3();
        const dir = new THREE.Vector3();
        const before = new THREE.Vector3(0, -1, 0);
        const across = new THREE.Vector3(1, 0, 0);
        const front = new THREE.Vector3(0, 0, 1);
        const turn = new THREE.Quaternion();
        for (let i = 0; i < spineCount; i++) {
          const t = clamp((i * STEP) / length, 0, 1);
          curve.getPointAt(t, at);
          if (i) curve.getTangentAt(t, dir).normalize();
          else dir.copy(before);
          turn.setFromUnitVectors(before, dir);
          front.applyQuaternion(turn).normalize();
          across.crossVectors(front, dir).normalize();
          before.copy(dir);
          spine.set([at.x, at.y, at.z, across.x, across.y, across.z, front.x, front.y, front.z], i * 9);
        }
      };

      const f = new Float32Array(9);
      const sample = (d: number) => {
        const at = clamp(d / STEP, 0, spineCount - 1);
        const i = Math.min(Math.floor(at), Math.max(0, spineCount - 2));
        const t = at - i;
        for (let k = 0; k < 9; k++) f[k] = lerp(spine[i * 9 + k]!, spine[Math.min(i + 1, spineCount - 1) * 9 + k]!, t);
      };
      const put = (index: number, x: number, y: number, z: number, across: number, along: number) => {
        positions[index * 3] = x;
        positions[index * 3 + 1] = y;
        positions[index * 3 + 2] = z;
        surface[index * 2] = across;
        surface[index * 2 + 1] = along;
      };

      const arc = new Spring(0, 120, 13);
      const wobX = new Spring(0, 110, 7);
      const wobY = new Spring(0, 110, 7);
      let drain = 0;

      /** `out`: how far the strand is drawn out. `gone`: how much of it has run into "WE". */
      const shape = (out: number, gone: number, viewTop: number) => {
        // The rounded end comes on top of the drawn length, so at 0 this is exactly the bead of the full stop.
        const endR = lerp(m.dotR, tipR, smoothstep(10, 260, out));
        const end = Math.min(out + endR, length);
        const pour = smoothstep(0.3, 1, gone);
        const poured = pour > 0 ? Math.max(0, length - 1300 * (1 - pour)) : 0;

        // Only the stretch near the screen gets rings, so its curves stay smooth however long the strand is.
        const from = -(viewTop - 260);
        const to = -(viewTop + m.height + 260);
        let first = 0;
        while (first < spineCount - 1 && spine[first * 9 + 1]! > from) first++;
        let final = spineCount - 1;
        while (final > first && spine[final * 9 + 1]! < to) final--;
        const start = Math.min(Math.max(poured, first <= 3 ? 0 : (first - 3) * STEP), end);
        const stopAt = Math.max(start, Math.min(end, (final + 3) * STEP));

        const open = smoothstep(0, 95, out);
        const heave = clamp(wobY.x / 34, -1.4, 1.4);
        for (let i = 0; i < TAIL; i++) {
          const d = lerp(start, stopAt, i / TAIL);
          sample(d);
          const wide = smoothstep(20, 230, d) * open;
          const toTip = end - d;

          let rx = lerp(m.dotR * (1 - 0.18 * open * Math.exp(-(((d - 26) / 24) ** 2))), m.halfW, wide);
          let rz = lerp(rx, m.halfW * 0.36, wide);
          // Uneven like poured liquid, and the swellings run through it when the page stops.
          rx *= 1 + wide * (0.1 * Math.sin(d / 131) + 0.13 * heave * Math.sin(d / 92));
          // The weight gathers in a heavy, rounded tip.
          const bulb = wide * Math.exp(-(((toTip - endR) / (endR * 1.7)) ** 2));
          rx = lerp(rx, endR, bulb);
          rz = lerp(rz, endR * 0.86, bulb);
          // It draws together into a stream no wider than the letters it pours into.
          const stream = lerp(1, 0.6, smoothstep(260, 40, length - d));
          rx *= stream;
          rz *= lerp(1, 1.1, 1 - stream);
          if (toTip < endR) rx *= Math.sqrt(Math.max(0, 1 - (1 - toTip / endR) ** 2));
          if (toTip < endR) rz *= Math.sqrt(Math.max(0, 1 - (1 - toTip / endR) ** 2));
          if (poured > 0 && d - poured < 170) {
            const tail = Math.sqrt(clamp((d - poured) / 170, 0, 1));
            rx *= tail;
            rz *= tail;
          }

          // Held at the dot, at the sides of the page and in "WE"; free to swing everywhere else.
          const free = smoothstep(30, 240, d) * smoothstep(20, 260, length - d) * (1 - smoothstep(0.72, 0.95, Math.abs(f[0]!) / (m.width / 2)));
          const x = f[0]! + wobX.x * Math.sin(d / 210) * free;
          const y = f[1]! - wobY.x * (0.6 + 0.4 * Math.sin(d / 270)) * free;
          const z = f[2]!;

          const round = Math.max(1 - wide, bulb);
          const px = lerp(flat.px, 1, round);
          const pz = lerp(flat.pz, 1, round);
          const isFlat = round < 0.002;
          const fold = wide * (1 - bulb) * (0.72 * Math.sin(d / 235) + 0.2 * heave);
          const ct = Math.cos(fold);
          const st = Math.sin(fold);
          const base = ring(HEAD + i);
          for (let j = 0; j < SEGS; j++) {
            const c = cos[j]!;
            const s = sin[j]!;
            const a = (isFlat ? flatCos[j]! : Math.sign(c) * Math.abs(c) ** px) * rx;
            const b = -(isFlat ? flatSin[j]! : Math.sign(s) * Math.abs(s) ** pz) * rz;
            const p = a * ct - b * st;
            const q = a * st + b * ct;
            put(base + j, x + f[3]! * p + f[6]! * q, y + f[4]! * p + f[7]! * q, z + f[5]! * p + f[8]! * q, a, d);
          }
          if (i === 0) {
            // Upper half of the bead, or nothing once the strand starts further on.
            const r = start === 0 ? m.dotR : 0;
            put(0, x, y + r, z, 0, d - r);
            for (let h = 0; h < HEAD; h++) {
              const phi = ((h + 1) / (HEAD + 1)) * Math.PI * 0.5;
              for (let j = 0; j < SEGS; j++) {
                const a = cos[j]! * Math.sin(phi) * r;
                put(ring(h) + j, x + a, y + Math.cos(phi) * r, z - sin[j]! * Math.sin(phi) * r, a, d - Math.cos(phi) * r);
              }
            }
          }
          if (i === TAIL - 1) {
            const swayX = x - f[0]!;
            const swayY = y - f[1]!;
            sample(stopAt);
            put(south, f[0]! + swayX, f[1]! + swayY, f[2]!, 0, stopAt);
          }
        }
        positionAttr.needsUpdate = true;
        surfaceAttr.needsUpdate = true;
        shade();
      };

      let turnOfLight = 0;
      const draw = () => {
        const rect = band.getBoundingClientRect();
        const viewTop = -rect.top;
        // From here on the window is all black: the strand's shadow cannot show, and it costs a blur of the window per frame.
        canvas.toggleAttribute('data-on-dark', Boolean(darkEl) && darkEl!.getBoundingClientRect().top <= 0);
        const top = Math.max(0, rect.top);
        canvas.style.clipPath = `inset(${top}px 0 ${Math.max(0, m.height - rect.bottom)}px 0)`;

        const out = clamp(arc.x, 0, length - tipR * 0.6);
        // The pointer leans the view a little, but never moves the bead away from the headline.
        const lean = smoothstep(40, 260, out) * (1 - drain);
        const camY = -(viewTop + m.height / 2);
        camera.position.x = pointer.x * 16 * lean;
        camera.position.y = camY - pointer.y * 9 * lean;
        camera.lookAt(0, camY, 0);
        u.uFlow.value = window.scrollY * 0.3;
        shape(out, drain, viewTop);
        renderer.render(scene, camera);
        // The glow on the cards eases by itself, so every third frame is enough
        if (turnOfLight++ % 3 === 0) light(out, viewTop);
      };

      // The strand is behind the cards, so it shows on them as light: a glow round the card being read, brightest
      // on the edge nearest the leading end of the liquid.
      const light = (out: number, viewTop: number) => {
        sample(out);
        const x = f[0]! + m.width / 2;
        const y = -f[1]! - viewTop;
        const boxes = cardEls.map((card) => card.getBoundingClientRect());
        let reading = -1;
        boxes.forEach((box, i) => {
          if (box.top < m.height * 0.62 && box.bottom > m.height * 0.2) reading = i;
        });
        cardEls.forEach((card, i) => {
          card.toggleAttribute('data-lit', i === reading && drain < 0.5);
          if (i !== reading) return;
          const box = boxes[i]!;
          // Whole steps only: each change repaints the edge of a card as wide as the page.
          const spot = [(x - box.left) / box.width, (y - box.top) / box.height].map((v) => Math.round(clamp(v, 0, 1) * 50) * 2);
          if (card.dataset.light === spot.join()) return;
          card.dataset.light = spot.join();
          card.style.setProperty('--light-x', `${spot[0]}%`);
          card.style.setProperty('--light-y', `${spot[1]}%`);
        });
      };

      const pointer = { x: 0, y: 0, toX: 0, toY: 0 };
      let near = true;
      let raf = 0;
      let last = 0;
      let lastScroll = window.scrollY;
      let dirty = true;

      const setOwner = (owns: boolean) => {
        html.toggleAttribute('data-ribbon-owner', owns);
        if (owns) html.setAttribute('data-ribbon-owner', 'webgl');
      };

      const drainAt = (y: number) => clamp((y - m.fillStartScroll) / Math.max(120, m.fillEndScroll - m.fillStartScroll), 0, 1);

      const frame = (time: number) => {
        raf = 0;
        if (disposed || !near) return;
        const dt = last ? clamp((time - last) / 1000, 0.001, 0.05) : 0.016;
        last = time;
        const y = window.scrollY;
        const speed = (y - lastScroll) / dt;
        const moved = y !== lastScroll;
        lastScroll = y;

        const owns = y >= m.landingScroll - 1.5;
        setOwner(owns);
        const target = arcAt(y);
        const drainTo = drainAt(y);
        const pull = clamp(speed * 0.018, -34, 34);
        arc.step(target, dt);
        // At rest on the headline it has to be the full stop again, not a bead still trembling.
        if (target === 0 && arc.x < 0) arc.x = arc.v = 0;
        wobY.step(pull, dt);
        wobX.step(-pull * 0.8, dt);
        drain += (drainTo - drain) * (1 - Math.exp(-dt * 16));
        if (Math.abs(drainTo - drain) < 0.002) drain = drainTo;
        pointer.x += (pointer.toX - pointer.x) * 0.08;
        pointer.y += (pointer.toY - pointer.y) * 0.08;

        const still =
          !moved && drain === drainTo && arc.resting(target, 0.3) && wobY.resting(0, 0.05) && wobX.resting(0, 0.05) &&
          Math.abs(pointer.toX - pointer.x) + Math.abs(pointer.toY - pointer.y) < 0.004;

        const shown = owns && drain < 1;
        canvas.style.visibility = shown ? 'visible' : 'hidden';
        if (!shown) cardEls.forEach((card) => card.removeAttribute('data-lit'));
        else if (!still || dirty) draw();
        dirty = false;
        if (still || (!shown && !moved)) last = 0;
        else raf = requestAnimationFrame(frame);
      };
      const wake = () => {
        if (!raf && near && !disposed) raf = requestAnimationFrame(frame);
      };

      const settle = () => {
        rebuild();
        arc.x = arcAt(window.scrollY);
        arc.v = 0;
        drain = drainAt(window.scrollY);
        dirty = true;
        wake();
      };
      const onPointerMove = (e: PointerEvent) => {
        pointer.toX = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.toY = (e.clientY / window.innerHeight) * 2 - 1;
        wake();
      };
      const observer = new IntersectionObserver(
        ([entry]) => {
          near = Boolean(entry?.isIntersecting);
          wake();
        },
        { rootMargin: '700px 0px' }
      );
      observer.observe(band);
      const st = ScrollTrigger.create({ trigger: band, start: 'top bottom', end: 'bottom bottom', onRefresh: settle });
      settle();
      window.addEventListener('scroll', wake, { passive: true });
      window.addEventListener('resize', settle, { passive: true });
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      release = () => {
        st.kill();
        observer.disconnect();
        window.removeEventListener('scroll', wake);
        window.removeEventListener('resize', settle);
        window.removeEventListener('pointermove', onPointerMove);
        cancelAnimationFrame(raf);
        cardEls.forEach((card) => card.removeAttribute('data-lit'));
        geometry.dispose();
        material.dispose();
        silk.dispose();
        renderer.dispose();
      };
    };

    boot().catch((error) => {
      console.error('[ribbon] liquid unavailable', error);
      if (!disposed) setMode('svg');
    });

    return () => {
      disposed = true;
      html.removeAttribute('data-ribbon-webgl');
      html.removeAttribute('data-ribbon-owner');
      release();
    };
  }, [mode]);

  return (
    <div
      ref={rootRef}
      className="living-ribbon"
      data-mode={mode}
      aria-hidden="true"
    >
      {mode === 'webgl' && (
        <canvas ref={canvasRef} className="living-ribbon__canvas" />
      )}
      {(mode === 'svg' || mode === 'reduced') && (
        <div className="living-ribbon__svg-wrap">
          <svg
            ref={svgRef}
            className="living-ribbon__svg"
            style={{ height: `${svgState.height}px` }}
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="lr-body" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#d91615" />
                <stop offset="48%" stopColor="#c50e0d" />
                <stop offset="100%" stopColor="#7a0709" />
              </linearGradient>
              <linearGradient id="lr-spec" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
                <stop offset="50%" stopColor="#ff7c7c" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.4" />
              </linearGradient>
            </defs>
            <path
              ref={svgShadowRef}
              d={svgState.d}
              stroke="rgba(40, 2, 4, 0.45)"
              strokeWidth="44"
              transform="translate(8, 12)"
            />
            <path
              ref={svgBaseRef}
              d={svgState.d}
              stroke="url(#lr-body)"
              strokeWidth="36"
            />
            <path
              ref={svgSpecRef}
              d={svgState.d}
              stroke="url(#lr-spec)"
              strokeWidth="5"
              transform="translate(-4, -5)"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
