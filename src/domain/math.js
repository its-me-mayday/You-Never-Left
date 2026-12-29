/** Small numeric helpers shared by the rules and by the renderer. */

export const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);

export const lerp = (from, to, t) => from + (to - from) * t;

export const hypot = Math.hypot;

/** Shortest signed rotation that turns heading `from` into heading `to`, in (-PI, PI]. */
export const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Hermite step: 0 below `edge0`, 1 above `edge1`. Works with reversed edges too. */
export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Heading (yaw) that makes someone standing at (x, z) face (targetX, targetZ). */
export const headingTo = (x, z, targetX, targetZ) => Math.atan2(-(targetX - x), -(targetZ - z));

/** A curve through `b` and `c` that also knows where it comes from and where it goes. */
export function throughPoints(a, b, c, d, t) {
  const [t2, t3] = [t * t, t * t * t];
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
}

/** Like smoothstep, but it also starts and stops accelerating gently. */
export function smootherstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** How much of the way to go in `dt`, the same at any frame rate. */
export const portion = (speed, dt) => 1 - Math.exp(-speed * dt);

/**
 * A value that follows its target with some weight: it speeds up, slows down and never
 * overshoots.
 */
export class Weighted {
  velocity = 0;

  constructor(value = 0) {
    this.value = value;
  }

  jumpTo(value) {
    this.value = value;
    this.velocity = 0;
    return value;
  }

  /** @param {number} seconds roughly how long it takes to get there */
  follow(target, seconds, dt) {
    const omega = 2 / seconds;
    const distance = this.value - target;
    const push = (this.velocity + omega * distance) * dt;
    const decay = Math.exp(-omega * dt);
    this.velocity = (this.velocity - omega * push) * decay;
    this.value = target + (distance + push) * decay;
    return this.value;
  }
}
