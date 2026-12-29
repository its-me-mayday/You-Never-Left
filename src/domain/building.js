/** The Nettuno pool as pure data: rooms, doors and the rules for walking in it. */
import { clamp, headingTo, hypot, lerp } from './math.js';

export const ROOM = Object.freeze({ LOBBY: 0, CHANGING: 1, SHOWERS: 2, POOL: 3, PUMPS: 4 });

export const ROOM_BOUNDS = Object.freeze([
  { name: 'Ingresso', x0: -4, x1: 4, z0: 0, z1: 7, height: 3.2 },
  { name: 'Spogliatoio', x0: -14, x1: -4, z0: 0, z1: 7, height: 3 },
  { name: 'Docce', x0: -14, x1: -8, z0: -9, z1: 0, height: 3 },
  { name: 'Vasca', x0: -8, x1: 14, z0: -18, z1: 0, height: 7 },
  { name: 'Locale pompe', x0: 4, x1: 14, z0: 0, z1: 7, height: 3.4 },
]);

/** Door `i` leads from room `i` to the next one. `axis` is the axis the door is crossed along. */
export const DOOR_PLAN = Object.freeze([
  { axis: 'x', at: -4, from: 3.4, to: 4.6, rooms: [0, 1] },
  { axis: 'z', at: 0, from: -12.6, to: -11.4, rooms: [1, 2] },
  { axis: 'x', at: -8, from: -7.6, to: -6.4, rooms: [2, 3] },
  { axis: 'z', at: 0, from: 11, to: 12.2, rooms: [3, 4] },
  { axis: 'x', at: 4, from: 4.6, to: 5.8, rooms: [4, 0] },
]);

/** Default walk through each room, entrance first and light switch last. */
export const ROOM_PATHS = Object.freeze([
  [
    [-1.5, 5.8],
    [-1.5, 4],
    [-3.5, 4],
  ],
  [
    [-4.6, 4],
    [-11, 4.2],
    [-12, 2],
    [-11, 0.8],
  ],
  [
    [-12, -0.6],
    [-11.4, -4],
    [-9, -5.7],
  ],
  [
    [-7.4, -7],
    [-5.5, -2.5],
    [4, -2],
    [10.4, -0.9],
  ],
  [
    [11.6, 0.6],
    [9, 3.5],
    [4.9, 4.2],
  ],
]);

/** Heading of someone who has just walked in. */
export const ENTRANCE_HEADINGS = Object.freeze([0, Math.PI / 2, 0, -Math.PI / 2, Math.PI]);

export const WALL_INSET = 0.12;
export const PLAYER_RADIUS = 0.3;
const DOOR_REACH = 0.6;
const DOOR_MARGIN = 0.22;

const BASIN = { x0: -4, x1: 10, z0: -14, z1: -4, slopeEnd: 6, slope: 0.22, depth: 2.2 };
/** With water in it nobody can step in; once drained only the shallow end is open. */
const FULL_BASIN = [-3.75, -14.25, 10.25, -3.75];
const DRAINED_BASIN_EDGES = [
  [-3.5, -4.05, 10, -3.95],
  [-3.5, -14.05, 10, -13.95],
  [9.98, -14, 10.05, -4],
];

export const isInsideBasin = (x, z) => x > BASIN.x0 && x < BASIN.x1 && z > BASIN.z0 && z < BASIN.z1;

export function floorHeight(x, z) {
  if (!isInsideBasin(x, z)) return 0;
  return x < BASIN.slopeEnd ? -(x - BASIN.x0) * BASIN.slope : -BASIN.depth;
}

/** Index of the room at (x, z), or `fallback` when the point is outside the building. */
export function roomAt(x, z, fallback) {
  const index = ROOM_BOUNDS.findIndex((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
  return index < 0 ? fallback : index;
}

export const acrossDoor = (door, x, z) => (door.axis === 'x' ? x : z) - door.at;

export const doorCentre = (door) => {
  const middle = (door.from + door.to) / 2;
  return door.axis === 'x' ? [door.at, middle] : [middle, door.at];
};

const isInsideRoom = (r, x, z, margin) =>
  x > r.x0 + margin && x < r.x1 - margin && z > r.z0 + margin && z < r.z1 - margin;

function isInDoorway(door, x, z) {
  const along = door.axis === 'x' ? z : x;
  return (
    Math.abs(acrossDoor(door, x, z)) < DOOR_REACH &&
    along > door.from + DOOR_MARGIN &&
    along < door.to - DOOR_MARGIN
  );
}

/** @param {number[]} box x0, z0, x1, z1 */
const overlaps = ([x0, z0, x1, z1], x, z, radius) =>
  x > x0 - radius && x < x1 + radius && z > z0 - radius && z < z1 + radius;

/**
 * @param {number} x
 * @param {number} z
 * @param {{ isDoorOpen: (index: number) => boolean, obstacles: number[][], drained: boolean }} world
 */
export function isWalkable(x, z, { isDoorOpen, obstacles, drained }) {
  const margin = WALL_INSET + PLAYER_RADIUS;
  const onFloor =
    ROOM_BOUNDS.some((room) => isInsideRoom(room, x, z, margin)) ||
    DOOR_PLAN.some((door, index) => isDoorOpen(index) && isInDoorway(door, x, z));
  if (!onFloor) return false;
  if (obstacles.some((box) => overlaps(box, x, z, PLAYER_RADIUS))) return false;
  return drained
    ? !DRAINED_BASIN_EDGES.some((box) => overlaps(box, x, z, PLAYER_RADIUS))
    : !overlaps(FULL_BASIN, x, z, 0);
}

/** Moves along each axis on its own, so walking into a wall slides instead of stopping. */
export function slide(x, z, dx, dz, canStand) {
  const nextX = canStand(x + dx, z) ? x + dx : x;
  const nextZ = canStand(nextX, z + dz) ? z + dz : z;
  return [nextX, nextZ];
}

/** Samples a room's default path at walking pace, in the recorder's format. */
export const defaultTrack = (room) => trackAlong(ROOM_PATHS[room], room);

const STRIDE = 0.17;

export function trackAlong(path, room) {
  const track = [];
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b] = [path[i], path[i + 1]];
    const steps = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / STRIDE);
    const heading = headingTo(...a, ...b);
    for (let s = 0; s < steps; s++) {
      const t = clamp(s / steps, 0, 1);
      track.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), heading, room]);
    }
  }
  return track;
}
