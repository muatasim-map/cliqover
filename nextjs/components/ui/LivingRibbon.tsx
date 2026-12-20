'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

type RibbonMode = 'pending' | 'webgl' | 'svg' | 'reduced';

const SOFTWARE_RENDERER_RE = /swiftshader|llvmpipe|software|basic render driver|microsoft basic/i;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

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

interface RibbonMetrics {
  width: number;
  height: number;
  bandHeight: number;
  dotX: number;
  dotY: number;
  dotR: number;
  capTop: number;
  workTop: number;
  weLeftX: number;
  weCenterX: number;
  weCenterY: number;
  fillStartScroll: number;
  fillEndScroll: number;
  navLeft: number;
  navRight: number;
  navTop: number;
  navBottom: number;
  heroLandingY: number;
  cardMidYs: number[];
}

function getOffsetRelativeTo(el: HTMLElement, ancestor: HTMLElement): { x: number; y: number } {
  let x = 0;
  let y = 0;
  let cur: HTMLElement | null = el;
  while (cur && cur !== ancestor) {
    x += cur.offsetLeft;
    y += cur.offsetTop;
    cur = cur.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

function measureRibbonMetrics(band: HTMLElement): RibbonMetrics {
  const bandRect = band.getBoundingClientRect();
  const width = Math.max(320, bandRect.width || window.innerWidth);
  const height = Math.max(400, window.innerHeight);
  const bandHeight = Math.max(height * 2, bandRect.height || height * 2.5);

  const dotEl = band.querySelector<HTMLElement>('#statement .statement__dot');
  let dotX = width * 0.6;
  let dotY = height * 0.36;
  let dotR = Math.max(9, Math.min(13, width * 0.0085));

  if (dotEl && dotEl.offsetWidth > 0) {
    const pos = getOffsetRelativeTo(dotEl, band);
    dotR = Math.max(6, dotEl.offsetWidth / 2);
    dotX = pos.x + dotEl.offsetWidth / 2;
    dotY = pos.y + dotEl.offsetHeight / 2;
  }

  const navEl = band.querySelector<HTMLElement>('#statement .statement__index');
  let navLeft = width * 0.62;
  let navRight = width * 0.76;
  let navTop = dotY + 110;
  let navBottom = navTop + 170;
  if (navEl && navEl.offsetWidth > 0) {
    const pos = getOffsetRelativeTo(navEl, band);
    navLeft = pos.x;
    navRight = pos.x + navEl.offsetWidth;
    navTop = pos.y;
    navBottom = pos.y + navEl.offsetHeight;
  }

  const capEl = band.querySelector<HTMLElement>('#capabilities');
  const capTop = capEl ? capEl.offsetTop : height * 0.92;

  const workEl = document.getElementById('work');
  const bandDocTop = bandRect.top + window.scrollY;
  const workTopDoc = workEl
    ? workEl.getBoundingClientRect().top + window.scrollY
    : bandDocTop + bandHeight;
  const workTop = workTopDoc - bandDocTop;

  // Measure target WE letterform inside #work-title relative to .living-ribbon-band
  const weEl = workEl?.querySelector<HTMLElement>('.work__we');
  let weLeftX = width * 0.24;
  let weCenterX = width * 0.28;
  let weCenterY = workTop + 120;
  if (weEl) {
    const weRect = weEl.getBoundingClientRect();
    weLeftX = weRect.left - bandRect.left;
    weCenterX = weLeftX + weRect.width * 0.5;
    weCenterY = weRect.top + window.scrollY - bandDocTop + weRect.height * 0.5;
  }

  // Exact WorkTitle.tsx crimson fill window (tl duration=1.0, fill starts at 0.16, ends at 0.96)
  const titleStart = workTopDoc - height * 0.86;
  const titleEnd = workTopDoc - height * 0.04;
  const titleSpan = titleEnd - titleStart;
  const fillStartScroll = titleStart + titleSpan * 0.14;
  const fillEndScroll = titleStart + titleSpan * 0.97;

  // Vertical anchors aligned with baked-in crimson ribbons inside Cards 01–04
  const capLen = Math.max(1200, workTop - capTop);
  const cardMidYs = [
    capTop + capLen * 0.21,
    capTop + capLen * 0.43,
    capTop + capLen * 0.65,
    capTop + capLen * 0.87,
  ];

  const heroEl = document.getElementById('hero');
  const heroBottom = heroEl
    ? heroEl.getBoundingClientRect().bottom + window.scrollY
    : height;
  const heroLandingY = Math.max(120, heroBottom - height * 0.3);

  return {
    width,
    height,
    bandHeight,
    dotX,
    dotY,
    dotR,
    capTop,
    workTop,
    weLeftX,
    weCenterX,
    weCenterY,
    fillStartScroll,
    fillEndScroll,
    navLeft,
    navRight,
    navTop,
    navBottom,
    heroLandingY,
    cardMidYs,
  };
}

/**
 * Single C² continuous spine beginning straight vertically from the exact equator
 * of .statement__dot (guaranteeing tangent = (0,-1,0) and zero collar/mushroom seam!).
 *
 * Route:
 * 1. Manifesto: exits straight down from dot equator, curves gracefully right
 *    ABOVE .statement__index, glides down the open right margin (zero link overlap).
 * 2. Services entrance: sweeps diagonally across the white->charcoal seam behind "What we do."
 * 3. Cards 01–03: weaves behind the left/right card margins aligned with their baked crimson ribbons.
 * 4. Exit (Phase 08): tucks inward cleanly behind Card 04 (AI & Automation sphere bookend).
 */
function buildRibbonPoints(m: RibbonMetrics): Array<[number, number, number]> {
  const w = m.width;
  const isDesktop = w >= 900;
  const [c1Y, c2Y, c3Y, c4Y] = m.cardMidYs;

  if (isDesktop) {
    const exitRight = Math.min(w - 64, Math.max(m.navRight + 132, w * 0.88));
    const upperClearY = Math.max(m.dotY + m.dotR * 3.8, m.navTop - 16);
    const navMidY = (m.navTop + m.navBottom) * 0.5;

    return [
      // Exact bead equator start -> straight vertical drop (C¹ tangent lock!)
      [m.dotX, m.dotY, 0],
      [m.dotX, m.dotY + m.dotR * 1.45, 0],
      // Graceful curved neck sweeping into open space ABOVE "Our services →"
      [m.dotX + 34, upperClearY - 22, 8],
      [Math.min(exitRight - 42, Math.max(m.dotX + 138, (m.dotX + exitRight) * 0.54)), upperClearY, 22],
      // Wide sculptural arc down open right margin (completely clear of Manifesto nav links)
      [exitRight, Math.max(upperClearY + 72, navMidY - 38), 28],
      [Math.min(w - 72, exitRight + 10), Math.max(navMidY + 86, m.navBottom + 24), 10],
      // Horizon bridge crossing White -> Charcoal behind "What we do."
      [w * 0.72, Math.max(m.navBottom + 110, m.capTop - 44), -16],
      [w * 0.24, m.capTop + 108, 22],
      // Card 01 (Digital Marketing) — peeks gracefully along left edge before sweeping behind card
      [w * 0.045, c1Y!, -22],
      // Card 02 (Digital Development) — weaves across to right margin
      [w * 0.945, c2Y!, 32],
      // Card 03 (Creative & Design) — weaves back toward left margin
      [w * 0.06, c3Y!, -26],
      // Emerges from Card 04 staying strictly in left/center negative space (never crosses right-side copy!)
      [w * 0.18, c4Y!, 18],
      [Math.min(w * 0.44, m.weLeftX + 180), lerp(c4Y!, m.weCenterY, 0.42), 20],
      // Graceful S-arc gliding through open space ABOVE "Ideas WE made real." straight down behind WE
      [Math.max(48, m.weLeftX - 32), Math.max(c4Y! + 120, m.workTop - 28), 8],
      [m.weCenterX, m.weCenterY, -18],
    ];
  }

  // Mobile: straight vertical equator exit, graceful sweep down open right margin into WE
  return [
    [m.dotX, m.dotY, 0],
    [m.dotX, m.dotY + m.dotR * 1.35, 0],
    [Math.min(w - 30, m.dotX + 26), m.dotY + 46, 6],
    [w - 24, m.dotY + 138, 16],
    [w - 22, Math.max(m.dotY + 320, m.capTop - 130), -10],
    [w * 0.62, m.capTop - 32, 20],
    [w * 0.09, m.capTop + 98, 18],
    [w * 0.05, c1Y!, -18],
    [w * 0.94, c2Y!, 22],
    [w * 0.08, c3Y!, -18],
    [w * 0.24, c4Y!, 14],
    [m.weCenterX, m.weCenterY, -14],
  ];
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
 * LivingRibbon V3.2 — The Crimson Unfurl (Phases 01–08)
 *
 * ONE continuous closed glossy crimson-lacquer 3D mesh whose upper hemisphere IS
 * the exact Manifesto punctuation dot (.statement__dot). At scroll handoff (p = 0)
 * it is a pure sphere pixel-locked at canvasRect.top === 0 (fixed + band clip-path).
 * Scrolling unfurls it seamlessly from its exact bottom equator with C¹ tangent
 * lock (zero collar seam, zero mushroom cap, zero flat cut), sweeps clear of the
 * Manifesto links, bridges the White→Charcoal horizon behind "What we do.",
 * weaves behind Cards 01–03 aligned to their baked ribbons, and tucks behind
 * Card 04's liquid-silk crimson sphere before #work.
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
      const m = measureRibbonMetrics(band);
      const pts = buildRibbonPoints(m);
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

  // Primary Three.js Single-Spine Crimson Unfurl
  useEffect(() => {
    if (mode !== 'webgl') return;

    const root = rootRef.current;
    const canvas = canvasRef.current;
    const band = root?.closest('.living-ribbon-band') as HTMLElement | null;
    if (!root || !canvas || !band) return;

    let disposed = false;
    let rafId = 0;
    let cleanupFns: Array<() => void> = [];

    document.documentElement.setAttribute('data-ribbon-webgl', 'true');

    import('three')
      .then((THREE) => {
        if (disposed) return;

        const renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.06;
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        const scene = new THREE.Scene();

        // Phase 02: Procedural Studio Softbox IBL matching Cards 01–03 (10:30 top-left key,
        // warm creamy studio reflections, velvety deep crimson-burgundy lower bounce)
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x1e0305);

        const softboxGeo = new THREE.PlaneGeometry(1, 1);
        const addSoftbox = (
          hex: number,
          intensity: number,
          pos: [number, number, number],
          rot: [number, number, number],
          scale: [number, number]
        ) => {
          const mat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(hex).multiplyScalar(intensity),
            side: THREE.DoubleSide,
          });
          const panel = new THREE.Mesh(softboxGeo, mat);
          panel.position.set(pos[0], pos[1], pos[2]);
          panel.rotation.set(rot[0], rot[1], rot[2]);
          panel.scale.set(scale[0], scale[1], 1);
          envScene.add(panel);
          return mat;
        };

        const sbMats = [
          // Broad top-left creamy softbox (matches Cards 01–03 studio lamp!)
          addSoftbox(0xfff5ee, 2.35, [-4.5, 6.0, 4.5], [Math.PI / 3.0, Math.PI / 6.0, 0], [11, 7]),
          // Subtle soft front fill panel (broad smooth highlights, never pin-thin glare)
          addSoftbox(0xffeae4, 1.05, [0.5, 1.8, 7.5], [0, 0, 0], [12, 6]),
          // Warm right edge rim kicker
          addSoftbox(0xffd5cc, 1.25, [8.0, 1.5, 1.5], [0, -Math.PI / 2.2, 0], [6, 9]),
          // Narrow reflection card gives the turned lip a readable edge.
          addSoftbox(0xffffff, 1.35, [-6, 1, -2], [0, Math.PI / 2.5, 0], [0.75, 9]),
          // Rich crimson-burgundy bounce floor for authentic lacquered underside depth
          addSoftbox(0x7c080a, 1.65, [0, -6.5, 2.0], [-Math.PI / 2.1, 0, 0], [16, 12]),
        ];

        const envRT = pmrem.fromScene(envScene, 0.065);
        scene.environment = envRT.texture;
        softboxGeo.dispose();
        sbMats.forEach((m) => m.dispose());
        pmrem.dispose();

        // Balanced three-point studio ceramic lighting matched to top-left IBL
        const hemi = new THREE.HemisphereLight(0xfff5ef, 0x380306, 1.05);
        scene.add(hemi);

        const keyLight = new THREE.DirectionalLight(0xfff7f2, 2.05);
        keyLight.position.set(-360, 420, 620);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xff4e4e, 1.2);
        rimLight.position.set(440, 160, -240);
        scene.add(rimLight);

        const bounceLight = new THREE.DirectionalLight(0xffd8cf, 0.65);
        bounceLight.position.set(180, -280, 380);
        scene.add(bounceLight);

        // P03: Sculptural liquid-silk / glazed ceramic crimson (#c50e0d CliqOver signature red)
        const material = new THREE.MeshPhysicalMaterial({
          color: 0xc50e0d,
          emissive: 0x240204,
          emissiveIntensity: 0.34,
          roughness: 0.27,
          metalness: 0.09,
          clearcoat: 0.96,
          clearcoatRoughness: 0.17,
          sheen: 0.28,
          sheenRoughness: 0.34,
          sheenColor: new THREE.Color(0xff5a58),
          envMapIntensity: 1.05,
          side: THREE.FrontSide,
        });

        const fovDeg = 38;
        const camera = new THREE.PerspectiveCamera(fovDeg, 1, 10, 5000);
        let camZ = 1000;

        // Single watertight mesh topology:
        //   northPoleIdx                       = Top of punctuation dot
        //   0 .. HEAD_RINGS-1                  = Upper hemisphere ending at EXACT equator (phi = π/2)
        //   HEAD_RINGS .. TOTAL_RINGS-1        = Seamless C¹ continuation along spine curve
        //   southPoleIdx                       = Closed smoothly rounded leading tip
        const HEAD_RINGS = 16;
        const TAIL_RINGS = 200;
        const TOTAL_RINGS = HEAD_RINGS + TAIL_RINGS;
        const PROFILE_SEGS = 28;

        const vertexCount = 2 + TOTAL_RINGS * PROFILE_SEGS;
        const positions = new Float32Array(vertexCount * 3);
        const indices: number[] = [];

        const northPoleIdx = 0;
        const southPoleIdx = vertexCount - 1;
        const ringOffset = (r: number) => 1 + r * PROFILE_SEGS;

        // Verified outward-facing CCW triangle winding
        for (let j = 0; j < PROFILE_SEGS; j++) {
          const nextJ = (j + 1) % PROFILE_SEGS;
          indices.push(northPoleIdx, ringOffset(0) + j, ringOffset(0) + nextJ);
        }

        for (let r = 0; r < TOTAL_RINGS - 1; r++) {
          const r0 = ringOffset(r);
          const r1 = ringOffset(r + 1);
          for (let j = 0; j < PROFILE_SEGS; j++) {
            const nextJ = (j + 1) % PROFILE_SEGS;
            const a = r0 + j;
            const b = r0 + nextJ;
            const c = r1 + nextJ;
            const d = r1 + j;
            indices.push(a, d, b);
            indices.push(b, d, c);
          }
        }

        const lastRing = ringOffset(TOTAL_RINGS - 1);
        for (let j = 0; j < PROFILE_SEGS; j++) {
          const nextJ = (j + 1) % PROFILE_SEGS;
          indices.push(southPoleIdx, lastRing + nextJ, lastRing + j);
        }

        const geom = new THREE.BufferGeometry();
        const posAttr = new THREE.BufferAttribute(positions, 3);
        posAttr.setUsage(THREE.DynamicDrawUsage);
        geom.setAttribute('position', posAttr);
        geom.setIndex(indices);

        const ribbonMesh = new THREE.Mesh(geom, material);
        ribbonMesh.frustumCulled = false;
        ribbonMesh.visible = false;
        scene.add(ribbonMesh);

        // Precompute circle angles (zero trig allocation per frame)
        const cosTable = new Float32Array(PROFILE_SEGS);
        const sinTable = new Float32Array(PROFILE_SEGS);
        for (let j = 0; j < PROFILE_SEGS; j++) {
          const theta = (j / PROFILE_SEGS) * Math.PI * 2;
          cosTable[j] = Math.cos(theta);
          sinTable[j] = Math.sin(theta);
        }

        // Scratch vectors (zero GC per frame)
        const centerPt = new THREE.Vector3();
        const prevTangent = new THREE.Vector3();
        const tangent = new THREE.Vector3();
        const normal = new THREE.Vector3();
        const binormal = new THREE.Vector3();
        const axis = new THREE.Vector3();
        const quat = new THREE.Quaternion();
        const vtx = new THREE.Vector3();
        const dotCenterLocal = new THREE.Vector3();

        let bandMetrics: RibbonMetrics = measureRibbonMetrics(band);
        let curve: import('three').CatmullRomCurve3 | null = null;
        let curveLen = 1000;
        let halfW = 36;
        let halfT = 8.2;

        const setVertex = (idx: number, x: number, y: number, z: number) => {
          const o = idx * 3;
          positions[o] = x;
          positions[o + 1] = y;
          positions[o + 2] = z;
        };

        /**
         * Piecewise scroll-to-arc-length curve so every viewport feels art-directed:
         *  - scrollY = landing (630)      -> 0px (pure punctuation dot)
         *  - scrollY = landing+290 (920)  -> ~760px (gorgeous sweeping S-curve in Manifesto)
         *  - scrollY = capTop (1715)      -> bridges White->Charcoal behind "What we do."
         *  - scrollY = 3550..4444         -> weaves through Cards 01–03, tucks behind Card 04
         */
        const computeArcLengthTarget = (y: number): number => {
          const landing = bandMetrics.heroLandingY;
          if (y <= landing) return 0;

          const manifestoFullY = landing + 290;
          const capScrollY = bandMetrics.capTop;
          const handoffFullY = Math.max(capScrollY + 400, bandMetrics.fillStartScroll + 80);

          const manifestoArc = Math.min(
            curveLen * 0.2,
            bandMetrics.width >= 900 ? 740 : 420
          );
          const capArc = Math.min(curveLen * 0.3, manifestoArc + 380);

          if (y <= manifestoFullY) {
            const t = clamp((y - landing) / Math.max(120, manifestoFullY - landing), 0, 1);
            // Smooth S-curve peel: gentle release at the dot, graceful momentum across the upper arc
            return manifestoArc * (t * t * (2.35 - 1.35 * t));
          }

          if (y <= capScrollY) {
            const t = clamp((y - manifestoFullY) / Math.max(160, capScrollY - manifestoFullY), 0, 1);
            return lerp(manifestoArc, capArc, smoothstep(0, 1, t));
          }

          const t = clamp((y - capScrollY) / Math.max(500, handoffFullY - capScrollY), 0, 1);
          return lerp(capArc, curveLen, smoothstep(0, 1, t));
        };

        /**
         * Synchronized 0..1 transfer progress as the ribbon feeds its crimson material
         * directly behind the outlined "WE" in "Ideas WE made real." (exact WorkTitle sync).
         */
        const computeDrainProgress = (y: number): number => {
          const span = Math.max(120, bandMetrics.fillEndScroll - bandMetrics.fillStartScroll);
          return clamp((y - bandMetrics.fillStartScroll) / span, 0, 1);
        };

        /**
         * Updates the unified watertight 3D mesh for active arc length `activeLen`,
         * damped scroll velocity `vel`, and WE-transfer `drainT` (0 = full ribbon, 1 = absorbed).
         */
        const updateUnfurlMesh = (activeLen: number, vel: number, drainT: number) => {
          if (!curve) return;

          const dotR = bandMetrics.dotR;
          const dx = dotCenterLocal.x;
          const dy = dotCenterLocal.y;
          const dz = dotCenterLocal.z;

          const clampedDrain = clamp(drainT, 0, 1);
          // Smooth contraction: pull tail cleanly into WE without thin vertical remnants
          const drainTrim = clampedDrain * clampedDrain * (2.6 - 1.6 * clampedDrain);
          const drainWidthScale = Math.max(0.0, 1 - Math.pow(clampedDrain, 1.8) * 0.92);

          // Overall unfurl ratio in [0, 1] for subtle global transitions
          const unfurlT = clamp(activeLen / Math.max(1, curveLen), 0, 1);
          const beadCollapse = smoothstep(0.02, 0.25, clampedDrain);
          const rHead = dotR * (1 - 0.08 * smoothstep(0.06, 0.35, unfurlT)) * (1 - beadCollapse);
          const zHead = rHead * 0.96;

          // North pole (top of punctuation dot)
          setVertex(northPoleIdx, dx, dy + rHead, dz);

          // ── SECTION A: Exact Upper Hemisphere (phi: 0 -> π/2 EXACT equator!) ──
          // Shared coordinate frame with Section B: tangent=(0,-1,0), binormal=(1,0,0), normal=(0,0,1)
          // Result: ZERO seam, ZERO collar, ZERO mushroom cap!
          for (let i = 0; i < HEAD_RINGS; i++) {
            const u = (i + 1) / HEAD_RINGS;
            const phi = u * (Math.PI * 0.5);
            const sinP = Math.sin(phi);
            const cosP = Math.cos(phi);
            const rx = sinP * rHead;
            const rz = sinP * zHead;
            const cy = dy + cosP * rHead;
            const rBase = ringOffset(i);
            for (let j = 0; j < PROFILE_SEGS; j++) {
              const c = cosTable[j]!;
              const s = sinTable[j]!;
              setVertex(rBase + j, dx + c * rx, cy, dz - s * rz);
            }
          }

          // ── SECTION B: Seamless Equator-to-Tip Continuation ──
          if (activeLen <= 0.35) {
            // Pure punctuation dot: complete exact lower hemisphere!
            for (let i = 0; i < TAIL_RINGS; i++) {
              const u = (i + 1) / (TAIL_RINGS + 1);
              const phi = Math.PI * 0.5 + u * (Math.PI * 0.5);
              const sinP = Math.sin(phi);
              const cosP = Math.cos(phi);
              const rx = sinP * rHead;
              const rz = sinP * zHead;
              const cy = dy + cosP * rHead;
              const rBase = ringOffset(HEAD_RINGS + i);
              for (let j = 0; j < PROFILE_SEGS; j++) {
                const c = cosTable[j]!;
                const s = sinTable[j]!;
                setVertex(rBase + j, dx + c * rx, cy, dz - s * rz);
              }
            }
            setVertex(southPoleIdx, dx, dy - rHead, dz);
          } else {
            // Start with exact upper-hemisphere equator frame -> zero orientation discontinuity!
            prevTangent.set(0, -1, 0);
            binormal.set(1, 0, 0);
            normal.set(0, 0, 1);

            const globalOpen = smoothstep(0, 95, activeLen);
            const velClamped = clamp(vel, -1, 1);
            // When draining into WE, advance the visible start smoothly into the letterform
            const startLen = Math.min(activeLen * 0.996, drainTrim * activeLen);
            const visibleSpan = Math.max(1, activeLen - startLen);

            for (let i = 0; i < TAIL_RINGS; i++) {
              const u = (i + 1) / (TAIL_RINGS + 1);
              const d = startLen + u * visibleSpan;
              const tCurve = clamp(d / curveLen, 0.0001, 0.9999);

              curve.getPointAt(tCurve, centerPt);
              curve.getTangentAt(tCurve, tangent).normalize();

              // Keep very first few pixels smoothly locked vertically to (dx, dy, dz) equator
              if (i === 0) {
                tangent.set(0, -1, 0);
              }

              // Subtle scroll-velocity elastic inertia sway (strictly 0 when stopped!)
              const swayEnv = smoothstep(0.06, 0.35, u) * (1 - 0.3 * u);
              centerPt.x += velClamped * 14 * Math.sin(tCurve * 14) * swayEnv;
              centerPt.y += -velClamped * 11 * swayEnv;

              // Bishop parallel-transport frame update (zero twist flips)
              axis.crossVectors(prevTangent, tangent);
              if (axis.lengthSq() > 1e-8) {
                axis.normalize();
                const dotVal = clamp(prevTangent.dot(tangent), -1, 1);
                quat.setFromAxisAngle(axis, Math.acos(dotVal));
                normal.applyQuaternion(quat).normalize();
                binormal.crossVectors(tangent, normal).normalize();
              }
              prevTangent.copy(tangent);

              // Smooth C² liquid neck -> wide beveled crimson-lacquer ribbon:
              //  - d = 0: rx = rHead, rz = zHead (exact equator match!)
              //  - d ≈ 26px: gentle supple liquid neck (0.80 * rHead — graceful, NEVER pinched!)
              //  - d = 40..220px: widens cleanly into thick beveled ribbon matching Cards 01–03
              const neckDip = 1 - 0.22 * globalOpen * Math.exp(-Math.pow((d - 24) / 24, 2));
              const openT = smoothstep(20, 210, d) * globalOpen;

              // Consistent sculptural width along the entire approach; only soften final 10% inside WE
              const endTaper =
                tCurve > 0.9 ? Math.max(0.36, 1 - ((tCurve - 0.9) / 0.1) * 0.64) : 1;

              // Smoothly closed rounded teardrop leading tip (NEVER flat-cut!)
              const tipZone = clamp(42 / Math.max(120, activeLen), 0.045, 0.22);
              const tipFactor =
                u > 1 - tipZone
                  ? Math.sqrt(Math.max(0.001, 1 - Math.pow((u - (1 - tipZone)) / tipZone, 2)))
                  : 1;

              const rx = lerp(rHead * neckDip, halfW * endTaper, openT) * tipFactor * drainWidthScale;
              const rz = lerp(zHead * neckDip, halfT * (0.78 + 0.22 * endTaper), openT) * tipFactor * drainWidthScale;

              // Superellipse cross-section morph: circle (1.0) -> thick beveled ribbon (0.44, 0.72)
              const powX = lerp(1.0, 0.44, openT);
              const powY = lerp(1.0, 0.72, openT);

              // Progressive sculptural torsion (zero at equator/neck, lush twist downstream)
              const twist =
                openT *
                (Math.sin(tCurve * Math.PI * 2.15) * 0.68 + tCurve * Math.PI * 1.55
                  + vel * 0.36 * Math.sin(u * Math.PI));
              const ct = Math.cos(twist);
              const st = Math.sin(twist);

              const rBase = ringOffset(HEAD_RINGS + i);
              for (let j = 0; j < PROFILE_SEGS; j++) {
                const c = cosTable[j]!;
                const s = sinTable[j]!;

                const pu = Math.sign(c) * Math.pow(Math.abs(c), powX) * rx;
                // A shallow transverse curl catches the strip light as the free end unfurls.
                const curl = rx * 0.16 * openT * c * c * Math.sin(twist);
                const pv = Math.sign(-s) * Math.pow(Math.abs(s), powY) * rz + curl;

                const ru = pu * ct - pv * st;
                const rv = pu * st + pv * ct;

                vtx
                  .copy(centerPt)
                  .addScaledVector(binormal, ru)
                  .addScaledVector(normal, rv);
                setVertex(rBase + j, vtx.x, vtx.y, vtx.z);
              }
            }

            // Close South Pole smoothly at leading tip
            const tTip = clamp(activeLen / curveLen, 0.0002, 1.0);
            curve.getPointAt(tTip, centerPt);
            setVertex(southPoleIdx, centerPt.x, centerPt.y, centerPt.z);
          }

          posAttr.needsUpdate = true;
          geom.computeVertexNormals();
        };

        let isNearViewport = true;
        let targetArcLen = 0;
        let currentArcLen = 0;
        let targetDrain = 0;
        let currentDrain = 0;
        let lastTargetArc = 0;
        let targetVel = 0;
        let smoothVel = 0;
        let pointerX = 0;
        let pointerY = 0;
        let smoothPtrX = 0;
        let smoothPtrY = 0;
        let lastBandTop = 0;
        let lastRenderedArc = -1;
        let lastRenderedVel = 999;
        let lastRenderedDrain = -1;
        let lastOwner: 'hero' | 'webgl' = 'hero';

        const isPastHandoff = (y: number) => y > bandMetrics.fillEndScroll + 16;

        const setOwner = (nextOwner: 'hero' | 'webgl') => {
          if (lastOwner === nextOwner) return;
          lastOwner = nextOwner;
          if (nextOwner === 'webgl') {
            document.documentElement.setAttribute('data-ribbon-owner', 'webgl');
            ribbonMesh.visible = true;
          } else {
            document.documentElement.removeAttribute('data-ribbon-owner');
            ribbonMesh.visible = false;
          }
        };

        const rebuild = () => {
          bandMetrics = measureRibbonMetrics(band);
          renderer.setSize(bandMetrics.width, bandMetrics.height, false);
          camera.aspect = bandMetrics.width / bandMetrics.height;
          camZ = (bandMetrics.height / 2) / Math.tan(THREE.MathUtils.degToRad(fovDeg / 2));
          camera.far = Math.max(5000, camZ * 4);
          camera.position.set(0, -bandMetrics.height / 2, camZ);
          camera.updateProjectionMatrix();

          const rawPts = buildRibbonPoints(bandMetrics);
          const worldPts = rawPts.map(
            ([px, py, pz]) => new THREE.Vector3(px - bandMetrics.width / 2, -py, pz)
          );
          dotCenterLocal.copy(worldPts[0]!);
          curve = new THREE.CatmullRomCurve3(worldPts, false, 'centripetal', 0.48);
          curveLen = curve.getLength();

          // Thick sculptural ribbon proportions echoing Cards 01–03
          halfW = Math.max(20, Math.min(bandMetrics.width * 0.032, 42));
          halfT = halfW * 0.22;

          const y = window.scrollY;
          const nextOwner: 'hero' | 'webgl' = y >= bandMetrics.heroLandingY - 1.5 ? 'webgl' : 'hero';
          setOwner(nextOwner);

          const arc = computeArcLengthTarget(y);
          const drain = computeDrainProgress(y);
          targetArcLen = arc;
          currentArcLen = arc;
          targetDrain = drain;
          currentDrain = drain;
          lastTargetArc = arc;
          lastRenderedArc = -1;
          lastRenderedDrain = -1;
          syncDrawAndCamera();
        };

        const syncDrawAndCamera = () => {
          const y = window.scrollY;
          // Once WE is solid crimson, completely hide ribbon and skip WebGL draw calls!
          if (isPastHandoff(y) || currentDrain >= 0.994) {
            ribbonMesh.visible = false;
            canvas.style.visibility = 'hidden';
            return;
          }
          canvas.style.visibility = 'visible';
          ribbonMesh.visible = lastOwner === 'webgl';

          const bandRect = band.getBoundingClientRect();
          lastBandTop = bandRect.top;

          // Clip fixed viewport canvas cleanly to band top and bottom (includes #work headline entry)
          const topClip = Math.max(0, Math.round(bandRect.top));
          const botClip = Math.max(0, Math.round(window.innerHeight - bandRect.bottom));
          canvas.style.clipPath =
            topClip > 0 || botClip > 0 ? `inset(${topClip}px 0px ${botClip}px 0px)` : 'none';

          const scrollInBand = -lastBandTop;
          const camY = -(scrollInBand + bandMetrics.height / 2);

          // Attenuate pointer camera drift near p=0 so the bead stays 0.0px pixel-locked at handoff
          const driftWeight = smoothstep(40, 260, currentArcLen) * (1 - currentDrain);
          camera.position.x = smoothPtrX * 16 * driftWeight;
          camera.position.y = camY - smoothPtrY * 9 * driftWeight;
          camera.lookAt(0, camY, 0);

          keyLight.position.y = camY + 420 + smoothPtrY * 110;
          keyLight.position.x = -360 + smoothPtrX * 200;

          if (
            Math.abs(currentArcLen - lastRenderedArc) > 0.25 ||
            Math.abs(smoothVel - lastRenderedVel) > 0.004 ||
            Math.abs(currentDrain - lastRenderedDrain) > 0.001
          ) {
            updateUnfurlMesh(currentArcLen, smoothVel, currentDrain);
            lastRenderedArc = currentArcLen;
            lastRenderedVel = smoothVel;
            lastRenderedDrain = currentDrain;
          }

          renderer.render(scene, camera);
        };

        let needsRender = true;

        const renderLoop = () => {
          rafId = 0;
          if (disposed || !isNearViewport) return;

          const y = window.scrollY;
          const nextOwner: 'hero' | 'webgl' = y >= bandMetrics.heroLandingY - 1.5 ? 'webgl' : 'hero';
          setOwner(nextOwner);

          targetArcLen = computeArcLengthTarget(y);
          targetDrain = computeDrainProgress(y);

          // Suspend WebGL loop completely once transferred into WE (zero GPU cost downstream)
          if (isPastHandoff(y) && currentDrain >= 0.994) {
            ribbonMesh.visible = false;
            canvas.style.visibility = 'hidden';
            return;
          }

          const dArc = targetArcLen - lastTargetArc;
          if (Math.abs(dArc) > 0.1) {
            targetVel = clamp(dArc / 120, -1, 1);
            lastTargetArc = targetArcLen;
          } else {
            targetVel *= 0.85;
            if (Math.abs(targetVel) < 0.002) targetVel = 0;
          }

          const dp = targetArcLen - currentArcLen;
          const dd = targetDrain - currentDrain;
          const dv = targetVel - smoothVel;
          const dpx = pointerX - smoothPtrX;
          const dpy = pointerY - smoothPtrY;
          const bandTopNow = band.getBoundingClientRect().top;
          const dScroll = bandTopNow - lastBandTop;

          if (
            needsRender ||
            Math.abs(dp) > 0.3 ||
            Math.abs(dd) > 0.001 ||
            Math.abs(dv) > 0.003 ||
            Math.abs(smoothVel) > 0.003 ||
            Math.abs(dpx) > 0.002 ||
            Math.abs(dpy) > 0.002 ||
            Math.abs(dScroll) > 0.2
          ) {
            // Exact snap to 0 at landing & 1 at WE handoff for crisp reversible fidelity
            currentArcLen =
              targetArcLen <= 0.3 && Math.abs(dp) < 18 ? 0 : currentArcLen + dp * 0.22;
            currentDrain =
              targetDrain >= 0.995 && Math.abs(dd) < 0.04
                ? 1
                : targetDrain <= 0.002 && Math.abs(dd) < 0.04
                ? 0
                : currentDrain + dd * 0.26;
            smoothVel += dv * 0.14;
            if (Math.abs(smoothVel) < 0.002 && targetVel === 0) smoothVel = 0;
            smoothPtrX += dpx * 0.08;
            smoothPtrY += dpy * 0.08;
            needsRender = false;
            syncDrawAndCamera();
          }

          if (
            Math.abs(targetArcLen - currentArcLen) > 0.3 ||
            Math.abs(targetDrain - currentDrain) > 0.001 ||
            Math.abs(smoothVel) > 0.003 ||
            Math.abs(pointerX - smoothPtrX) > 0.002 ||
            Math.abs(pointerY - smoothPtrY) > 0.002
          ) {
            rafId = requestAnimationFrame(renderLoop);
          }
        };

        const scheduleRender = () => {
          needsRender = true;
          if (!rafId && isNearViewport && !disposed) {
            rafId = requestAnimationFrame(renderLoop);
          }
        };

        const onScroll = () => scheduleRender();
        const onResize = () => {
          rebuild();
          scheduleRender();
        };
        const onPointerMove = (e: PointerEvent) => {
          if (!isNearViewport) return;
          pointerX = (e.clientX / window.innerWidth) * 2 - 1;
          pointerY = (e.clientY / window.innerHeight) * 2 - 1;
          scheduleRender();
        };

        const observer = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            isNearViewport = Boolean(entry?.isIntersecting);
            if (isNearViewport) scheduleRender();
          },
          { rootMargin: '700px 0px' }
        );
        observer.observe(band);

        const st = ScrollTrigger.create({
          trigger: band,
          start: 'top bottom',
          end: 'bottom bottom',
          onRefresh: () => {
            rebuild();
            scheduleRender();
          },
        });

        rebuild();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize, { passive: true });
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        scheduleRender();

        cleanupFns = [
          () => st.kill(),
          () => observer.disconnect(),
          () => window.removeEventListener('scroll', onScroll),
          () => window.removeEventListener('resize', onResize),
          () => window.removeEventListener('pointermove', onPointerMove),
          () => {
            if (rafId) cancelAnimationFrame(rafId);
            geom.dispose();
            material.dispose();
            envRT.dispose();
            renderer.dispose();
          },
        ];
      })
      .catch(() => {
        if (!disposed) {
          document.documentElement.removeAttribute('data-ribbon-webgl');
          document.documentElement.removeAttribute('data-ribbon-owner');
          setMode('svg');
        }
      });

    return () => {
      disposed = true;
      document.documentElement.removeAttribute('data-ribbon-webgl');
      document.documentElement.removeAttribute('data-ribbon-owner');
      cleanupFns.forEach((fn) => fn());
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
