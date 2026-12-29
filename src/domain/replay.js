/** Records how the player moves, so that the double can do it again. */
import { defaultTrack, ROOM, trackAlong } from './building.js';
import { hypot } from './math.js';

export const SAMPLES_PER_SECOND = 10;
const MIN_VISIT = 8;
const MIN_TRACK = 25;

const round2 = (n) => +n.toFixed(2);

/** One sample is [x, z, heading, room]. */
export class Recorder {
  #elapsed = 0;
  samples = [];

  record(dt, { x, z, yaw, room }) {
    this.#elapsed += dt;
    if (this.#elapsed < 1 / SAMPLES_PER_SECOND) return;
    this.#elapsed = 0;
    this.samples.push([round2(x), round2(z), round2(yaw), room]);
  }
}

/** The last uninterrupted visit to `room`, or its default path when there is too little to replay. */
export function lastVisit(samples, room) {
  if (!samples) return defaultTrack(room);
  let end = samples.length - 1;
  while (end >= 0 && samples[end][3] !== room) end--;
  if (end < MIN_VISIT) return defaultTrack(room);
  let start = end;
  while (start > 0 && samples[start - 1][3] === room) start--;
  const visit = samples.slice(start, end + 1);
  return visit.length < MIN_TRACK ? defaultTrack(room) : visit;
}

/** Index from which `distance` metres of the track are left to walk. */
export function indexBeforeEnd(track, distance) {
  let index = track.length - 1;
  let left = 0;
  while (index > 0 && left < distance) {
    left += hypot(track[index][0] - track[index - 1][0], track[index][1] - track[index - 1][1]);
    index--;
  }
  return index;
}

const MIN_WALK = 12;

/** The first steps of a recording, up to the first door. */
export function arrivalTrack(samples) {
  const end = samples ? samples.findIndex(([, , , room]) => room !== ROOM.LOBBY) : -1;
  return end < MIN_VISIT ? defaultTrack(ROOM.LOBBY) : samples.slice(0, end);
}

const RETURN_PATH = [
  [3.4, 5.2],
  [1, 4],
  [-1.5, 1],
];

/** The last steps of a recording, from the last door to the phone. */
export function returnTrack(samples = []) {
  const start = samples.findLastIndex(([, , , room]) => room !== ROOM.LOBBY) + 1;
  const visit = samples.slice(start);
  return visit.length > MIN_WALK ? visit : trackAlong(RETURN_PATH, ROOM.LOBBY);
}
