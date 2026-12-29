/**
 * The caretaker's own hands: a torch in the left one, the right one free to touch things.
 * They are modelled in the space of the camera, small and close, so that they do not go
 * through the walls.
 */
import * as THREE from 'three';
import { handGeometries } from '../actors/anatomy.js';
import { skinMaterial } from '../actors/skin.js';
import { PI } from '../core/random.js';
import { game, isMode, player, view } from '../core/state.js';
import { Weighted, angleDelta, clamp, lerp, portion, smootherstep, smoothstep } from '../domain/math.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { buildFlashlight } from '../graphics/flashlight.js';
import { buildHeadphones } from '../graphics/headphones.js';
import { cues } from '../interactions/kit.js';
import { aimArm } from '../interactions/props.js';
import { isPulling } from '../interactions/pull-switch.js';
import { phoneCall } from '../phone/phone-call.js';
import { materials, phong } from '../render/materials.js';
import { camera, scene, vec } from '../render/renderer.js';
import { addSleeve, gripGeometry, leftHand, rightHand } from '../vending/props.js';
import { vending } from '../vending/steps.js';
import { addMesh } from '../world/primitives.js';
import { buildCupInHand } from './cup-grip.js';

const SCALE = 0.55;
const FAR_BELOW = -0.2;

const viewModel = new THREE.Group();
scene.add(viewModel);

const cylinder = (r0, r1, h, n = 20) => new THREE.CylinderGeometry(r0, r1, h, n);

/** A closed hand around something: its origin is what it holds, whose axis is z. */
function buildFist() {
  const fist = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.set(0.046, 0.076, 0);
  addMesh(inner, gripGeometry, skinMaterial(), 0, 0, 0, false);
  addSleeve(inner, 1).rotation.set(-0.3, 0, -0.12);
  fist.add(inner);
  return fist;
}

function buildWalkman() {
  const walkman = new THREE.Group();
  const shell = phong({ color: 0xe8b828, shininess: 70, specular: 0x666666 });
  addMesh(walkman, new THREE.BoxGeometry(0.03, 0.085, 0.12), shell, 0, 0, 0, false);
  addMesh(walkman, new THREE.BoxGeometry(0.004, 0.045, 0.08), materials.dark, 0.016, 0.008, 0, false);
  const reels = [-0.02, 0.02].map((z) => {
    const reel = addMesh(walkman, cylinder(0.011, 0.011, 0.005, 6), materials.white, 0.018, 0.008, z, false);
    reel.rotation.z = PI / 2;
    return reel;
  });
  for (const z of [-0.035, -0.012, 0.012]) {
    addMesh(walkman, new THREE.BoxGeometry(0.018, 0.008, 0.016), materials.black, 0, 0.046, z, false);
  }
  // It lies in the palm, looking up.
  walkman.position.set(-0.042, -0.075, 0);
  walkman.rotation.set(PI / 2, 0, PI);
  return { walkman, reels };
}

const left = new THREE.Group();
const right = new THREE.Group();
/** The left hand is the mirror image of a right one. */
const mirrored = new THREE.Group();
mirrored.scale.x = -1;
mirrored.add(left);
viewModel.add(mirrored, right);

const { flashlight, lens } = buildFlashlight();
left.add(buildFist(), flashlight);

const openHand = new THREE.Group();
addMesh(openHand, handGeometries[1], skinMaterial(), 0, 0, 0, false);
addSleeve(openHand, 1).rotation.set(0.12, 0, -0.05);
const fist = buildFist();
const { holder: cup, setTea } = buildCupInHand();
const { walkman, reels } = buildWalkman();
right.add(openHand, fist, cup, walkman);

