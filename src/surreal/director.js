/** Things that cannot happen, for those who are too anxious to be sure. */
import { random } from '../core/random.js';
import { shuffle } from '../domain/rng.js';
import { handLooksBack, isHandBusy, strangerReaches } from '../hands/first-person.js';
import { murmur } from '../ui/messages.js';
import { moveDoor } from './doors.js';
import { moveSwitch, multiplySwitches } from './switches.js';
import { tiltRoom } from './tilt.js';

/** Each one returns whether it could happen. */
export const SURREAL = {
  moveSwitch,
  moveDoor,
  multiplySwitches,
  tiltRoom,
  ownHand() {
    if (isHandBusy()) return false;
    handLooksBack();
    murmur('whisper.stillHere', 0.25, 0.4);
    return true;
  },
  stranger() {
    strangerReaches();
    return true;
  },
};
const ids = Object.keys(SURREAL);
/** What has not happened yet, in the order in which it is tried. */
let queue = [];

/**
 * Runs the first one that can happen now. The others keep their place, so that something
 * waiting for the player to turn around gets its chance.
 */
export function runSurreal() {
  if (!queue.length) queue = shuffle(ids, random);
  const happens = (id) => SURREAL[id]();
  const next = queue.findIndex(happens);
  if (next >= 0) {
    queue.splice(next, 1);
    return true;
  }
  return shuffle(
    ids.filter((id) => !queue.includes(id)),
    random,
  ).some(happens);
}
