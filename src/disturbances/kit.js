/** How disturbances run and end. */
import { slam, spatial } from '../audio/sounds.js';
import { hiss, tone } from '../audio/synth.js';
import { PI } from '../core/random.js';
import { player } from '../core/state.js';
import { DOOR_PLAN, acrossDoor, doorCentre } from '../domain/building.js';
import { canSee, distanceTo } from '../game/situation.js';
import { doors } from '../world/building.js';
import { drainEye, lockerHand, palmPrints, silhouette } from './props.js';

const HIDDEN = -9;
let running = [];

/** @param {(elapsed: number, dt: number, isOver: boolean) => void} callback */
export const during = (seconds, callback) => running.push({ elapsed: 0, seconds, callback });

export function updateDisturbances(dt) {
  for (const item of running) item.elapsed += dt;
  const [over, ongoing] = [[], []];
  for (const item of running) (item.elapsed < item.seconds ? ongoing : over).push(item);
  running = ongoing;
  for (const { callback, elapsed } of ongoing) callback(elapsed, dt, false);
  for (const { callback, elapsed } of over) callback(elapsed, dt, true);
}

export function stopDisturbances() {
  const interrupted = running;
  running = [];
  for (const { callback, seconds } of interrupted) callback(seconds, 0, true);
  for (const prop of [...palmPrints, drainEye, silhouette]) prop.position.y = HIDDEN;
  lockerHand.removeFromParent?.();
  lockerHand.parent?.remove(lockerHand);
  lockerHand.visible = false;
}

export function pressPalm(index, x, y, z, turn, tilt, side = 1) {
  const print = palmPrints[index];
  print.position.set(x, y, z);
  print.rotation.set(0, turn, tilt);
  print.scale.set(side, 1, 1);
  const ear = spatial(x, z);
  hiss(700, 1.2, 0.09, 0.5 * ear.v, ear.pan, 0.6);
  tone(150, 70, 0.1, 0.5 * ear.v, 'sine', ear.pan, 0.4);
}

/** Someone looks through the glass of a door, and goes away when seen for long enough. */
export const someoneBehindDoor = (index) => () => {
  const door = doors[index];
  if (door.to) return;
  const plan = DOOR_PLAN[index];
  const side = acrossDoor(plan, player.x, player.z) > 0 ? 1 : -1;
  const [centreX, centreZ] = doorCentre(plan);
  const isAlongX = plan.axis === 'x';
  const x = centreX + (isAlongX ? side * 0.045 : 0);
  const z = centreZ + (isAlongX ? 0 : side * 0.045);
  const turn = isAlongX ? (side * PI) / 2 : side > 0 ? 0 : PI;
  let hasAppeared = false;
  let hasGone = false;
  let seenFor = 0;

  const vanish = () => {
    hasGone = true;
    silhouette.position.y = HIDDEN;
  };

  during(16, (_, dt, isOver) => {
    if (hasGone) return;
    if (isOver) {
      vanish();
      return;
    }
    const isSeen = canSee(x, 1.55, z, 0.95);
    // It is never seen arriving.
    if (!hasAppeared && isSeen) return;
    hasAppeared = true;
    silhouette.position.set(x, 1.545, z);
    silhouette.rotation.set(0, turn, 0);
    if (isSeen) {
      if (!seenFor) tone(58, 50, 0.9, 0.4, 'sine', 0, 0.5);
      seenFor += dt;
    }
    if (seenFor > 1.1 || door.to || distanceTo(x, z) < 1.7) {
      vanish();
      const ear = spatial(x, z);
      slam(0.35 * ear.v, ear.pan);
    }
  });
};
