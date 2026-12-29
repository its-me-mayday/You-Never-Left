/**
 * Where evidence can be hidden. Every night it is somewhere else, always in its own room.
 * `at` is where the item lies, `stands` whether it leans upright, turned by `turn`.
 */
import { ROOM } from './building.js';
import { EVIDENCE } from './evidence.js';
import { shuffle } from './rng.js';

const { CHANGING, SHOWERS, POOL, PUMPS } = ROOM;
const HALF = Math.PI / 2;

const locker = (index, x, z, face) => ({
  kind: 'locker',
  room: CHANGING,
  index,
  at: [x, 0.3, z - face * 0.2],
  stands: true,
  turn: face > 0 ? 0 : Math.PI,
});
const drain = (room, x, z, y = 0) => ({ kind: 'drain', room, at: [x, y + 0.012, z] });
const towel = (room, x, y, z) => ({ kind: 'towel', room, at: [x, y + 0.012, z] });
/** A chest on the floor; `turn` is where its front looks. */
const chest = (room, x, z, turn) => ({ kind: 'chest', room, at: [x, 0.2, z], turn });
/** A first aid box on the wall; `base` is the middle of its back. */
const cabinet = (room, x, z, turn) => ({
  kind: 'cabinet',
  room,
  base: [x, 1.4, z],
  at: [x + Math.sin(turn) * 0.07, 1.36, z + Math.cos(turn) * 0.07],
  turn,
  stands: true,
});

export const HIDING_PLACES = Object.freeze([
  locker(4, -8.12, 0.65, 1),
  locker(15, -9.36, 1.95, -1),
  locker(21, -6.84, 1.95, -1),
  locker(26, -9.36, 2.95, 1),
  locker(33, -6.42, 2.95, 1),
  chest(CHANGING, -13.55, 0.7, HALF),
  towel(CHANGING, -13.6, 0.46, 3.7),

  drain(SHOWERS, -13.3, -2.4),
  drain(SHOWERS, -13.3, -5.6),
  drain(SHOWERS, -13.3, -7.2),
  towel(SHOWERS, -8.7, 0.45, -3.1),
  cabinet(SHOWERS, -8.13, -4.4, -HALF),
  chest(SHOWERS, -8.5, -8.5, 0),

  towel(POOL, -6.7, 0.36, -15.9),
  cabinet(POOL, 4.7, -0.13, Math.PI),
  cabinet(POOL, -7.87, -13.4, HALF),
  chest(POOL, 13.55, -7.6, -HALF),
  chest(POOL, -0.7, -0.45, Math.PI),
  towel(POOL, 12.75, 0.36, -10.95),
  { ...drain(POOL, 9.2, -12.6, -2.2), isInBasin: true },
  { ...drain(POOL, 7.4, -6.4, -2.2), isInBasin: true },
  { ...drain(POOL, 8, -9.8, -2.2), isInBasin: true },

  cabinet(PUMPS, 4.13, 1.9, HALF),
  chest(PUMPS, 8.2, 6.1, Math.PI),
  chest(PUMPS, 10.6, 6.1, Math.PI),
  chest(PUMPS, 4.75, 6.5, Math.PI),
  towel(PUMPS, 13.25, 1.1, 5.95),
  cabinet(PUMPS, 13.87, 3.75, -HALF),
]);

/** Even a habit is not a certainty. */
const SURPRISE = 0.6;

const indexesOf = (room, isInBasin) =>
  HIDING_PLACES.map((_, i) => i).filter(
    (i) => HIDING_PLACES[i].room === room && Boolean(HIDING_PLACES[i].isInBasin) === isInBasin,
  );

/**
 * One place for each piece of evidence, never the same twice.
 * @param {() => number} random
 * @param {readonly { room: number, sinks?: boolean }[]} [layout] where each piece is tonight
 * @param {Record<string, number>} [searched] how early the player opens each place, see
 *   `search-habits.js`: what is opened first is used last
 * @returns {{ dry: number[], basin: (number | null)[] }} `basin` is for the round without water
 */
export function hideEvidence(random, layout = EVIDENCE, searched = {}) {
  const highest = Math.max(1, ...Object.values(searched));
  const free = new Map();
  const line = (room, isInBasin) => {
    const familiarity = new Map(
      indexesOf(room, isInBasin).map((i) => [i, (searched[i] ?? 0) / highest + random() * SURPRISE]),
    );
    return shuffle([...familiarity.keys()], random).sort((a, b) => familiarity.get(b) - familiarity.get(a));
  };
  const take = (room, isInBasin) => {
    const key = `${room}${isInBasin}`;
    if (!free.has(key)) free.set(key, line(room, isInBasin));
    return free.get(key).pop();
  };
  return {
    dry: layout.map(({ room }) => take(room, false)),
    basin: layout.map(({ room, sinks }) => (sinks ? take(room, true) : null)),
  };
}

/** A hiding saved by another version of the game cannot be used. */
export const isValidHiding = (hiding, layout = EVIDENCE) =>
  layout.every(({ room, sinks }, i) => {
    const isIn = (place, isInBasin) => indexesOf(room, isInBasin).includes(place);
    return isIn(hiding?.dry?.[i], false) && (!sinks || isIn(hiding.basin?.[i], true));
  });
