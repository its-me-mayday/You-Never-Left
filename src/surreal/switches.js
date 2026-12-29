/** Switches that are not where they were, and switches that are not there at all. */
import { creak, spatial } from '../audio/sounds.js';
import { hiss } from '../audio/synth.js';
import { PI, random } from '../core/random.js';
import { game, player } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { DRAINED_ROUND } from '../domain/rounds.js';
import { canSee, distanceTo } from '../game/situation.js';
import { isPulling } from '../interactions/pull-switch.js';
import { scene, vec } from '../render/renderer.js';
import { switches } from '../world/switches.js';

/** Other free stretches of wall, by room: [x, z, turn]. */
const OTHER_PLACES = {
  [ROOM.CHANGING]: [
    [-4.13, 5.45, -PI / 2],
    [-12.7, 6.87, PI],
    [-13.87, 1.75, PI / 2],
  ],
  [ROOM.SHOWERS]: [
    [-13.2, -0.13, PI],
    [-11.7, -8.87, 0],
  ],
  [ROOM.POOL]: [
    [0.6, -0.13, PI],
    [-7.87, -5.2, PI / 2],
    [13.87, -4, -PI / 2],
  ],
  [ROOM.PUMPS]: [
    [13.87, 4.6, -PI / 2],
    [4.75, 0.13, 0],
  ],
};
const HEIGHT = 1.3;
const OUT_OF_SIGHT = 0.55;
/** Too close to turn around and find it gone. */
const TOO_CLOSE = 1.6;

const isUnseen = (x, z) => !canSee(x, HEIGHT, z, OUT_OF_SIGHT) && distanceTo(x, z) > TOO_CLOSE;

const isInBasin = (room) => room === ROOM.POOL && game.round === DRAINED_ROUND;

export function moveSwitch() {
  const { room } = player;
  if (game.lightsDone + 1 !== room || isInBasin(room) || isPulling()) return false;
  const { g, p, ry } = switches[room];
  if (!isUnseen(g.position.x, g.position.z)) return false;
  const places = [[p.x, p.z, ry], ...OTHER_PLACES[room]].filter(
    ([x, z]) => Math.hypot(x - g.position.x, z - g.position.z) > 0.5 && isUnseen(x, z),
  );
  if (!places.length) return false;
  const [x, z, turn] = places[Math.floor(random() * places.length)];
  const ear = spatial(x, z);
  hiss(240, 1.2, 1.4, 0.5 * ear.v, ear.pan, 0.8);
  creak(ear.pan);
  g.position.set(x, HEIGHT, z);
  g.rotation.y = turn;
  return true;
}

/** Puts every switch where the electrician left it. */
export function returnSwitches() {
  for (const lamp of switches) {
    if (!lamp) continue;
    lamp.g.position.copy(lamp.p);
    lamp.g.rotation.y = lamp.ry;
  }
}

const COPIES = 11;
/** Copies are gone before one can touch them. */
const ARM_LENGTH = 1.55;
let copies = [];

export function multiplySwitches() {
  const { room } = player;
  if (copies.length || game.lightsDone + 1 !== room || isInBasin(room)) return false;
  const { g } = switches[room];
  copies = Array.from({ length: COPIES }, (_, i) => {
    const copy = g.clone();
    copy.visible = true;
    const column = ((i % 6) - 2.5) * 0.42 + (i > 5 ? 0.2 : 0);
    const offset = vec(column || 0.2, i > 5 ? 0.62 : -0.62, 0).applyQuaternion(g.quaternion);
    copy.position.add(offset);
    copy.rotation.z = (random() - 0.5) * 0.5;
    scene.add(copy);
    return copy;
  });
  return true;
}

export function clearCopies() {
  copies.forEach((copy) => scene.remove(copy));
  copies = [];
}

export function animateCopies() {
  if (!copies.length) return;
  const { x, z } = copies[0].position;
  if (distanceTo(x, z) < ARM_LENGTH || player.room !== game.lightsDone + 1) clearCopies();
}
