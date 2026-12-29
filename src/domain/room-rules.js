/** What happens when the player walks through a door. */
import { ROOM } from './building.js';

export const LAST_ROOM = ROOM.PUMPS;

export const Crossing = Object.freeze({
  /** Walking back, or through the lobby: nothing starts. */
  NOTHING: 'nothing',
  /** The next room of the round begins. */
  ENTER: 'enter',
  /** The round is over: the phone rings in the lobby. */
  PHONE: 'phone',
  /** Something was left behind: the door leads back into the same room. */
  REPEAT: 'repeat',
});

/**
 * @param {{ to: number, lightsDone: number, hasLeftEvidence: boolean }} crossing
 *   `lightsDone` is also the number of the last room whose light has been dealt with
 */
export function resolveCrossing({ to, lightsDone, hasLeftEvidence }) {
  const isNextRoom = to !== ROOM.LOBBY && to === lightsDone + 1;
  const isBackInLobby = to === ROOM.LOBBY && lightsDone === LAST_ROOM;
  if (!isNextRoom && !isBackInLobby) return Crossing.NOTHING;
  if (lightsDone > 0 && hasLeftEvidence) return Crossing.REPEAT;
  return isNextRoom ? Crossing.ENTER : Crossing.PHONE;
}

/** Each repetition makes the room a little less clear, down to a limit. */
export const clarityAfter = (repeats) => Math.max(0.3, 1 - repeats * 0.2);

const REPEAT_LINES = 4;

export const repeatLine = (repeats) => `repeat.line${Math.min(repeats, REPEAT_LINES)}`;
