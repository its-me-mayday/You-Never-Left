import { hypot } from './math.js';
import { DARK_ROUND } from './rounds.js';

const WALK = 2;
const RUN = 2.9;
/** In the dark round the player is a little slower. */
const DARK_FACTOR = 0.86;
/** A stick pushed all the way counts as running. */
const FULL_STICK = 0.97;

/**
 * Turns what the player asks for into a velocity in the room.
 * @param {{ x: number, z: number, isRunning: boolean, isStick: boolean }} wish x is right, z is back
 * @param {{ yaw: number, round: number }} walker
 * @returns {[number, number]} metres per second along x and z
 */
export function walkVelocity({ x, z, isRunning, isStick }, { yaw, round }) {
  const length = hypot(x, z);
  const scale = length > 1 ? 1 / length : 1;
  const runs = isRunning || (isStick && length > FULL_STICK);
  const speed = (runs ? RUN : WALK) * (round === DARK_ROUND ? DARK_FACTOR : 1) * scale;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return [(x * cos + z * sin) * speed, (z * cos - x * sin) * speed];
}
