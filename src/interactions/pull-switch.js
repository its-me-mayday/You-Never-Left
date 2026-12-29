/**
 * The hand that pulls a light switch. Control comes back as soon as the lever has moved;
 * what happens to the switch afterwards never stops the player.
 */
import * as THREE from 'three';
import { breath, clack, creak, slam, spatial, sting } from '../audio/sounds.js';
import { hiss, tone } from '../audio/synth.js';
import { PI, random } from '../core/random.js';
import { game, player } from '../core/state.js';
import { pressPalm } from '../disturbances/kit.js';
import { FIRST_TOUCHED_PALM, palmPrints } from '../disturbances/props.js';
import { angleDelta, headingTo, lerp, smoothstep } from '../domain/math.js';
import { ShuffleBag } from '../domain/shuffle-bag.js';
import { camera, vec } from '../render/renderer.js';
import { glitch } from '../ui/messages.js';
import { rightHand } from '../vending/props.js';
import { HAND_TURN, cameraPointToWorld } from '../vending/steps.js';
import { flipSwitch, leverAngle } from '../world/controls.js';
import { LEVER_OFF, LEVER_ON, switches } from '../world/switches.js';
import { cues, react } from './kit.js';
import { aimArm, arms, eye, streaks, throwSparks } from './props.js';

const REACHED = 0.5;
const PULLED = 0.95;
const GONE = 1.5;
/** How far from the wall one stands to pull. */
const ARM_LENGTH = 0.74;

/** The pull in progress, or null. */
let pull = null;

const local = (s, x, y, z) => vec(x, y, z).applyQuaternion(s.g.quaternion).add(s.g.position);
const direction = (s, x, y, z) => vec(x, y, z).applyQuaternion(s.g.quaternion);

/** The lever fights back: it slips up twice before giving in. */
const RESISTING = [
  [0, 0],
  [0.35, 0.45],
  [0.5, 0.1],
  [0.85, 0.7],
  [1, 0.3],
  [1.3, 1],
];
function resistance(t) {
  const next = RESISTING.findIndex(([at]) => at >= t);
  if (next < 0) return 1;
  if (!next) return 0;
  const [[t0, a], [t1, b]] = [RESISTING[next - 1], RESISTING[next]];
  return lerp(a, b, smoothstep(t0, t1, t));
}

/** Another hand comes out of the wall and holds the bar with the player's. */
function strangerHand(s) {
  const [arm] = arms;
  aimArm(arm, direction(s, -0.15, 0.25, -1), direction(s, 0, -1, 0.2));
  react(
    2.6,
    (t) => {
      const out = smoothstep(0.1, 0.4, t) * (1 - smoothstep(1.7, 2.3, t));
      const bar = s.grip.getWorldPosition(vec(0, 0, 0));
      arm.visible = out > 0.02;
      arm.position.copy(bar).add(direction(s, -0.05, 0.045, lerp(-0.4, 0.03, out)));
    },
    () => (arm.visible = false),
  );
}

/** The pilot lamp was an eye all along. */
function lampEye(s) {
  const sounds = cues([
    [0.7, () => sting(0.14)],
    [3.6, () => clack(0.3)],
  ]);
  eye.quaternion.copy(s.g.quaternion);
  eye.position.copy(local(s, 0.09, 0.205, 0.062));
  react(
    4,
    (t) => {
      sounds(t);
      eye.visible = t > 0.6 && t < 3.7;
      eye.scale.set(0.62, 0.62 * smoothstep(0.6, 0.9, t) * (t % 1.7 < 0.1 ? 0.06 : 1) + 0.001, 1);
    },
    () => {
      eye.visible = false;
      eye.quaternion.identity();
    },
  );
}

/** Something black runs out of the box and down the wall. */
function leak(s) {
  const lines = streaks.map((_, i) => [
    (i - 3) * 0.036 + (random() - 0.5) * 0.04,
    0.2 + random() * 0.8,
    random() * 1.6,
    0.4 + random() * 0.8,
  ]);
  const sounds = cues([0.4, 1, 1.5, 2.3].map((at) => [at, () => hiss(500, 1, 0.16, 0.3, 0, 0.5)]));
  streaks.forEach((streak, i) => {
    streak.quaternion.copy(s.g.quaternion);
    streak.position.copy(local(s, lines[i][0], -0.245, -0.004 + i * 0.0004));
  });
  react(
    12,
    (t) => {
      sounds(t);
      streaks.forEach((streak, i) => {
        const [, length, delay, width] = lines[i];
        const run = 1 - Math.exp(-Math.max(0, t - delay - 0.3) * 0.7);
        streak.visible = run > 0 && t < 11.8;
        streak.scale.set(width * (1 - run * 0.4), 0.001 + run * length, 1);
      });
    },
    () => streaks.forEach((streak) => (streak.visible = false)),
  );
}

/** Prints of fingers that are not the player's, all around the plate. */
function fingers(s) {
  const turn = s.g.rotation.y;
  const places = [
    [-0.27, 0.12],
    [0.28, -0.06],
    [-0.25, -0.2],
    [0.24, 0.24],
    [0.02, -0.4],
  ];
  const press = cues(
    places.map(([x, y], i) => [
      0.6 + i * 0.32,
      () => {
        const p = local(s, x, y, -0.002);
        pressPalm(FIRST_TOUCHED_PALM + i, p.x, p.y, p.z, turn, (random() - 0.5) * 1.2, i % 2 ? 1 : -1);
      },
    ]),
  );
  react(9, press, () => palmPrints.slice(FIRST_TOUCHED_PALM).forEach((print) => (print.position.y = -9)));
}

