/** The hero's underdamped spring: things are dragged along, overshoot once or twice, then settle. */
export class Spring {
  v = 0;
  constructor(public x = 0, private stiffness = 170, private damping = 11) {}

  step(to: number, dt: number) {
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.v += ((to - this.x) * this.stiffness - this.v * this.damping) * h;
      this.x += this.v * h;
    }
    return this.x;
  }

  resting(to: number, eps: number) {
    return Math.abs(to - this.x) < eps && Math.abs(this.v) < eps * 8;
  }
}
