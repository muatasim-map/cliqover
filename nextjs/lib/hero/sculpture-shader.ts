import { CELL_BASE, CELL_H, CELL_W, GLYPHS } from './glyph-field';

const f = (n: number) => n.toFixed(6);

export const VERTEX = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// The liquid itself: surface tension, the silk photo and its sheen. Needs uSilk and uSpin.
export const LIQUID = /* glsl */ `
// x: blended distance, y: weight of a (1 where a is the nearer surface)
vec2 smin(float a, float b, float k) {
  k = max(k, 0.001);
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return vec2(mix(b, a, h) - k * h * (1.0 - h), h);
}

vec3 softLight(vec3 b, vec3 s) {
  vec3 d = mix(sqrt(b), ((16.0 * b - 12.0) * b + 4.0) * b, step(b, vec3(0.25)));
  return mix(b - (1.0 - 2.0 * s) * b * (1.0 - b), b + (2.0 * s - 1.0) * (d - b), step(0.5, s));
}

vec3 silk(vec2 v, float dist, float r) {
  // Past the rim the photo is stretched outward, so the folds keep running into the strand.
  float reach = dist < r ? dist : r + (dist - r) * 0.42;
  v *= reach / max(dist, 0.001);
  float s = sin(-uSpin.x), c = cos(uSpin.x);
  v = vec2(v.x * c - v.y * s, v.x * s + v.y * c);
  return texture2D(uSilk, 0.5 + v / (2.0 * r * uSpin.y)).rgb;
}

vec3 sheen(vec3 col, vec2 v, float r) {
  vec2 q = v / (2.0 * r) + 0.5;
  float low = length(q - vec2(0.72, 0.82)) / 1.09;
  col = mix(col, softLight(col, vec3(0.094, 0.008, 0.016)), 0.42 * (1.0 - smoothstep(0.0, 0.52, low)));
  float top = length(q - vec2(0.5, 0.38)) / 0.80;
  vec4 hi = top < 0.28 ? mix(vec4(1.0, 0.91, 0.88, 0.24), vec4(1.0, 0.36, 0.36, 0.08), top / 0.28)
                       : mix(vec4(1.0, 0.36, 0.36, 0.08), vec4(1.0, 0.36, 0.36, 0.0), clamp((top - 0.28) / 0.28, 0.0, 1.0));
  return mix(col, softLight(col, hi.rgb), hi.a);
}
`;

