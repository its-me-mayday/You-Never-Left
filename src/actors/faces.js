/** Eyes and mouth, shared by every face: blinking, staring, opening. */
import { random } from '../core/random.js';
import { game, player, view } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { clamp, lerp } from '../domain/math.js';
import { DRAINED_ROUND } from '../domain/rounds.js';
import { skinUniforms } from './skin.js';

const CLOSED_FOR = 0.13;
const AT_REST = 0.72;

/** From 0 to 1 while the double turns towards the booth. */
const turningProgress = (from, seconds) => clamp((game.turning.t - from) / seconds, 0, 1);

function eyeOpening() {
  if (view.blinkIn < 0 && !(game.turning?.t > 3)) return 0;
  if (game.turning) return AT_REST + turningProgress(3.6, 4) * 0.5;
  return game.clarity < 0.5 ? 1.2 - game.clarity : AT_REST;
}

const mouthOpening = () => (game.turning ? turningProgress(7, 2.5) * 0.3 : 0);

const approach = (uniform, target, k) => (uniform.value = lerp(uniform.value, target, Math.min(1, k)));

export function animateFaces(dt) {
  view.blinkIn -= dt;
  if (view.blinkIn < -CLOSED_FOR) view.blinkIn = 2 + random() * 4;
  const isWet = game.round === DRAINED_ROUND || (player.room === ROOM.POOL && game.round > 1);
  approach(skinUniforms.oc, eyeOpening(), dt * 22);
  approach(skinUniforms.bo, mouthOpening(), dt * 1.6);
  approach(skinUniforms.ba, isWet ? 1 : 0.35, dt);
}
