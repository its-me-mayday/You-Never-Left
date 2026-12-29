/** Bridges the scene and the rules: what the rules need to know about right now. */
import { playback } from '../actors/double.js';
import { game, isMode, player } from '../core/state.js';
import { ROOM, isInsideBasin } from '../domain/building.js';
import { isLookingAt } from '../domain/gaze.js';
import { hypot } from '../domain/math.js';
import { switches } from '../world/switches.js';
import { evidenceBook } from './progress.js';

export const canSee = (x, y, z, tolerance) => isLookingAt(player, x, y, z, tolerance);
export const distanceTo = (x, z) => hypot(player.x - x, player.z - z);

/** In the second round the double does the pool room, and the player can only follow. */
export const isDoubleAhead = () => game.round === 2 && player.room === ROOM.POOL && Boolean(playback.on);

export function currentSituation() {
  const lamp = switches[player.room]?.g.position;
  return {
    phase: game.phase,
    isSeated: isMode('seat'),
    round: game.round,
    room: player.room,
    x: player.x,
    z: player.z,
    lightsDone: game.lightsDone,
    isEvidenceHere: evidenceBook.isMissingIn(player.room, game.round),
    isDoubleAhead: isDoubleAhead(),
    isInBasin: isInsideBasin(player.x, player.z) && player.y < -0.25,
    switchAt: lamp ? [lamp.x, lamp.z] : null,
  };
}