// One flat pass. Letters are planes in a shared perspective, the sphere is the hero photo with its sheen, and the
// liquid is the smooth union of the two distance fields, so the q and the sphere are literally one shape.
// Units are CSS pixels, y down, relative to the pinned stage.
export const FRAGMENT = /* glsl */ `
precision highp float;
precision highp sampler2D;

uniform vec2 uRes;
uniform float uDpr;
uniform sampler2D uField;
uniform sampler2D uSilk;
uniform vec3 uSphere;      // x, y, radius
uniform vec2 uSpin;        // rotation of the photo, zoom of the photo
uniform float uRestR;      // resting radius, for the shadow
uniform float uFocal;
uniform vec2 uCam;
uniform vec4 uSlot[4];     // centre x, turn (radians, 0..PI/2), half depth, unused
uniform vec4 uFaceA[4];    // glyph index, em, baseline y, visible
uniform vec4 uFaceB[4];
uniform float uEm;
uniform float uFx;         // physical response as a whole (0 = plain headline)
uniform float uGrav;
uniform float uBond;
uniform vec2 uWob;
uniform vec4 uStrand;      // anchor x, anchor y, half width, pinch
uniform float uSag;
uniform float uWick;

const vec3 INK = vec3(0.0510, 0.0471, 0.0667);
const float CW = ${f(CELL_W)};
const float CH = ${f(CELL_H)};
const float CB = ${f(CELL_BASE)};
const float CELLS = ${f(GLYPHS.length)};

float face(vec4 g, float cx, float depth, float a, vec2 p) {
  if (g.w < 0.5) return 1e4;
  float s = sin(a), c = cos(a);
  if (c < 0.02) return 1e4;
  vec3 dir = vec3(p - uCam, -uFocal);
  float denom = dir.x * s + dir.z * c;
  if (denom > -0.02 * uFocal) return 1e4;
  vec3 oa = vec3(uCam.x - cx, 0.0, uFocal + depth);
  float t = (depth - (oa.x * s + oa.z * c)) / denom;
  if (t < 0.0) return 1e4;
  float u = (oa.x + t * dir.x) * c - (oa.z + t * dir.z) * s;
  float y = uCam.y + t * dir.y - g.z;
  vec2 q = vec2(u / g.y + CW * 0.5, y / g.y + CB);
  vec2 qc = clamp(q, vec2(0.012), vec2(CW, CH) - 0.012);
  float d = texture2D(uField, vec2((g.x + qc.x / CW) / CELLS, qc.y / CH)).r + length(q - qc);
  return d * g.y * mix(c, 1.0, 0.12);
}

// Where two planes overlap, the one facing the viewer wins, so an edge-on letter never scars its neighbour.
vec2 nearer(vec2 a, vec2 b) {
  if (a.x < 0.0 && b.x < 0.0) return b.y > a.y ? b : a;
  return b.x < a.x ? b : a;
}

// Nearest letter: distance in px, and how much light its plane catches.
vec2 letters(vec2 p) {
  vec2 res = vec2(1e4, 1.0);
  for (int i = 0; i < 4; i++) {
    vec4 s = uSlot[i];
    float dA = s.y < 1.55 ? face(uFaceA[i], s.x, s.z, -s.y, p) : 1e4;
    float dB = s.y > 0.02 ? face(uFaceB[i], s.x, s.z, 1.5707963 - s.y, p) : 1e4;
    res = nearer(res, vec2(dA, mix(0.06, 1.0, pow(max(cos(s.y), 0.0), 1.2))));
    res = nearer(res, vec2(dB, mix(0.06, 1.0, pow(max(sin(s.y), 0.0), 1.2))));
  }
  return res;
}

${LIQUID}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  float px = 1.0 / uDpr;
  float r = uSphere.z;
  vec2 v = p - uSphere.xy;
  float dist = length(v);
  vec2 n = v / max(dist, 0.001);
  float dS = dist - r;
  float rho = dist / r;

  // --- Gravitational field: space near the surface is drawn towards it, fading out within a third of an em.
  float well = exp(-max(dS, 0.0) / (uEm * 0.30));
  float swirl = exp(-max(dS, 0.0) / (uEm * 0.42));
  vec2 lp = p + n * uGrav * uEm * 0.115 * well - uWob * swirl;
  float mirror = smoothstep(0.77, 0.93, rho);
  bool eclipsed = dS < -1.5 * px;
  if (eclipsed) {
    // Over the lettering the sphere acts as a lens in the middle and as a curved mirror at its rim.
    vec2 lens = uSphere.xy + v * (1.0 - 0.20 * (1.0 - rho * rho));
    vec2 refl = uSphere.xy + n * (r + (r - dist) * 2.1);
    lp = rho > 0.76 ? refl : lens;
  }
  vec2 L = letters(lp);

  // --- Liquid: sphere plus the strand drawn out of the q.
  float dT = 1e4;
  float along = 1.0;
  vec2 nT = n;
  float drawn = 0.0; // 0 while the strand is a mere bridge, 1 once it is long enough to read as one
  if (uStrand.z > 0.4) {
    vec2 a = uStrand.xy;
    vec2 b = uSphere.xy + normalize(a - uSphere.xy) * r * 0.93;
    vec2 ba = b - a;
    float t = clamp(dot(p - a, ba) / max(dot(ba, ba), 1.0), 0.0, 1.0);
    float belly = 4.0 * t * (1.0 - t);
    vec2 axis = a + ba * t + vec2(0.0, uSag * belly);
    drawn = smoothstep(1.5, 4.5, length(ba) / uStrand.z);
    float flare = pow(abs(2.0 * t - 1.0), 5.0) * clamp(1.6 - uStrand.w, 0.0, 1.0);
    float w = uStrand.z * (1.0 - uStrand.w * belly + 0.55 * flare * mix(0.15, 1.3, t));
    vec2 off = p - axis;
    dT = length(off) - w;
    nT = off / max(length(off), 0.001);
    along = t;
  }
  vec2 liquid = smin(dS, dT, min(uEm * 0.16, uStrand.z * 1.7));
  vec2 body = smin(L.x, liquid.x, uBond * uEm * 0.13);
  float d = eclipsed ? min(liquid.x, dS) : body.x;
  float cover = clamp(0.5 - d / px, 0.0, 1.0);
  if (cover <= 0.0) { gl_FragColor = vec4(INK, 1.0); return; }

  // --- White lettering, lit by the same key light as the sphere.
  float scale = r / uRestR;
  vec2 fall = v - vec2(0.0, 28.0) * scale;
  float ambient = 0.55 * (0.5 - 0.5 * tanh((length(fall) - r) / (46.0 * scale)));
  vec2 near = v - vec2(0.05, 0.10) * r;
  float contact = 0.62 * uFx * exp(-max(length(near) - r, 0.0) / (uEm * 0.085));
  vec3 white = vec3(L.y) * (1.0 - ambient) * (1.0 - contact);
  float bounce = uFx * 0.85 * exp(-max(dS, 0.0) / (uEm * 0.08));
  white = mix(white, white * vec3(1.0, 0.30, 0.28) + vec3(0.10, 0.0, 0.0) * bounce, bounce);

  // --- Crimson material.
  vec3 red = silk(v, dist, r);
  vec2 sv = v * min(1.0, r / max(dist, 0.001));
  red = sheen(red, sv, r);
  // The strand only has a surface of its own along its span; at both roots it takes on the body it grows from.
  float span = smoothstep(0.10, 0.42, along) * (1.0 - smoothstep(0.70, 0.95, along));
  float own = (1.0 - liquid.y) * span * drawn;
  vec2 N = normalize(mix(n, nT, own) + 0.0001);
  float inside = max(-min(liquid.x, dS), 0.0);
  float lit = dot(N, vec2(-0.55, -0.835));
  // Where a letter is fused to the sphere there is no edge to light.
  float fused = uFx * uBond * (1.0 - smoothstep(-uEm * 0.02, uEm * 0.06, L.x)) * exp(-abs(dS) / (uEm * 0.07));
  float edge = (1.0 - 0.85 * fused) * mix(1.0, 0.25 + 0.75 * span, 1.0 - liquid.y);
  float rim = edge * exp(-inside / (0.045 * r));
  float bevel = edge * exp(-inside / (0.13 * r));
  red *= 1.0 - max(-lit, 0.0) * bevel * mix(0.30, 0.62, uFx);
  red += vec3(1.0, 0.72, 0.68) * max(lit, 0.0) * rim * mix(0.05, 0.26, uFx);
  // A tight highlight down the strand, the same glint the folds carry.
  float tube = own * uFx;
  float glint = smoothstep(0.72, 0.98, lit) * smoothstep(0.0, uStrand.z * 0.45 + 0.01, inside);
  red += vec3(1.0, 0.62, 0.60) * glint * tube * 0.55;

  if (eclipsed && uFx > 0.0) {
    float hit = clamp(0.5 - L.x / 1.4, 0.0, 1.0);
    // Rim: the white letter mirrored in the lacquer. Centre: only its contour survives the eclipse.
    float fres = mirror * smoothstep(1.0, 0.95, rho) * (0.30 + 0.50 * pow(rho, 8.0));
    red += vec3(1.0, 0.80, 0.78) * hit * L.y * fres * uFx * 0.50;
    float line = 1.0 - smoothstep(0.45, 1.35, abs(L.x));
    float glow = exp(-abs(L.x) / (uEm * 0.022));
    float keep = 1.0 - smoothstep(0.56, 0.74, rho);
    red += (vec3(1.0, 0.90, 0.88) * line * 0.62 + vec3(1.0, 0.35, 0.33) * glow * 0.10) * keep * L.y * uFx;
  }

  // --- Where white becomes crimson.
  float soak = max(uBond * uEm * 0.085, px);
  float m = 1.0 - smoothstep(-px, soak, dS);
  if (uStrand.z > 0.4) {
    float skin = 1.0 - smoothstep(-uStrand.z * 0.35, soak * 0.9, dT);
    m = max(m, skin * mix(1.0, smoothstep(0.0, 0.34, along + 0.10 * uWick), drawn));
  }
  // The red climbs back into the q along the folds of the silk, so the front is never a clean gradient.
  float folds = dot(silk(v * 0.8, dist * 0.8, r), vec3(0.9, 0.3, 0.3));
  float reach = length((p - uStrand.xy) * vec2(1.0, 0.72)) / uEm;
  float front = uWick * 0.42 + (folds - 0.5) * 0.16 * uWick;
  m = max(m, uWick * (1.0 - smoothstep(front - 0.13, front, reach)));
  m = clamp(m, 0.0, 1.0);
  m = m * m * (3.0 - 2.0 * m);

  gl_FragColor = vec4(mix(INK, mix(white, red, m), cover), 1.0);
}
`;