/** The headphones, with a hand on each side. */
const headset = new THREE.Group();
const { headphones, setOpen } = buildHeadphones();
const holders = [-1, 1].map((side) => {
  const holder = new THREE.Group();
  holder.scale.x = side;
  const hand = new THREE.Group();
  addMesh(hand, gripGeometry, skinMaterial(), 0, 0, 0, false);
  addSleeve(hand, 1).rotation.set(0.1, 0, -0.1);
  holder.add(hand);
  headset.add(holder);
  return { holder, hand };
});
headset.add(headphones);
headset.visible = false;
viewModel.add(headset);

/** Someone else's, for when it gets worse. */
const stranger = new THREE.Group();
addMesh(stranger, handGeometries[1], skinMaterial(), 0, 0, 0, false);
addSleeve(stranger, 1).rotation.set(0.1, 0, 0);
stranger.visible = false;
viewModel.add(stranger);
for (const group of [left, right, stranger, headset]) group.scale.setScalar(SCALE);

/** Turns a closed hand: `elbow` is where the arm goes, `axis` where what it holds points. */
const turnFist = (elbow, axis) => {
  const z = axis.clone().normalize();
  const y = elbow.clone().addScaledVector(z, -z.dot(elbow)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z),
  );
};
const turnOpen = (elbow, palm) => {
  const holder = new THREE.Object3D();
  aimArm(holder, elbow, palm);
  return holder.quaternion.clone();
};

const TORCH_TURN = turnFist(vec(0.3, -0.9, 0.35), vec(-0.05, 0.1, -1));
const REST_TURN = turnOpen(vec(0.34, -0.62, 0.72), vec(-0.75, -0.6, -0.1));
const REACH_TURN = turnOpen(vec(0.35, -0.42, 0.85), vec(-0.25, -0.95, -0.2));
const FACE_TURN = turnOpen(vec(0.12, -1, 0.16), vec(-0.15, 0.1, 1));
/** The palm looks left and towards the face, the index is near the rim. */
const CUP_TURN = turnFist(vec(0.5, -0.3, 0.8), vec(0, -1, 0.06));
const TAPE_TURN = turnOpen(vec(0.5, -0.5, 0.7), vec(-0.1, 0.7, 0.7));

holders.forEach(({ hand }) => {
  hand.quaternion.copy(turnOpen(vec(0.55, -0.8, 0.25), vec(-1, -0.1, 0)));
  hand.position.set(0.03, 0.075, 0.005).applyQuaternion(hand.quaternion);
});

/** What the right hand is doing: `null` or `{ name, time, seconds, update }`. */
let gesture = null;
/** Where the headphones are, while they are in the hands. */
let headsetPose = null;
const now = { position: vec(0, -0.3, -0.3), turn: REST_TURN.clone() };
/** The hand has a weight, so it does not change direction in an instant. */
const axes = ['x', 'y', 'z'].map((axis) => ({ axis, weighted: new Weighted(now.position[axis]) }));
const sway = { x: new Weighted(), y: new Weighted(), stride: new Weighted() };
const target = { position: vec(0, 0, 0), turn: REST_TURN.clone() };
let lowered = 1;
let stowed = 0;
let strangerTime = Infinity;
const inertia = { yaw: 0, pitch: 0, lastYaw: 0, lastPitch: 0 };

/** Where the edges of the picture are at the distance of the hands. */
function corner() {
  const height = Math.tan((camera.fov * PI) / 360) * 0.3;
  return { x: Math.min(0.17, height * camera.aspect * 0.72), y: Math.max(-0.17, -height * 0.86) };
}

const makeGesture = (name, seconds, update) => {
  gesture = { name, time: 0, seconds, update };
  // The hand goes down to take it, and comes back with it.
  if (name === 'cup') now.turn.copy(CUP_TURN);
};
/**
 * What the arms do, for whoever sees the player from outside: from 0, hanging, to 1.
 * @returns {{ torch: number, right: number, both: number }}
 */
export const armsFromOutside = () => ({
  torch: (1 - lowered) * (1 - stowed),
  right: isPulling() || gesture ? 1 : 0,
  both: headsetPose ? 1 : 0,
});

