/** Knocking on the glass of the booth: the player's knuckles, then someone else's from inside. */
import { animateHuman, createHuman } from '../actors/human.js';
import { caretaker } from '../actors/statues.js';
import { breath, slam, sting } from '../audio/sounds.js';
import { hiss, tone } from '../audio/synth.js';
import { PI } from '../core/random.js';
import { game, player } from '../core/state.js';
import { pressPalm } from '../disturbances/kit.js';
import { FIRST_TOUCHED_PALM, palmPrints } from '../disturbances/props.js';
import { angleDelta, clamp, lerp, smootherstep, smoothstep } from '../domain/math.js';
import { knockWith } from '../hands/first-person.js';
import { glitch } from '../ui/messages.js';
import { gripGeometry } from '../vending/props.js';
import { cues, react } from './kit.js';

/** The pane on the side of the lobby. */
const GLASS_X = 0.99;
const STANDING = 0.6;
const GET_CLOSE = 0.55;
const KNOCK_TIMES = [0.75, 1.07, 1.39];
const LET_GO = 1.95;

/** The walk up to the glass, or null. */
let visit = null;

function knockSound(volume, pan = 0) {
  tone(1150, 820, 0.05, 0.22 * volume, 'triangle', pan, 0.35);
  tone(310, 190, 0.09, 0.5 * volume, 'sine', pan, 0.3);
  hiss(2300, 2, 0.05, 0.3 * volume, pan, 0.3);
}

/** @param {() => void} onDone called when the player has knocked and has control again */
export function knockOnGlass(onDone) {
  const z = clamp(player.z, 0.6, 2.1);
  game.mode = 'held';
  visit = {
    time: 0,
    from: [player.x, player.z, player.yaw, player.pitch],
    to: [GLASS_X - STANDING, z],
    onDone,
  };
  knockWith(KNOCK_TIMES, () => knockSound(1));
}

export function stopKnocking() {
  visit = null;
  visitor.visible = false;
}

export function moveToGlass(dt) {
  if (!visit) return;
  visit.time += dt;
  const { time, from, to, onDone } = visit;
  const k = smootherstep(0, GET_CLOSE, time);
  player.x = lerp(from[0], to[0], k);
  player.z = lerp(from[1], to[1], k);
  player.yaw = from[2] + angleDelta(from[2], -PI / 2) * k;
  player.pitch = lerp(from[3], -0.06, k);
  if (time < LET_GO) return;
  visit = null;
  game.mode = 'play';
  onDone();
}

/** Whoever answers has a body that moves, with a closed right hand. */
const visitor = createHuman();
visitor.visible = false;
const openHand = visitor.AR.k.children.find((child) => child.isMesh);
const fingers = openHand.geometry;

const HIS_KNOCKS = [1.55, 2.05, 2.55];
const HE_SLAMS = 3.5;
const HE_GOES = 4.9;
const HIS_X = 1.47;

/** 1 when the knuckles touch the glass, 0 when they are away from it. */
const blow = (t, at) => smoothstep(at - 0.2, at, t) * (1 - smoothstep(at + 0.015, at + 0.2, t));

function moveVisitor(t, dt) {
  const near = HIS_KNOCKS.reduce((most, at) => Math.max(most, blow(t, at)), 0);
  const raised = smootherstep(0.9, 1.35, t);
  const both = smoothstep(HE_SLAMS - 0.16, HE_SLAMS, t);
  animateHuman(visitor, dt, 0, { tilt: 0.16 * raised + 0.24 * both });
  const { AL, AR } = visitor;
  // The forearm does the work, and the shoulder follows a little.
  AR.a.rotation.x = lerp(AR.a.rotation.x, lerp(1.02 + 0.2 * near, 1.62, both), raised);
  AR.k.rotation.x = lerp(AR.k.rotation.x, lerp(1.72 - 0.55 * near, 0.32, both), raised);
  AR.a.rotation.z = lerp(AR.a.rotation.z, 0.02 + 0.1 * both, raised);
  AL.a.rotation.x = lerp(AL.a.rotation.x, 1.62, both);
  AL.k.rotation.x = lerp(AL.k.rotation.x, 0.32, both);
  AL.a.rotation.z = lerp(AL.a.rotation.z, -0.12, both);
  visitor.tr.rotation.x -= 0.1 * both;
  openHand.geometry = both > 0.3 ? fingers : gripGeometry;
}

const touchPalm = (i, ...place) => pressPalm(FIRST_TOUCHED_PALM + i, ...place);

/** Silence, then he is there, and he knocks back. */
export function answerFromInside() {
  if (!caretaker.visible) return;
  const z = clamp(player.z, 0.6, 2.1);
  const moments = cues([
    [
      0.75,
      () => {
        glitch(0.16, 0.35);
        caretaker.visible = false;
        visitor.visible = true;
        visitor.position.set(HIS_X, 0, z + 0.12);
        visitor.rotation.y = PI / 2;
        breath(0.3, 0.2);
      },
    ],
    ...HIS_KNOCKS.map((at) => [at, () => knockSound(0.9, 0.15)]),
    [
      HE_SLAMS,
      () => {
        slam(1);
        sting(0.5);
        glitch(0.3, 0.8);
        touchPalm(0, 0.972, 1.38, z - 0.1, -PI / 2, 0.12, 1);
        touchPalm(1, 0.972, 1.38, z + 0.34, -PI / 2, -0.12, -1);
      },
    ],
    [HE_GOES, leave],
  ]);
  let hasLeft = false;
  function leave() {
    if (hasLeft) return;
    hasLeft = true;
    visitor.visible = false;
    caretaker.visible = game.round < 5;
    glitch(0.3, 0.5);
  }
  react(
    8,
    (t, dt) => {
      moments(t);
      if (visitor.visible) moveVisitor(t, dt);
    },
    () => {
      leave();
      openHand.geometry = fingers;
      palmPrints.slice(FIRST_TOUCHED_PALM).forEach((print) => (print.position.y = -9));
    },
  );
}
