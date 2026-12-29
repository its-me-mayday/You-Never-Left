/** The line that always tells the player what to do now, and which way to go. */
import { doorCentre, DOOR_PLAN, isInsideBasin, ROOM } from './building.js';
import { angleDelta, headingTo } from './math.js';
import { DARK_ROUND, DRAINED_ROUND, LIGHTS_IN_A_ROUND } from './rounds.js';

const NEXT_ROOM = ['goToChanging', 'goToShowers', 'goToPool', 'goToPumps'];
const STREET_DOOR = [-1.5, 6.8];
/** The shallow edge, where the empty basin can be entered. */
const BASIN_ENTRANCE = [-3.6, -9];

/**
 * @typedef {object} Situation
 * @property {string} phase
 * @property {boolean} isSeated
 * @property {number} round
 * @property {number} room
 * @property {number} lightsDone
 * @property {boolean} isEvidenceHere still to be found in this room
 * @property {boolean} isDoubleAhead the double is walking in front of the player
 * @property {boolean} isInBasin
 */

/** @param {Situation} situation */
export function describeObjective(situation) {
  return `objective.${objectiveKey(situation)}`;
}

function objectiveKey(s) {
  if (s.phase === 'sealed') return 'trySealedDoor';
  if (s.isSeated) return s.phase === 'dial' ? 'speak' : 'watch';
  if (s.phase === 'ring') return 'answer';
  if (s.phase === 'booth') return 'leaveOrStay';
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

function lightKey({ round, room, isInBasin, isDoubleAhead }) {
  if (round === DARK_ROUND) return room === ROOM.POOL ? 'countSwimmers' : 'lightOnAndWatch';
  if (round === DRAINED_ROUND && room === ROOM.POOL) return isInBasin ? 'reachRedLight' : 'goDownIntoPool';
  return isDoubleAhead ? 'follow' : 'lightOff';
}

/**
 * Where the arrow points, or null when there is nowhere to go.
 * @param {Situation & { x: number, z: number, switchAt: number[] | null }} s
 */
export function objectiveTarget(s) {
  if (s.phase === 'sealed' || s.phase === 'booth') return STREET_DOOR;
  if (s.phase === 'ring' || s.isDoubleAhead) return null;
  if (s.room !== ROOM.LOBBY && s.lightsDone < s.room) {
    const isAboveBasin = s.round === DRAINED_ROUND && s.room === ROOM.POOL && !isInsideBasin(s.x, s.z);
    return isAboveBasin ? BASIN_ENTRANCE : s.switchAt;
  }
  const door = DOOR_PLAN[Math.min(s.lightsDone, LIGHTS_IN_A_ROUND)];
  return door.rooms.includes(s.room) ? doorCentre(door) : null;
}

/** The arrow waits before helping, except where the way is unusual. */
export function secondsBeforeArrow({ phase, round, room }) {
  if (phase === 'sealed' || phase === 'booth') return 0;
  return round === DRAINED_ROUND && room === ROOM.POOL ? 5 : 22;
}

const AHEAD = 0.45;
const BEHIND = 2.4;

/** Arrow and words that point from the player to a target. */
export function describeDirection({ x, z, yaw }, [targetX, targetZ]) {
  const turn = angleDelta(yaw, headingTo(x, z, targetX, targetZ));
  if (Math.abs(turn) < AHEAD) return 'direction.ahead';
  if (Math.abs(turn) > BEHIND) return 'direction.behind';
  return turn > 0 ? 'direction.left' : 'direction.right';
}

/** How close the nearest evidence is, from 1 bar to 5. */
export const evidenceSignal = (distance) =>
  distance >= 9 ? 0 : Math.min(5, Math.max(1, Math.ceil((9 - distance) / 1.7)));