const ownHands = [viewModel, rightHand, leftHand];
export const handsInView = () => ownHands.filter(({ visible }) => visible);

/** They are only for the eyes of the player: in a mirror there is a body for that. */
export function hideFromMirrors() {
  const own = handsInView();
  own.forEach((group) => (group.visible = false));
  return () => own.forEach((group) => (group.visible = true));
}

export const isHandBusy = () => gesture !== null && gesture.name !== 'reach';

const wave = (t, rise, fall, end) => smootherstep(0, rise, t) * (1 - smootherstep(end - fall, end, t));

/** The hand goes out to what is being touched. */
export function reachFor([x, y, z]) {
  if (isHandBusy()) return;
  const point = camera
    .worldToLocal(vec(x, y, z))
    .normalize()
    .multiplyScalar(0.42);
  point.set(clamp(point.x, -0.12, 0.16) + 0.03, clamp(point.y, -0.13, 0.08) - 0.03, Math.min(-0.33, point.z));
  makeGesture('reach', 0.85, (t, rest) => {
    const k = wave(t, 0.28, 0.4, 0.85);
    target.position.lerpVectors(rest, point, k);
    target.turn.copy(REST_TURN).slerp(REACH_TURN, k);
  });
}

const KNOCK_TURN = turnFist(vec(0.42, -0.62, 0.66), vec(0.72, -0.34, -0.6));

/** The knuckles hit the glass at the given times, and bounce back. */
export function knockWith(times, onHit) {
  const hits = cues(times.map((at) => [at, onHit]));
  const last = times[times.length - 1];
  makeGesture('knock', last + 0.75, (t, rest) => {
    hits(t);
    const up = smootherstep(0.1, 0.55, t) * (1 - smootherstep(last + 0.15, last + 0.7, t));
    const blow = times.reduce(
      (most, at) => Math.max(most, smoothstep(at - 0.17, at, t) * (1 - smoothstep(at, at + 0.15, t))),
      0,
    );
    target.position.lerpVectors(rest, vec(0.055, -0.012 - 0.012 * blow, -0.215 - 0.075 * blow), up);
    target.turn.copy(REST_TURN).slerp(KNOCK_TURN, up);
    // The wrist gives the blow.
    target.turn.premultiply(new THREE.Quaternion().setFromAxisAngle(vec(1, 0, 0), (0.42 - 0.62 * blow) * up));
  });
}

const CUP_SECONDS = 4.1;
/** Two sips: when each begins and ends. */
const SIPPING = [
  [1.15, 1.75],
  [1.95, 2.75],
];
/** How far the head goes back while drinking, in radians. */
let headBack = 0;
export const headTiltWhileDrinking = () => headBack;

/**
 * The cup comes up, a breath to feel the warmth, two sips with the head going back, and down.
 * @param {() => void} onSip called at each sip
 * @param {() => void} onDone called when the cup leaves the lips
 */
export function drinkFromCup(onSip, onDone) {
  const run = cues([...SIPPING.map(([from]) => [from + 0.2, onSip]), [SIPPING[1][1], onDone]]);
  makeGesture('cup', CUP_SECONDS, (t, rest) => {
    run(t);
    const up = smootherstep(0, 0.7, t) * (1 - smootherstep(3.2, CUP_SECONDS - 0.05, t));
    const near = smootherstep(0.75, 1.2, t) * (1 - smootherstep(2.7, 3.2, t));
    const tilt = SIPPING.reduce(
      (most, [from, to], i) =>
        Math.max(
          most,
          (0.8 + i * 0.35) * smootherstep(from, from + 0.4, t) * (1 - smootherstep(to - 0.15, to + 0.3, t)),
        ),
      0,
    );
    // Held in front of the chest first, then with the rim at the mouth, below the picture.
    const held = vec(0.045, -0.085, -0.235);
    const atLips = vec(0.004, -0.088 + 0.012 * tilt, -0.128 - 0.012 * tilt);
    target.position.lerpVectors(rest, held.lerp(atLips, near), up);
    target.turn.copy(CUP_TURN).premultiply(new THREE.Quaternion().setFromAxisAngle(vec(1, 0, 0), tilt));
    headBack = 0.13 * tilt;
    setTea(1 - 0.42 * smoothstep(1.3, 1.75, t) - 0.45 * smoothstep(2.1, 2.75, t), tilt);
  });
}

