import { Spring } from './spring';

/** The canvas reaches past its stage by this much, for the glow. */
const BLEED = 48;

/**
 * The hero's crimson liquid as the casing of a screen: a rounded rectangle whose edge bulges, sags and ripples with its
 * own speed. It is painted behind the screen, never over it, and chases the size it is given on a heavy spring.
 */
export function createCasing(canvas: HTMLCanvasElement, stage: HTMLElement, glow: string) {
  const context = canvas.getContext('2d');
  if (!context) return null;
  const g = context;
  const photo = new Image();
  photo.src = '/images/hero-sphere.jpg';
  const wide = new Spring(0, 95, 7.5);
  const tall = new Spring(0, 95, 7.5);
  const swayX = new Spring(0, 80, 5);
  const swayY = new Spring(0, 80, 5);
  const size = { w: 0, h: 0 };
  let base = new DOMMatrix();
  let clock = 0;
  let primed = false;

  const measure = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    size.w = stage.clientWidth;
    size.h = stage.clientHeight;
    canvas.width = Math.round((size.w + BLEED * 2) * dpr);
    canvas.height = Math.round((size.h + BLEED * 2) * dpr);
    base = new DOMMatrix([dpr, 0, 0, dpr, BLEED * dpr, BLEED * dpr]);
    g.setTransform(base);
  };

  const outline = (cx: number, cy: number, hw: number, hh: number, r: number, ripple: number, scale: number) => {
    const round = Math.min(r, hw, hh);
    const flatX = hw - round, flatY = hh - round, arc = (Math.PI / 2) * round;
    const lap = 4 * (flatX + flatY + arc);
    const points = 132;
    // Clockwise from the top left corner: length, start x, start y, direction, and the way the side faces.
    const sides = [
      [2 * flatX, -flatX, -hh, 1, 0, -Math.PI / 2, flatX, -flatY],
      [2 * flatY, hw, -flatY, 0, 1, 0, flatX, flatY],
      [2 * flatX, flatX, hh, -1, 0, Math.PI / 2, -flatX, flatY],
      [2 * flatY, -hw, flatY, 0, -1, Math.PI, -flatX, -flatY],
    ] as const;
    g.beginPath();
    for (let i = 0; i <= points; i++) {
      let d = (((i % points) / points) * lap + flatX) % lap;
      let x = 0, y = 0, nx = 0, ny = 0;
      for (const [length, sx, sy, dx, dy, angle, ox, oy] of sides) {
        if (d <= length) { x = sx + dx * d; y = sy + dy * d; nx = Math.cos(angle); ny = Math.sin(angle); break; }
        d -= length;
        if (d <= arc) {
          const a = angle + d / Math.max(round, 0.001);
          nx = Math.cos(a); ny = Math.sin(a);
          x = ox + nx * round; y = oy + ny * round;
          break;
        }
        d -= arc;
      }
      const turn = (i / points) * Math.PI * 2;
      const wave = Math.sin(turn * 5 + clock * 2.1) * 0.6 + Math.sin(turn * 8 - clock * 3.3) * 0.4;
      const hang = Math.max(0, ny) * scale * (8 + 7 * Math.sin((x / hw) * 2.4 + clock * 0.8));
      const push = wave * ripple + hang;
      g.lineTo(cx + x + nx * push + swayX.x * (0.6 + 0.4 * nx), cy + y + ny * push + swayY.x * (0.6 + 0.4 * ny));
    }
    g.closePath();
  };

  return {
    size,
    swayX,
    swayY,
    measure,
    onPhoto(fn: () => void) { photo.addEventListener('load', fn, { once: true }); },
    /** Size to start from, so the liquid pours open from a drop. */
    prime(from: number) { if (!primed) { primed = true; wide.x = tall.x = from; } },
    /** Jump to a size without motion. */
    rest(w: number, h: number) { primed = true; wide.x = w; tall.x = h; wide.v = tall.v = 0; },
    /** A shove, for when the screen inside changes. */
    kick(v: number) { wide.v += v; tall.v -= v * 0.8; },
    stir(event: PointerEvent) {
      const pull = (n: number) => Math.max(-60, Math.min(60, n * 2.4));
      swayX.v += pull(event.movementX);
      swayY.v += pull(event.movementY);
    },
    paint(goalW: number, goalH: number, radius: number, turn: number, dt: number) {
      clock += dt;
      const w = wide.step(goalW, dt), h = tall.step(goalH, dt);
      swayX.step(0, dt);
      swayY.step(0, dt);
      const cx = size.w / 2, cy = size.h / 2 - 4;
      const hw = Math.max(8, w / 2), hh = Math.max(8, h / 2);
      const scale = Math.min(1, Math.min(hw, hh) / 170);
      const speed = Math.min(1, (Math.abs(wide.v) + Math.abs(tall.v)) / 1500 + (Math.abs(swayX.v) + Math.abs(swayY.v)) / 260);
      // Set every time: a browser that drops the canvas' memory also forgets its transform.
      g.setTransform(base);
      g.clearRect(-BLEED, -BLEED, size.w + BLEED * 2, size.h + BLEED * 2);
      outline(cx, cy, hw, hh, Math.min(radius, hw, hh), (1.6 + speed * 11) * scale, scale);
      g.save();
      g.shadowColor = glow;
      g.shadowBlur = 44;
      g.fillStyle = '#8f0d10';
      g.fill();
      g.restore();
      g.save();
      g.clip();
      if (photo.complete && photo.naturalWidth) {
        const side = Math.max(w, h) * 1.35;
        g.translate(cx + swayX.x * 0.5, cy + swayY.x * 0.5);
        g.rotate(Math.sin(clock * 0.16) * 0.22 + turn);
        g.drawImage(photo, -side / 2, -side / 2, side, side);
        g.setTransform(base);
      }
      const shade = g.createLinearGradient(cx - hw, cy - hh, cx + hw, cy + hh);
      shade.addColorStop(0, 'rgba(255,190,180,.16)');
      shade.addColorStop(0.35, 'rgba(60,0,6,.18)');
      shade.addColorStop(1, 'rgba(20,0,4,.62)');
      g.fillStyle = shade;
      g.fillRect(-BLEED, -BLEED, size.w + BLEED * 2, size.h + BLEED * 2);
      g.restore();
      g.strokeStyle = 'rgba(255,190,182,.42)';
      g.lineWidth = 1.25;
      g.stroke();
    },
  };
}
