// Turns the live webfont into signed distance fields, one cell per letter, so the shader draws the very same
// glyphs as the DOM headline. Work is sliced per letter to stay out of the way of the main thread.

export const GLYPHS = ['C', 'l', 'i', 'q', 'v', 'e', 'r', 'O'] as const;

/** Cell geometry, in em. The glyph's ink is centred horizontally; the baseline sits at CELL_BASE from the top. */
export const CELL_W = 1.04;
export const CELL_H = 1.32;
export const CELL_BASE = 0.94;

const TEX_EM = 288;
const INF = 1e20;

export interface GlyphMetric {
  /** Ink edges relative to the glyph origin, ascent above the baseline and advance, all in em. */
  left: number;
  right: number;
  ascent: number;
  descent: number;
  advance: number;
}

export interface FontMetrics {
  glyphs: Record<string, GlyphMetric>;
  fontAscent: number;
  fontDescent: number;
}

function fontString(style: CSSStyleDeclaration, size: number) {
  return `${style.fontWeight} ${size}px ${style.fontFamily}`;
}

export function measureFont(style: CSSStyleDeclaration): FontMetrics | null {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  const size = 1000;
  ctx.font = fontString(style, size);
  const glyphs: Record<string, GlyphMetric> = {};
  let fontAscent = 0;
  let fontDescent = 0;
  for (const ch of GLYPHS) {
    const m = ctx.measureText(ch);
    glyphs[ch] = {
      left: -m.actualBoundingBoxLeft / size,
      right: m.actualBoundingBoxRight / size,
      ascent: m.actualBoundingBoxAscent / size,
      descent: m.actualBoundingBoxDescent / size,
      advance: m.width / size,
    };
    fontAscent = m.fontBoundingBoxAscent / size;
    fontDescent = m.fontBoundingBoxDescent / size;
  }
  return { glyphs, fontAscent, fontDescent };
}

// Felzenszwalb & Huttenlocher squared distance transform, one row or column at a time.
function transform1d(grid: Float64Array, offset: number, stride: number, length: number, f: Float64Array, v: Uint16Array, z: Float64Array) {
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  f[0] = grid[offset]!;
  for (let q = 1, k = 0; q < length; q++) {
    f[q] = grid[offset + q * stride]!;
    const q2 = q * q;
    let s = 0;
    do {
      const r = v[k]!;
      s = (f[q]! - f[r]! + q2 - r * r) / (q - r) / 2;
    } while (s <= z[k]! && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  for (let q = 0, k = 0; q < length; q++) {
    while (z[k + 1]! < q) k++;
    const r = v[k]!;
    grid[offset + q * stride] = f[r]! + (q - r) * (q - r);
  }
}

function transform2d(grid: Float64Array, w: number, h: number) {
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const v = new Uint16Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) transform1d(grid, x, w, h, f, v, z);
  for (let y = 0; y < h; y++) transform1d(grid, y * w, 1, w, f, v, z);
}

const idle = () =>
  new Promise<void>((resolve) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 160 });
    else setTimeout(resolve, 16);
  });

export interface GlyphField {
  data: Uint16Array;
  width: number;
  height: number;
}

/** Half-float atlas of signed distances in em (negative inside the letter). */
export async function buildGlyphField(
  style: CSSStyleDeclaration,
  metrics: FontMetrics,
  toHalf: (value: number) => number,
  cancelled: () => boolean
): Promise<GlyphField | null> {
  const cw = Math.round(CELL_W * TEX_EM);
  const ch = Math.round(CELL_H * TEX_EM);
  const width = cw * GLYPHS.length;
  const data = new Uint16Array(width * ch);
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const font = fontString(style, TEX_EM);

  for (let g = 0; g < GLYPHS.length; g++) {
    await idle();
    if (cancelled()) return null;
    const glyph = GLYPHS[g]!;
    const m = metrics.glyphs[glyph]!;
    ctx.clearRect(0, 0, cw, ch);
    ctx.font = font;
    ctx.fillStyle = '#fff';
    ctx.fillText(glyph, cw / 2 - ((m.left + m.right) / 2) * TEX_EM, CELL_BASE * TEX_EM);
    const alpha = ctx.getImageData(0, 0, cw, ch).data;
    const outer = new Float64Array(cw * ch);
    const inner = new Float64Array(cw * ch);
    for (let i = 0; i < outer.length; i++) {
      const a = alpha[i * 4 + 3]! / 255;
      if (a === 1) {
        outer[i] = 0;
        inner[i] = INF;
      } else if (a === 0) {
        outer[i] = INF;
        inner[i] = 0;
      } else {
        const d = 0.5 - a;
        outer[i] = d > 0 ? d * d : 0;
        inner[i] = d < 0 ? d * d : 0;
      }
    }
    transform2d(outer, cw, ch);
    transform2d(inner, cw, ch);
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const i = y * cw + x;
        data[y * width + g * cw + x] = toHalf((Math.sqrt(outer[i]!) - Math.sqrt(inner[i]!)) / TEX_EM);
      }
    }
  }
  return { data, width, height: ch };
}
