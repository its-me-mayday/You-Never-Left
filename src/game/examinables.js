/** Things that can be looked at closely, room by room. They change with the round. */
import { game, player } from '../core/state.js';
import { ROOM, floorHeight } from '../domain/building.js';
import { EVIDENCE } from '../domain/evidence.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { msg } from '../i18n/translator.js';
import { evidenceBook } from './progress.js';
import { canSee, distanceTo } from './situation.js';

function streetDoor() {
  if (game.phase === 'sealed' || game.round === LAST_ROUND) return null;
  return evidenceBook.isComplete
    ? 'examine.doorRusty'
    : msg('examine.doorWelded', { found: evidenceBook.count, total: EVIDENCE.length });
}

/** Room, position, and the text to show, or null when there is nothing to say. */
const EXAMINABLES = [
  [ROOM.LOBBY, [-3.1, 1.2, 2.02], () => `examine.machine${game.round < 3 ? 'Missing' : 'Returned'}`],
  [ROOM.LOBBY, [-2.9, 1.6, 0.2], () => 'examine.shifts'],
  [ROOM.LOBBY, [-0.85, 1.7, 0.2], () => 'examine.calendar'],
  [ROOM.LOBBY, [0.38, 1.7, 0.2], () => 'examine.cat'],
  [ROOM.LOBBY, [-1.6, 1.4, 0.2], () => 'examine.phone'],
  [ROOM.LOBBY, [-0.2, 2.4, 0.2], () => 'examine.clock'],
  [ROOM.LOBBY, [1, 1.4, 1.4], () => `examine.booth${game.round < LAST_ROUND ? 'Occupied' : 'Empty'}`],
  [ROOM.LOBBY, [-1.5, 1.3, 6.8], streetDoor],
  [ROOM.CHANGING, [-8.8, 1.5, 6.8], () => `examine.mirror${game.round}`],
  [ROOM.CHANGING, [-8, 1.3, 2.9], () => 'examine.lockers'],
  [ROOM.SHOWERS, [-12.7, 1.3, -7.2], () => 'examine.curtain'],
  [ROOM.POOL, [10.4, 0.5, -9], () => 'examine.block'],
  [ROOM.PUMPS, [13, 1.8, 1.4], () => 'examine.fan'],
  [ROOM.PUMPS, [9.4, 1.2, 5.8], () => 'examine.pump'],
];

const REACH = 1.9;

export function findExaminable() {
  const found = EXAMINABLES.find(
    ([room, [x, y, z]]) =>
      room === player.room &&
      distanceTo(x, z) < REACH &&
      canSee(x, y + floorHeight(player.x, player.z), z, 0.9),
  );
  return found ? found[2]() : null;
}
