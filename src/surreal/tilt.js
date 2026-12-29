/** The room leans over, and then it is as if it never had. */
import { creak } from '../audio/sounds.js';
import { tone } from '../audio/synth.js';
import { random } from '../core/random.js';
import { settings } from '../core/settings.js';
import { view } from '../core/state.js';
import { smoothstep } from '../domain/math.js';

const SECONDS = 9;
const ANGLE = 0.3;
let time = SECONDS;
let side = 1;

export function tiltRoom() {
  if (!settings.effects || time < SECONDS) return false;
  time = 0;
  side = random() < 0.5 ? -1 : 1;
  creak(0);
  tone(52, 34, 6, 0.4, 'sine', 0, 1);
  return true;
}

export const straighten = () => (time = SECONDS);

export function animateTilt(dt) {
  time = Math.min(SECONDS, time + dt);
  view.tilt = side * ANGLE * smoothstep(0, 5, time) * (1 - smoothstep(7.6, 8.1, time));
}
