/** Bridges the scene and the rules: what the rules need to know about right now. */
import { playback } from '../actors/double.js';
import { game, isMode, player } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { isLookingAt } from '../domain/gaze.js';
import { hypot } from '../domain/math.js';
import { evidenceBook, tonight } from './progress.js';

export const canSee = (x, y, z, tolerance) => isLookingAt(player, x, y, z, tolerance);
export const distanceTo = (x, z) => hypot(player.x - x, player.z - z);

/** In the second round the double does the pool room, and the player can only follow. */
export const isDoubleAhead = () => game.round === 2 && player.room === ROOM.POOL && Boolean(playback.on);

export function currentSituation() {
  return {
    phase: game.phase,
    isSeated: isMode('seat'),
    round: game.round,
    room: player.room,
    lightsDone: game.lightsDone,
    isEvidenceHere: evidenceBook.isMissingIn(player.room, game.step),
    isGenerated: Boolean(tonight.plan),
    isDoubleAhead: isDoubleAhead(),
  };
}
