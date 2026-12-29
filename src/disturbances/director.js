/** Decides when something disturbing happens, and which one, without repeating itself. */
import { random } from '../core/random.js';
import { after, game, isMode, view, worry } from '../core/state.js';
import { SHOCK } from '../domain/anxiety.js';
import { ROOM, isInsideBasin } from '../domain/building.js';
import { DARK_ROUND } from '../domain/rounds.js';
import { ShuffleBag } from '../domain/shuffle-bag.js';
import { distanceTo } from '../game/situation.js';
import { rooms } from '../world/building.js';
import { DISTURBANCES } from './catalogue.js';
import { updateDisturbances } from './kit.js';
import { animateSplash } from './props.js';

const BALL_RADIUS = 0.17;
const LAST_WITH_DISTURBANCES = DARK_ROUND;

const bags = Object.values(DISTURBANCES).map((list) => new ShuffleBag(list, { random }));

export function runDisturbance(room, index) {
  worry(SHOCK.disturbance);
  (index === undefined ? bags[room].draw() : DISTURBANCES[room][index])();
}

/** Rooms that have started over are busier. */
export function scheduleDisturbances(room, repeats) {
  if (game.round > LAST_WITH_DISTURBANCES) return;
  const first = repeats ? 2.2 : 4.5 + random() * 3;
  const second = first + 9 + random() * 4;
  const moments = repeats ? [first, second, first + 20] : [first, second];
  for (const moment of moments)
    after(moment, () => isMode('play', 'doc') && !game.isSheltered && runDisturbance(room));
}

export function animateDisturbances(dt) {
  updateDisturbances(dt);
  animateSplash(dt);
  if (!rooms[ROOM.POOL].g.visible) return;
  const { flags, divingBoard, ball } = rooms[ROOM.POOL];
  const { clock } = view;
  for (const flag of flags) {
    flag.rotation.x = 0.12 * Math.sin(clock * 1.3 + flag.ph) + 0.05 * Math.sin(clock * 3.1 + flag.ph * 2);
  }
  divingBoard.k = (divingBoard.k ?? 0) * Math.exp(-dt * 2.4);
  divingBoard.rotation.x = Math.sin(clock * 17) * divingBoard.k * 0.5;
  rollBall(ball, dt);
}

const isOffTheFloor = (x, z) => x < -7.5 || x > 13.5 || z > -0.4 || z < -16;

/** It bounces off walls and feet, and stops at the edge of the water. */
function rollBall(ball, dt) {
  if (ball.v.lengthSq() < 0.002) return;
  const x = ball.position.x + ball.v.x * dt;
  const z = ball.position.z + ball.v.z * dt;
  if (isInsideBasin(x, z)) ball.v.set(0, 0, 0);
  else if (isOffTheFloor(x, z) || distanceTo(x, z) < 0.55) ball.v.multiplyScalar(-0.25);
  else {
    ball.rotation.z -= (ball.v.x * dt) / BALL_RADIUS;
    ball.rotation.x += (ball.v.z * dt) / BALL_RADIUS;
    ball.position.x = x;
    ball.position.z = z;
  }
  ball.v.multiplyScalar(Math.exp(-dt * 0.22));
}