const HEADSET_SECONDS = 2;
const DECK_SECONDS = 2.8;

/** Both hands pull the headphones over the head, then the right one presses play. */
export function putHeadphonesOn(onCovered, onPress) {
  const run = cues([
    [1.6, onCovered],
    [HEADSET_SECONDS + 0.95, onPress],
  ]);
  makeGesture('walkman', HEADSET_SECONDS + DECK_SECONDS, (t, rest) => {
    run(t);
    headsetPose = headsetOnWay(t);
    const k = wave(t - HEADSET_SECONDS, 0.6, 0.6, DECK_SECONDS - 0.1);
    target.position.lerpVectors(rest, vec(0.075, -0.09, -0.25), k);
    target.turn.copy(TAPE_TURN);
    if (t > HEADSET_SECONDS + 0.95) reels.forEach((reel) => (reel.rotation.x += 0.06));
  });
}

/** The same way back, faster. */
export function takeHeadphonesOff() {
  if (isHandBusy()) return;
  makeGesture('headset', 1.3, (t) => (headsetPose = headsetOnWay((1.3 - t) * 1.7)));
}

/** From below the picture, up in front of the eyes, and back over the head. */
function headsetOnWay(t) {
  if (t >= HEADSET_SECONDS) return null;
  const up = smootherstep(0, 0.85, t);
  const over = smootherstep(0.9, 2, t);
  return {
    y: lerp(-0.36, -0.035, up) + 0.11 * Math.sin(over * PI * 0.75),
    z: lerp(-0.3, -0.27, up) + 0.33 * over,
    open: smoothstep(0.55, 1.05, t) * (1 - smoothstep(1.7, 2, t)),
    turn: lerp(-0.5, 0.12, up) - 0.5 * over,
  };
}

/** The right hand rises on its own, opens, and looks back. */
export function handLooksBack() {
  makeGesture('own', 4.6, (t, rest) => {
    const up = wave(t, 1.5, 0.35, 4.5);
    target.position.lerpVectors(rest, vec(0.045, -0.02, -0.29), up);
    target.turn.copy(REST_TURN).slerp(FACE_TURN, up);
    const greeting = smoothstep(1.8, 2.1, t) * (1 - smoothstep(3.6, 3.9, t));
    target.turn.multiply(
      new THREE.Quaternion().setFromAxisAngle(vec(0, 0, 1), Math.sin(t * 7) * 0.28 * greeting),
    );
  });
}

const STRANGER_SECONDS = 3.4;
const STRANGER_TURN = turnOpen(vec(-0.25, -0.75, 0.6), vec(0.1, 0.25, 1));
/** A third hand comes up between the other two. */
export const strangerReaches = () => (strangerTime = 0);

export function resetHands() {
  gesture = null;
  headsetPose = null;
  strangerTime = Infinity;
  stranger.visible = false;
}

const isOutOfSight = () =>
  !isMode('play', 'held') ||
  game.phase === 'seat' ||
  Boolean(vending.on) ||
  Boolean(phoneCall.mode === 'player' || phoneCall.mode === 'hangUp');

function followLook(dt) {
  // Radians per second, so that it feels the same at any frame rate.
  const swing = (value) => clamp(value / Math.max(dt, 0.004), -3, 3) / 60;
  inertia.yaw = sway.x.follow(swing(angleDelta(inertia.lastYaw, player.yaw)), 0.22, dt);
  inertia.pitch = sway.y.follow(swing(player.pitch - inertia.lastPitch), 0.22, dt);
  inertia.lastYaw = player.yaw;
  inertia.lastPitch = player.pitch;
}

