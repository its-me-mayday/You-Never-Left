import { clack, creak, slam, spatial } from '../audio/sounds.js';
import { PI } from '../core/random.js';
import { after, game } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { DARK_ROUND, DRAINED_ROUND } from '../domain/rounds.js';
import { sky, water } from '../render/reflections.js';
import { doors } from './building.js';
import { lockers } from './changing-room.js';
import { LAMP, LEVER_OFF, LEVER_ON, switches } from './switches.js';

export function setDoor(i, o, loud) {
  const d = doors[i];
  if (d.to === o) {
    return;
  }
  d.to = o;
  const m = (d.a + d.b) / 2;
  const s = d.axis === 'x' ? spatial(d.c, m) : spatial(m, d.c);
  if (o) {
    creak(s.pan);
  } else {
    (loud ? slam : clack)(0.8, s.pan);
  }
}
/** Shuts a door at once, without a sound. */
export function shutDoor(index) {
  doors[index].to = 0;
  doors[index].o = 0;
}

export function resetLockers() {
  lockers.forEach((locker) => {
    locker.to = 0;
    locker.rotation.y = 0;
  });
  lockers[4].to = -0.35;
}

export const leverAngle = (isOn) => (isOn ? LEVER_ON : LEVER_OFF);

export function resetSwitch(room) {
  const lamp = switches[room];
  if (!lamp) return;
  lamp.led.material.color.set(LAMP.TODO);
  lamp.lever.to = leverAngle(game.round !== DARK_ROUND);
  lamp.lever.rotation.x = lamp.lever.to;
}

/** Moves the water, and the switch that goes down with it. */
export function setWaterLevel(round) {
  const isDrained = round === DRAINED_ROUND;
  sky.visible = isDrained;
  water.visible = !isDrained;
  const { g, conduit } = switches[ROOM.POOL];
  conduit.visible = !isDrained;
  if (isDrained) {
    g.position.set(9.93, -0.85, -9);
    g.rotation.y = -PI / 2;
  } else {
    g.position.set(10.4, 1.3, -0.13);
    g.rotation.y = PI;
  }
}

/** Deals with the light of a room; the next door opens, unless the scene keeps it closed. */
export function flipSwitch(room, byDouble = false) {
  if (game.lightsDone >= room) return;
  game.lightsDone = room;
  const lamp = switches[room];
  const turnsOn = game.round === DARK_ROUND;
  clack(0.9, spatial(lamp.g.position.x, lamp.g.position.z).pan);
  lamp.lever.to = leverAngle(turnsOn);
  lamp.led.material.color.set(LAMP.DONE);
  game.lit[room] = turnsOn ? 1 : 0;
  game.scene?.onSwitch?.(byDouble);
  if (!game.scene?.keepsDoorClosed) after(1.1, () => setDoor(room, 1));
}
