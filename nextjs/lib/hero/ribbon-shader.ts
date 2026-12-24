import { LIQUID } from './sculpture-shader';

// The hero's marbled liquid on the ribbon's mesh. `across` and `along` are CSS pixels on the ribbon's own surface,
// so the folds of the silk stay attached to it and only travel by uFlow.
export const RIBBON_VERTEX = /* glsl */ `
attribute vec2 surface;
varying vec2 vSurface;
varying vec3 vNormal;

void main() {
  vSurface = surface;
  vNormal = normalMatrix * normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const RIBBON_FRAGMENT = /* glsl */ `
precision highp float;

uniform sampler2D uSilk;
uniform vec2 uSpin;      // only read by the shared liquid code
uniform float uGrain;    // px of ribbon covered by one width of the silk photo
uniform float uFlow;     // how far the folds have run along the ribbon, px

varying vec2 vSurface;
varying vec3 vNormal;

${LIQUID}

void main() {
  float along = vSurface.y - uFlow;
  // Drawn out lengthwise, so the folds run with the pour instead of across it.
  vec2 uv = vec2(vSurface.x + 0.24 * uGrain * sin(along / (uGrain * 1.3)), along * 0.36) / uGrain + 0.5;
  vec3 red = texture2D(uSilk, uv).rgb;
  // The hero darkens the photo the same way, so the pinks of the raw picture never show.
  red = mix(red, softLight(red, vec3(0.094, 0.008, 0.016)), 0.34);

  // Same key light as the sphere: high on the left.
  vec3 n = normalize(vNormal);
  float turned = 1.0 - clamp(n.z, 0.0, 1.0);
  float lit = dot(n.xy, vec2(-0.55, 0.835));
  red *= 1.0 - max(-lit, 0.0) * 0.66;
  red *= 1.0 - 0.30 * turned * turned;
  red += vec3(1.0, 0.72, 0.68) * pow(max(lit, 0.0), 2.0) * 0.24;
  red += vec3(1.0, 0.86, 0.84) * pow(max(dot(n, normalize(vec3(-0.34, 0.56, 0.76))), 0.0), 70.0) * 0.42;

  gl_FragColor = vec4(red, 1.0);
}
`;
