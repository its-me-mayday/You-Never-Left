/** Things that can be touched, room by room. What they say changes with the round. */
import { game, player } from '../core/state.js';
import { ROOM, floorHeight } from '../domain/building.js';
import { EVIDENCE } from '../domain/evidence.js';
import { gazeAlignment } from '../domain/gaze.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { msg } from '../i18n/translator.js';
import { water } from '../render/reflections.js';
import { evidenceBook } from './progress.js';
import { distanceTo } from './situation.js';

function streetDoor() {
  if (game.phase === 'sealed' || game.round === LAST_ROUND) return null;
  return evidenceBook.isComplete
    ? 'examine.doorRusty'
    : msg('examine.doorWelded', { found: evidenceBook.count, total: EVIDENCE.length });
}

/**
 * Room, position, what the button says, the text to show (or null when there is nothing to
 * say), and the reaction, see `interactions/reactions.js`.
 */
const EXAMINABLES = [
  [
    ROOM.LOBBY,
    [-3.1, 1.2, 2.02],
    'examine',
    () => `examine.machine${game.round < 3 ? 'Missing' : 'Returned'}`,
  ],
  [ROOM.LOBBY, [-2.9, 1.6, 0.2], 'examine', () => 'examine.shifts', 'board'],
  [
    ROOM.LOBBY,
    [-0.85, 1.7, 0.2],
    'touch',
    () => `examine.calendar${game.round < 3 ? '' : 'Stuck'}`,
    'calendar',
  ],
  [ROOM.LOBBY, [0.38, 1.7, 0.2], 'lift', () => `examine.cat${game.round < 4 ? '' : 'Found'}`, 'cat'],
  [ROOM.LOBBY, [-1.6, 1.4, 0.2], 'examine', () => 'examine.phone', 'phone'],
  [ROOM.LOBBY, [-0.2, 2.4, 0.2], 'examine', () => 'examine.clock', 'clock'],
  [
    ROOM.LOBBY,
    [1, 1.4, 1.4],
    'knock',
    () => `examine.booth${game.round < LAST_ROUND ? 'Occupied' : 'Empty'}`,
    'booth',
  ],
  [ROOM.LOBBY, [-1.5, 1.3, 6.8], 'push', streetDoor, 'streetDoor'],
  [ROOM.CHANGING, [-8.8, 1.5, 6.8], 'examine', () => `examine.mirror${game.round}`, 'mirror'],
  [ROOM.CHANGING, [-9.65, 0.95, 6.65], 'openTap', () => 'examine.tap', 'tap'],
  [ROOM.CHANGING, [-8, 1.3, 2.9], 'examine', () => 'examine.lockers', 'lockers'],
  [ROOM.SHOWERS, [-12.7, 1.3, -7.2], 'touch', () => 'examine.curtain', 'curtain'],
  [ROOM.SHOWERS, [-13.7, 1.15, -4], 'openTap', () => 'examine.shower', 'shower'],
  [ROOM.POOL, [10.4, 0.5, -9], 'examine', () => 'examine.block', 'block'],
  [ROOM.POOL, [6.9, 0.3, -4], 'examine', () => `examine.water${water.visible ? '' : 'Gone'}`, 'ladder'],
  [ROOM.PUMPS, [13, 1.8, 1.4], 'examine', () => 'examine.fan', 'fan'],
  [ROOM.PUMPS, [9.4, 1.2, 5.8], 'listen', () => 'examine.pump', 'pump'],
  [ROOM.PUMPS, [9.1, 1.4, 0.45], 'examine', () => 'examine.panel', 'panel'],
];

const REACH = 1.9;
const TOLERANCE = 0.9;

/** The thing closest to the centre of the view, if there is one. */
export function findExaminable() {
  const floor = floorHeight(player.x, player.z);
  let best = null;
  let bestAlignment = TOLERANCE;
  for (const [room, [x, y, z], label, text, reaction] of EXAMINABLES) {
    if (room !== player.room || distanceTo(x, z) >= REACH) continue;
    const alignment = gazeAlignment(player, x, y + floor, z);
    if (alignment <= bestAlignment) continue;
    const message = text();
    if (!message) continue;
    bestAlignment = alignment;
    best = {
      label,
      at: [x, y + floor, z],
      text: message,
      reaction: game.round < LAST_ROUND ? reaction : undefined,
    };
  }
  return best;
}