/** Once the player has let go, the lever tries to go back on its own. */
function lever(s) {
  const right = s.lever.to;
  const wrong = right === LEVER_ON ? LEVER_OFF : LEVER_ON;
  const moves = cues([
    [1.6, () => creak(spatial(s.g.position.x, s.g.position.z).pan)],
    [
      3.2,
      () => {
        s.lever.to = right;
        slam(0.6, spatial(s.g.position.x, s.g.position.z).pan);
        throwSparks(s.g);
        glitch(0.25, 0.4);
      },
    ],
  ]);
  react(
    3.6,
    (t) => {
      if (t > 1.6 && t < 3.2)
        s.lever.to = lerp(right, wrong, 0.75 * smoothstep(1.6, 3.1, t) + 0.02 * Math.sin(t * 50));
      moves(t);
    },
    () => (s.lever.to = right),
  );
}

/** `before` ones start as the hand arrives, the others once the lever has moved. */
export const TWISTS = {
  resist: { seconds: 1.3, before: () => breath(0.4, 0.3) },
  otherHand: { seconds: 0.75, before: strangerHand },
  lampEye: { after: lampEye },
  leak: { after: leak },
  fingers: { after: fingers },
  lever: { after: lever },
};
const bag = new ShuffleBag(Object.keys(TWISTS), { random });

/** Set by the tests to try one twist. */
let forced = null;
export const forceTwist = (id) => (forced = id);

export function pullSwitch(room) {
  const s = switches[room];
  const id = forced ?? bag.draw();
  const at = local(s, 0.1, 0, ARM_LENGTH);
  game.mode = 'held';
  s.lever.isHeld = true;
  pull = {
    s,
    room,
    twist: TWISTS[id],
    id,
    time: 0,
    from: [player.x, player.z, player.yaw, player.pitch],
    to: [at.x, at.z],
    seconds: TWISTS[id].seconds ?? PULLED - REACHED,
    hasStarted: false,
    hasFlipped: false,
  };
}

export const isPulling = () => pull !== null;

/** Lets go at once, when the room or the game changes. */
export function releaseSwitch() {
  if (!pull) return;
  pull.s.lever.isHeld = false;
  rightHand.visible = false;
  pull = null;
}

function facePull() {
  const { s, from, to, time } = pull;
  const k = smoothstep(0, REACHED, time);
  player.x = lerp(from[0], to[0], k);
  player.z = lerp(from[1], to[1], k);
  const { x, y, z } = s.g.position;
  player.yaw = from[2] + angleDelta(from[2], headingTo(...to, x, z)) * k;
  player.pitch = lerp(from[3], Math.atan2(y - player.y - 1.62, ARM_LENGTH) * 0.8, k);
}

/** The arm comes from below, on the player's side. */
function gripTurn(s) {
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0.18, 0));
  const palmDown = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, PI / 2));
  return s.g.quaternion.clone().multiply(turn).multiply(palmDown).multiply(HAND_TURN);
}

function placeHand(k) {
  const { s } = pull;
  const bar = s.grip.getWorldPosition(vec(0, 0, 0)).add(direction(s, 0.03, 0, 0));
  camera.updateMatrixWorld();
  rightHand.visible = k > 0.01;
  rightHand.I.visible = false;
  rightHand.G.visible = true;
  rightHand.position.lerpVectors(cameraPointToWorld(0.3, -0.6, -0.25), bar, k);
  rightHand.quaternion.copy(gripTurn(s));
}

function moveLever() {
  const { s, time, seconds, id } = pull;
  const start = leverAngle(game.round !== 4);
  const end = leverAngle(game.round === 4);
  const t = time - REACHED;
  const k = id === 'resist' ? resistance(t) : smoothstep(0, seconds, t);
  s.lever.rotation.x = lerp(start, end, k);
}

function flip() {
  const { s, room, twist } = pull;
  pull.hasFlipped = true;
  s.lever.isHeld = false;
  throwSparks(s.g);
  tone(90, 45, 0.3, 0.5, 'square', 0, 0.5);
  game.mode = 'play';
  flipSwitch(room);
  twist.after?.(s);
}

export function moveToSwitch(dt) {
  if (!pull) return;
  pull.time += dt;
  if (!pull.hasFlipped) facePull();
}

/** After the camera is in place, since the hand comes from there. */
export function animatePull() {
  if (!pull) return;
  const { s, twist, time, seconds } = pull;
  const done = REACHED + seconds;
  if (time >= REACHED && !pull.hasStarted) {
    pull.hasStarted = true;
    clack(0.3);
    twist.before?.(s);
  }
  if (!pull.hasFlipped) moveLever();
  placeHand(smoothstep(0.05, REACHED, time) * (1 - smoothstep(done + 0.08, done + GONE - PULLED, time)));
  if (time >= done && !pull.hasFlipped) flip();
  if (time > done + GONE - PULLED) releaseSwitch();
}
