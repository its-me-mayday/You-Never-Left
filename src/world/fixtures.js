/** Doors, lockers, fan, showers and lane ropes in motion. */
import { random } from '../core/random.js';
import { game, player, view } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { Weighted, lerp, portion } from '../domain/math.js';
import { DRAINED_ROUND } from '../domain/rounds.js';
import { doors } from './building.js';
import { lockers } from './changing-room.js';
import { laneRopes } from './pool.js';
import { fan } from './pump-room.js';
import { animateStashes } from './stashes.js';
import { switches } from './switches.js';
import { drops } from './traces.js';

const DROP_HEIGHT = 2.2;
const FAN_SPEED = [0, 1.9, 1.9, -2.2, 0.5, 1.9];

export function animateFixtures(dt) {
  animateDoors(dt);
  animateLockers(dt);
  animateLevers(dt);
  animateStashes(dt);
  fan.rotation.z += dt * FAN_SPEED[game.round] * fan.power;
  animateDrops(dt);
  // In the third round the water is up on the ceiling, and the ropes are too.
  const isDrained = game.round === DRAINED_ROUND;
  laneRopes.position.y = isDrained ? 5.4 : 0;
  laneRopes.visible = !(isDrained && view.underwater);
}

function animateDoors(dt) {
  for (const door of doors) {
    // Someone else may have put it somewhere at once.
    const weighted = (door.weighted ??= new Weighted());
    if (Math.abs(weighted.value - door.o) > 0.001) weighted.jumpTo(door.o);
    door.o = weighted.follow(door.to, door.to ? 0.75 : 0.18, dt);
    door.h.rotation.y = door.base + door.sgn * door.o * 1.65 * (door.axis === 'x' ? -1 : 1);
  }
}

/** A lever snaps, unless a hand is holding it. */
function animateLevers(dt) {
  for (const lamp of switches) {
    if (!lamp || lamp.lever.isHeld) continue;
    lamp.lever.rotation.x = lerp(lamp.lever.rotation.x, lamp.lever.to, portion(18, dt));
  }
}

function animateLockers(dt) {
  for (const locker of lockers) {
    if (locker.shake > 0) {
      locker.shake -= dt;
      locker.rotation.y = Math.sin(view.clock * 70) * 0.06;
    } else {
      const weighted = (locker.weighted ??= new Weighted());
      if (Math.abs(weighted.value - locker.rotation.y) > 0.001) weighted.jumpTo(locker.rotation.y);
      locker.rotation.y = weighted.follow(locker.to ?? 0, 0.34, dt);
    }
  }
}

/** `drops.on` has one bit for each running shower; `drops.dir` is 1 when the water goes up. */
function animateDrops(dt) {
  drops.visible = Boolean(drops.on) && (player.room === ROOM.CHANGING || player.room === ROOM.SHOWERS);
  if (!drops.visible) return;
  const position = drops.geometry.attributes.position;
  const step = drops.dir * dt * (drops.dir > 0 ? 1.5 : 4.5);
  for (let i = 0; i < position.count; i++) {
    const isRunning = drops.on & (1 << (i % 4));
    const y = position.getY(i);
    if (!isRunning) position.setY(i, -5);
    else if (y < -1) position.setY(i, random() * DROP_HEIGHT);
    else position.setY(i, (y + step + DROP_HEIGHT) % DROP_HEIGHT);
  }
  position.needsUpdate = true;
}
