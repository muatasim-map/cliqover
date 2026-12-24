import type { ShaderMaterial, Texture, WebGLRenderer } from 'three';
import { GLYPHS, buildGlyphField, type FontMetrics, type GlyphField } from './glyph-field';
import { FRAGMENT, VERTEX } from './sculpture-shader';

/** One of the four letter planes: the face shown at rest, and the one it turns into. */
export interface SculptureSlot {
  x: number;
  turn: number;
  depth: number;
  from: string;
  fromEm: number;
  into: string;
  intoEm: number;
}

export interface SculptureFrame {
  x: number;
  y: number;
  r: number;
  spin: number;
  zoom: number;
  fx: number;
  grav: number;
  bond: number;
  wick: number;
  wobX: number;
  wobY: number;
  anchorX: number;
  anchorY: number;
  /** Half width of the strand in px, and how far it has necked. */
  strand: number;
  pinch: number;
  sag: number;
  base: number;
  slots: SculptureSlot[];
}

export interface SculptureSize {
  w: number;
  h: number;
  em: number;
  base: number;
  restR: number;
  maxDpr: number;
}

export interface Sculpture {
  resize(size: SculptureSize): void;
  paint(frame: SculptureFrame): void;
  readonly broken: boolean;
  release(): void;
}

type Three = typeof import('three');

// Every sculpture on the page draws the same letters, so the distance fields are built once.
const fields = new Map<string, Promise<GlyphField | null>>();
const sharedField = (style: CSSStyleDeclaration, metrics: FontMetrics, THREE: Three) => {
  const key = `${style.fontWeight} ${style.fontFamily}`;
  let field = fields.get(key);
  if (!field) {
    field = buildGlyphField(style, metrics, THREE.DataUtils.toHalfFloat, () => false);
    fields.set(key, field);
  }
  return field;
};

/** The crimson silk of the hero sphere as a texture, shared by every liquid on the page. */
export function silkTexture(THREE: Three, img: HTMLImageElement): Texture {
  const map = new THREE.Texture(img);
  map.flipY = false;
  map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

/** A single full-canvas quad with the given material. */
export function quadScene(THREE: Three, material: ShaderMaterial) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  return { scene, camera: new THREE.Camera(), geometry: quad.geometry };
}

/** Rotation and zoom of a turning sphere photo, read from its running CSS animation. */
export function readSpin(img: HTMLImageElement) {
  const cs = getComputedStyle(img);
  const matrix = cs.transform === 'none' ? null : new DOMMatrixReadOnly(cs.transform);
  return { spin: matrix ? Math.atan2(matrix.b, matrix.a) : 0, zoom: parseFloat(cs.scale) || 1 };
}

const index = (ch: string) => GLYPHS.indexOf(ch as (typeof GLYPHS)[number]);

/** Sphere and lettering as one liquid body on a canvas. Null when WebGL 2 is not available. */
export async function createSculpture(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  style: CSSStyleDeclaration,
  metrics: FontMetrics,
  cancelled: () => boolean,
  onLost: () => void
): Promise<Sculpture | null> {
  const THREE = await import('three');
  if (cancelled()) return null;
  const field = await sharedField(style, metrics, THREE);
  if (!field || cancelled()) return null;

  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
  if (!context) return null;
  let renderer: WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context, antialias: false, depth: false });
  } catch {
    return null;
  }
  const fieldMap = new THREE.DataTexture(field.data, field.width, field.height, THREE.RedFormat, THREE.HalfFloatType);
  fieldMap.minFilter = fieldMap.magFilter = THREE.LinearFilter;
  fieldMap.unpackAlignment = 1;
  fieldMap.needsUpdate = true;
  const silkMap = silkTexture(THREE, img);

  const v4 = () => [0, 1, 2, 3].map(() => new THREE.Vector4());
  const u = {
    uRes: { value: new THREE.Vector2(1, 1) },
    uDpr: { value: 1 },
    uField: { value: fieldMap },
    uSilk: { value: silkMap },
    uSphere: { value: new THREE.Vector3() },
    uSpin: { value: new THREE.Vector2(0, 1.05) },
    uRestR: { value: 1 },
    uFocal: { value: 1000 },
    uCam: { value: new THREE.Vector2() },
    uSlot: { value: v4() },
    uFaceA: { value: v4() },
    uFaceB: { value: v4() },
    uEm: { value: 1 },
    uFx: { value: 0 },
    uGrav: { value: 0 },
    uBond: { value: 0 },
    uWob: { value: new THREE.Vector2() },
    uStrand: { value: new THREE.Vector4() },
    uSag: { value: 0 },
    uWick: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: u, depthTest: false, depthWrite: false,
  });
  const { scene, camera, geometry } = quadScene(THREE, material);
  let broken = false;
  renderer.debug.onShaderError = (gl, program, _vertex, fragment) => {
    broken = true;
    console.error('[sculpture] shader failed', gl.getProgramInfoLog(program), gl.getShaderInfoLog(fragment));
  };

  const lost = (event: Event) => {
    event.preventDefault();
    onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);

  return {
    get broken() {
      return broken;
    },
    resize({ w, h, em, base, restR, maxDpr }) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      renderer.setSize(w, h, false);
      u.uDpr.value = canvas.height / h;
      u.uRes.value.set(w, h);
      u.uFocal.value = em * 3;
      u.uCam.value.set(w / 2, base - em * 0.35);
      u.uEm.value = em;
      u.uRestR.value = restR;
    },
    paint(f) {
      u.uSpin.value.set(f.spin, f.zoom);
      u.uSphere.value.set(f.x, f.y, f.r);
      u.uFx.value = f.fx;
      u.uGrav.value = f.grav;
      u.uBond.value = f.bond;
      u.uWick.value = f.wick;
      u.uWob.value.set(f.wobX, f.wobY);
      u.uStrand.value.set(f.anchorX, f.anchorY, f.strand, f.pinch);
      u.uSag.value = f.sag;
      f.slots.forEach((slot, i) => {
        u.uSlot.value[i]!.set(slot.x, (slot.turn * Math.PI) / 2, slot.depth, 0);
        u.uFaceA.value[i]!.set(index(slot.from), slot.fromEm, f.base, 1);
        u.uFaceB.value[i]!.set(slot.into ? index(slot.into) : 0, slot.intoEm, f.base, slot.into ? 1 : 0);
      });
      renderer.render(scene, camera);
    },
    release() {
      canvas.removeEventListener('webglcontextlost', lost);
      geometry.dispose();
      material.dispose();
      fieldMap.dispose();
      silkMap.dispose();
      renderer.dispose();
    },
  };
}
