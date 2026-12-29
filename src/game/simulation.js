/** One step of the game, as opposed to one step of the picture. */
import { updateDouble } from '../actors/double.js';
import { ring } from '../audio/sounds.js';
import { game, isMode, player } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { fearLevel } from '../domain/fear.js';
import { showAction } from '../ui/action-button.js';
import { updateDialogue } from '../ui/dialogue.js';
import { fadeSpeech } from '../ui/messages.js';
import { findAction } from './actions.js';
import { stopBreathing, updateBreath } from './breath.js';
import { speakToDouble, updateTurning } from './endings.js';
import { crossDoors, remember, walk } from './movement.js';
import { updateRule } from './night-rules.js';
import { updateUnease } from './unease.js';
import { updateFigures } from './watchers.js';

const RING_EVERY = 2.6;

export function simulate(dt) {
  game.time += dt;
  game.roomTime += dt;
  game.timers.update(dt);
  fadeSpeech(dt);
  if (isMode('call')) {
    updateDialogue(dt);
    return;
  }
  const moved = walk(dt, isMode('play'));
  if (isMode('play')) simulateWalk(dt, moved);
  else if (isMode('seat')) simulateSeat(dt);
  // While something else has control, there is nothing to press.
  else showAction(null);
  if (!isMode('play')) stopBreathing();
}

function simulateWalk(dt, moved) {
  crossDoors();
  // Starting a room over takes control away for a moment.
  if (!isMode('play')) return;
  const isWatchingSomeone = updateFigures(dt);
  remember(dt, moved, isWatchingSomeone);
  updateUnease(dt, isWatchingSomeone);
  updateBreath(dt);
  game.fearTarget = fearLevel({
    anxiety: game.anxiety,
    isWatchingSomeone,
    round: game.round,
    light: game.glow[player.room],
  });
  game.scene?.update?.(dt);
  updateRule(dt);
  updateDouble(dt);
  if (game.phase === 'ring' && player.room === ROOM.LOBBY) ringPhone(dt);
  showAction(isMode('play') ? findAction() : null);
}

function simulateSeat(dt) {
  if (game.turning) {
    updateTurning(dt);
    return;
  }
  updateDouble(dt);
  if (game.phase === 'ringForDouble' || game.phase === 'dial') ringPhone(dt);
  showAction(game.phase === 'dial' ? { label: 'action.speak', run: speakToDouble } : null);
}

function ringPhone(dt) {
  game.ringIn -= dt;
  if (game.ringIn > 0) return;
  game.ringIn = RING_EVERY;
  ring();
}
