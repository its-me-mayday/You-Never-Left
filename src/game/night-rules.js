/**
 * After the first night, each night has one rule of its own. A rule has `enter(room)`, when a
 * room begins, and `update(dt)`; what it changes elsewhere is asked for with `hasRule`.
 */
import { figures, placeFigure } from '../actors/statues.js';
import { breath, step } from '../audio/sounds.js';
import { random } from '../core/random.js';
import { after, game, player, view, worry } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { angleDelta, clamp, headingTo, portion } from '../domain/math.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { moveSwitch } from '../surreal/switches.js';
import { tiltRoom } from '../surreal/tilt.js';
import { tonight } from './progress.js';

export const hasRule = (id) => tonight.plan?.rule === id;

/** Seconds a torch lasts, and how much of it is left when it is flat. */
const BATTERY_SECONDS = 75;
const FLAT = 0.12;
const LIES = [
  () => (view.reflectionLag = 1.6),
  () => (view.mirrorTurnsBack = true),
  () => (view.noReflection = true),
  () => {},
];
const A_LIE = 5;
const A_STEP = 0.52;
/** A figure that no scene uses. */
const GUEST = 13;
/** Where the guest stands, by room. */
const GUEST_PLACES = [null, [-13.1, 6.1], [-13.2, -8.2], [13, -16.6], [13.2, 5.4]];
const MOST_IT_CAN_TURN = 1.3;

const every = (seconds, run) => {
  const again = () => {
    run();
    after(seconds, again);
  };
  after(seconds, again);
};

function tellTruth(lag) {
  view.reflectionLag = lag;
  view.mirrorTurnsBack = view.noReflection = false;
}

let steps = 0;

const RULES = {
  torch: {
    update: () => (view.torch = clamp(1 - game.roomTime / BATTERY_SECONDS, FLAT, 1)),
  },
  mirrors: {
    enter(room) {
      if (room !== ROOM.CHANGING) return;
      const lag = view.reflectionLag;
      every(A_LIE, () => {
        tellTruth(lag);
        LIES[Math.floor(random() * LIES.length)]();
      });
    },
  },
  followed: {
    /** Someone walks when the player walks, always a little behind. */
    update(dt) {
      if (player.speed < 0.5) return;
      steps += dt;
      if (steps < A_STEP) return;
      steps = 0;
      const side = Math.sin(game.time * 0.4) * 0.8;
      step(0.24, side, 1, 0.19);
      if (random() < 0.04) breath(0.16, side);
    },
  },
  switches: {
    enter: () => every(9, moveSwitch),
  },
  leaning: {
    enter: () => {
      after(3, tiltRoom);
      every(16, tiltRoom);
    },
  },
  company: {
    enter(room) {
      const [x, z] = GUEST_PLACES[room];
      placeFigure(GUEST, x, z, headingTo(x, z, player.x, player.z));
    },
    /** It never moves. Only its head does. */
    update(dt) {
      const guest = figures[GUEST];
      if (!guest.visible) return;
      const { x, z } = guest.position;
      const wanted = clamp(
        angleDelta(guest.rotation.y, headingTo(x, z, player.x, player.z)),
        -MOST_IT_CAN_TURN,
        MOST_IT_CAN_TURN,
      );
      guest.head.rotation.y += (wanted - guest.head.rotation.y) * portion(2.5, dt);
      worry(0.0015 * dt);
    },
  },
};

export function applyRule(room) {
  RULES[tonight.plan?.rule]?.enter?.(room);
}

export function updateRule(dt) {
  if (game.round < LAST_ROUND) RULES[tonight.plan?.rule]?.update?.(dt);
}
