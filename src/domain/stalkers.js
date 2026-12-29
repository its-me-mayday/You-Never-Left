/** Round four: they hold still while watched and come closer when the player turns away. */
import { angleDelta, headingTo, hypot } from './math.js';

export const STALKER_SPEED = 0.42;
export const CATCH_DISTANCE = 1.25;
const STOP_DISTANCE = 1.1;
const TILT_DISTANCE = 2.4;
const STRIDE = 0.7;

/**
 * Advances one figure and reports what it did.
 * @param {{ x: number, z: number, heading: number, stride: number }} figure
 * @param {{ x: number, z: number }} player
 * @param {{ dt: number, isWatched: boolean, isDark: boolean, canMove: boolean }} scene
 */
export function stepStalker(figure, player, { dt, isWatched, isDark, canMove }) {
  if (isWatched) return { ...figure, tilt: null, hasStepped: false, hasCaught: false };
  const distance = hypot(player.x - figure.x, player.z - figure.z);
  const wanted = headingTo(figure.x, figure.z, player.x, player.z);
  const next = {
    ...figure,
    heading: figure.heading + angleDelta(figure.heading, wanted) * Math.min(1, dt * 4),
    tilt: distance < TILT_DISTANCE ? 0.4 : 0,
    hasStepped: false,
    hasCaught: canMove && isDark && distance < CATCH_DISTANCE,
  };
  if (!canMove || !isDark || distance <= STOP_DISTANCE) return next;
  const step = STALKER_SPEED * dt;
  next.x += ((player.x - figure.x) / distance) * step;
  next.z += ((player.z - figure.z) / distance) * step;
  next.stride += step;
  if (next.stride > STRIDE) {
    next.stride = 0;
    next.hasStepped = true;
  }
  return next;
}
