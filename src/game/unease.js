/** Lets anxiety grow, and makes the building answer to it. */
import { random } from '../core/random.js';
import { game, player, worry } from '../core/state.js';
import { runDisturbance } from '../disturbances/director.js';
import { RESTLESS_LEVEL, SURREAL_LEVEL, anxietyRate, restlessPause } from '../domain/anxiety.js';
import { ROOM } from '../domain/building.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { runSurreal } from '../surreal/director.js';
import { breathing } from './breath.js';
import { listen, stopListening } from './calm.js';
import { hasRule } from './night-rules.js';

/** On some nights the player is easily scared. */
const nerves = () => (hasRule('nerves') ? 2.2 : 1);

let wait = 0;
let isSurrealNext = true;

export const resetUnease = () => (wait = 0);

export function updateUnease(dt, isWatchingSomeone) {
  if (game.phase !== 'walk' || game.round >= LAST_ROUND) {
    stopListening();
    return;
  }
  worry(-listen(dt));
  if (player.room === ROOM.LOBBY || game.isSheltered) return;
  if (breathing.isActive) return;
  worry(nerves() * anxietyRate({ round: game.step, light: game.glow[player.room], isWatchingSomeone }) * dt);
  disturb(dt);
}

function disturb(dt) {
  if (game.anxiety < RESTLESS_LEVEL) return;
  wait += dt;
  if (wait < restlessPause(game.anxiety)) return;
  wait = random() * 3;
  const isSurreal = game.anxiety > SURREAL_LEVEL && isSurrealNext;
  isSurrealNext = !isSurrealNext;
  if (!(isSurreal && runSurreal())) runDisturbance(player.room);
}
