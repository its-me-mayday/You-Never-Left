/** The figures: whether the player sees them, and how they move in the dark round. */
import { double } from '../actors/human.js';
import { figures } from '../actors/statues.js';
import { slam, spatial, step, sting } from '../audio/sounds.js';
import { game, player, worry } from '../core/state.js';
import { SHOCK } from '../domain/anxiety.js';
import { lerp, portion } from '../domain/math.js';
import { DARK_ROUND } from '../domain/rounds.js';
import { stepStalker } from '../domain/stalkers.js';
import { glitch, say } from '../ui/messages.js';
import { canSee, distanceTo } from './situation.js';

const DIRECTLY = 0.92;
const FACE = 1.3;

/** @returns {boolean} whether the player is looking straight at someone */
export function updateFigures(dt) {
  let isWatching = double.visible && canSee(double.position.x, FACE, double.position.z, DIRECTLY);
  for (const figure of figures) {
    if (!figure.visible) continue;
    const { x, y, z } = figure.position;
    const isInView = canSee(x, player.y + 1.2, z, distanceTo(x, z) < 3 ? 0.45 : 0.6);
    if (isInView && canSee(x, y + FACE, z, DIRECTLY)) isWatching = true;
    // Those standing in the water never leave their place.
    if (game.round === DARK_ROUND && y === 0) stalk(figure, dt, isInView);
  }
  return isWatching;
}

function stalk(figure, dt, isWatched) {
  const { x, z } = figure.position;
  const next = stepStalker({ x, z, heading: figure.rotation.y, stride: figure.stride ?? 0 }, player, {
    dt,
    isWatched: isWatched || game.isSheltered,
    isDark: game.glow[player.room] < 0.5,
    canMove: Boolean(figure.move),
  });
  figure.position.x = next.x;
  figure.position.z = next.z;
  figure.rotation.y = next.heading;
  figure.stride = next.stride;
  if (next.tilt !== null) {
    figure.head.rotation.z = lerp(figure.head.rotation.z, next.tilt, portion(3, dt));
  }
  if (next.hasStepped) {
    const ear = spatial(next.x, next.z);
    step(0.45 * ear.v, ear.pan, 1);
  }
  if (next.hasCaught) vanish(figure);
}

/** Being caught is a fright, never a defeat. */
function vanish(figure) {
  figure.visible = false;
  figure.move = 0;
  glitch(0.7, 1);
  sting(0.45);
  slam(0.7);
  worry(SHOCK.caught);
  say('round.caught', 3);
}