/** Hands shake as much as one is afraid. */
const tremor = (phase) => {
  const { clock } = view;
  return (Math.sin(clock * 31 + phase) + Math.sin(clock * 47.3 + phase * 2.1)) * 0.0022 * game.anxiety ** 1.5;
};

export function animateHands(dt) {
  followLook(dt);
  lowered = lerp(lowered, isOutOfSight() ? 1 : 0, 1 - Math.exp(-dt * 7));
  viewModel.visible = lowered < 0.97 && !isMode('home', 'end');
  // The other right hand is on the switch.
  right.visible = !isPulling() && !headset.visible;
  viewModel.position.copy(camera.position);
  viewModel.quaternion.copy(camera.quaternion);
  const { x, y } = corner();
  const stride = sway.stride.follow(Math.min(1, player.speed / 2), 0.35, dt);
  const bobX = Math.sin(player.bob * 0.5) * 0.011 * stride;
  const bobY = -(0.5 + 0.5 * Math.cos(player.bob)) * 0.012 * stride;
  const breathing = Math.sin(view.clock * 1.1) * 0.002;
  const swayX = inertia.yaw * 0.45;
  const swayY = -inertia.pitch * 0.4 + breathing + bobY;

  // The torch goes down for a moment: both hands are needed.
  stowed = lerp(stowed, headsetPose ? 1 : 0, 1 - Math.exp(-dt * 9));
  left.position.set(
    x * 0.98 - bobX - swayX + tremor(1),
    y + swayY + (lowered + stowed) * FAR_BELOW + tremor(2),
    -0.31,
  );
  left.quaternion.copy(TORCH_TURN);
  lens.material.color.setScalar(game.round === LAST_ROUND || view.flicker < 0.5 ? 0.12 : 1);

  moveHeadset();
  moveRight(dt, vec(x + bobX + swayX, y + 0.02 + swayY, -0.3));
  moveStranger(dt);
}

function moveHeadset() {
  headset.visible = headsetPose !== null && !isPulling();
  if (!headset.visible) return;
  const { y, z, open, turn } = headsetPose;
  headset.position.set(tremor(3), y + lowered * FAR_BELOW, z);
  headset.rotation.x = turn;
  setOpen(open);
  holders.forEach(({ holder }, i) => (holder.position.x = (i ? 1 : -1) * (0.118 + open * 0.03)));
}

function moveRight(dt, rest) {
  target.position.copy(rest);
  target.turn.copy(REST_TURN);
  headsetPose = null;
  if (gesture) {
    gesture.time += dt;
    if (gesture.time >= gesture.seconds) gesture = null;
    else gesture.update(gesture.time, rest);
  }
  const holds = gesture?.name;
  cup.visible = holds === 'cup';
  walkman.visible = holds === 'walkman';
  fist.visible = holds === 'knock';
  openHand.visible = !fist.visible && !cup.visible;
  if (!cup.visible) headBack = 0;
  for (const { axis, weighted } of axes) {
    now.position[axis] = weighted.follow(target.position[axis], holds === 'knock' ? 0.03 : 0.09, dt);
  }
  now.turn.slerp(target.turn, portion(holds === 'knock' ? 40 : 11, dt));
  right.position.copy(now.position);
  right.position.x += tremor(4);
  right.position.y += tremor(5) + lowered * FAR_BELOW;
  right.quaternion.copy(now.turn);
}

function moveStranger(dt) {
  strangerTime += dt;
  stranger.visible = strangerTime < STRANGER_SECONDS;
  if (!stranger.visible) return;
  const up = wave(strangerTime, 1.6, 0.25, STRANGER_SECONDS);
  stranger.position.set(-0.03 + tremor(7), lerp(-0.42, -0.035, up), lerp(-0.33, -0.2, up));
  stranger.quaternion.copy(STRANGER_TURN);
}
