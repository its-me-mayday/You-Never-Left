/** The line that always tells the player what to do now, never where. */
import { ROOM } from './building.js';
import { DARK_ROUND, DRAINED_ROUND, LIGHTS_IN_A_ROUND } from './rounds.js';

const NEXT_ROOM = ['goToChanging', 'goToShowers', 'goToPool', 'goToPumps'];

/**
 * @typedef {object} Situation
 * @property {string} phase
 * @property {boolean} isSeated
 * @property {number} round
 * @property {number} room
 * @property {number} lightsDone
 * @property {boolean} isEvidenceHere still to be found in this room
 * @property {boolean} [isGenerated] after the first night
 * @property {boolean} isDoubleAhead the double is walking in front of the player
 */

/** @param {Situation} situation */
export function describeObjective(situation) {
  return `objective.${objectiveKey(situation)}`;
}

function objectiveKey(s) {
  if (s.phase === 'sealed') return 'trySealedDoor';
  if (s.isSeated) return s.phase === 'dial' ? 'speak' : 'watch';
  if (s.phase === 'ring') return 'answer';
  if (s.phase === 'booth') return s.isGenerated ? 'openForThem' : 'leaveOrStay';
  if (s.room === ROOM.LOBBY) return s.lightsDone < LIGHTS_IN_A_ROUND ? 'goToChanging' : 'backToLobby';
  if (s.isEvidenceHere && s.room >= s.lightsDone) return searchKey(s);
  if (s.lightsDone >= LIGHTS_IN_A_ROUND) return 'backToLobby';
  if (s.lightsDone >= s.room) return NEXT_ROOM[s.lightsDone];
  return lightKey(s);
}

function searchKey({ room, lightsDone, round, isDoubleAhead }) {
  if (lightsDone >= room) return 'evidenceLeft';
  if (isDoubleAhead) return 'findAndFollow';
  return round === DARK_ROUND ? 'findThenLightOn' : 'findThenLightOff';
}

function lightKey({ round, room, isDoubleAhead }) {
  if (round === DARK_ROUND) return room === ROOM.POOL ? 'countSwimmers' : 'lightOnAndWatch';
  if (round === DRAINED_ROUND && room === ROOM.POOL) return 'findSwitch';
  return isDoubleAhead ? 'follow' : 'lightOff';
}
