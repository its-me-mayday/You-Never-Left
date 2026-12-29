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
import { angleDelta, clamp, lerp, smoothstep } from '../domain/math.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { aimArm } from '../interactions/props.js';
import { isPulling } from '../interactions/pull-switch.js';
import { phoneCall } from '../phone/phone-call.js';
import { materials, phong } from '../render/materials.js';
import { camera, scene, vec } from '../render/renderer.js';
import { addSleeve, gripGeometry } from '../vending/props.js';
import { vending } from '../vending/steps.js';
import { addMesh } from '../world/primitives.js';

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

function buildFlashlight() {
  const flashlight = new THREE.Group();
  const along = (geometry, material, z) => {
    const mesh = addMesh(flashlight, geometry, material, 0, 0, z, false);
    mesh.rotation.x = PI / 2;
    return mesh;
  };
  along(cylinder(0.019, 0.019, 0.2), materials.black, 0);
  along(cylinder(0.0205, 0.0205, 0.012), materials.yellow, 0.088);
  along(cylinder(0.02, 0.036, 0.055), materials.black, 0.125);
  along(cylinder(0.038, 0.038, 0.02), materials.chrome, 0.16);
  const lens = along(cylinder(0.033, 0.033, 0.004), new THREE.MeshBasicMaterial({ color: 0xfff2cc }), 0.17);
  addMesh(flashlight, new THREE.BoxGeometry(0.012, 0.01, 0.03), materials.red, 0, 0.02, 0.07, false);
  return { flashlight, lens };
}

function buildCup() {
  const cup = new THREE.Group();
  const steel = phong({ color: 0xc8302a, shininess: 90, specular: 0x888888 });
  const tea = phong({ color: 0xc89a3a, shininess: 120, specular: 0xffffff });
  const wall = addMesh(
    cup,
    new THREE.CylinderGeometry(0.036, 0.03, 0.085, 22, 1, true),
    steel,
    0,
    0,
    0,
    false,
  );
  wall.material.side = THREE.DoubleSide;
  addMesh(cup, cylinder(0.03, 0.03, 0.004), steel, 0, -0.042, 0, false);
  addMesh(cup, cylinder(0.034, 0.034, 0.002), tea, 0, 0.026, 0, false);
  cup.rotation.x = PI / 2;
  return cup;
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
const cup = buildCup();
const { walkman, reels } = buildWalkman();
right.add(openHand, fist, cup, walkman);

/** Someone else's, for when it gets worse. */
const stranger = new THREE.Group();
addMesh(stranger, handGeometries[1], skinMaterial(), 0, 0, 0, false);
addSleeve(stranger, 1).rotation.set(0.1, 0, 0);
stranger.visible = false;
viewModel.add(stranger);
for (const group of [left, right, stranger]) group.scale.setScalar(SCALE);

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
const CUP_TURN = turnFist(vec(0.75, -0.5, 0.35), vec(0, 1, 0.05));
const TAPE_TURN = turnOpen(vec(0.5, -0.5, 0.7), vec(-0.1, 0.7, 0.7));

/** What the right hand is doing: `null` or `{ name, time, seconds, update }`. */
let gesture = null;
const now = { position: vec(0, 0, 0), turn: REST_TURN.clone() };
const target = { position: vec(0, 0, 0), turn: REST_TURN.clone() };
let lowered = 1;
let strangerTime = Infinity;
const inertia = { yaw: 0, pitch: 0, lastYaw: 0, lastPitch: 0 };

/** Where the edges of the picture are at the distance of the hands. */
function corner() {
  const height = Math.tan((camera.fov * PI) / 360) * 0.3;
  return { x: Math.min(0.17, height * camera.aspect * 0.72), y: Math.max(-0.17, -height * 0.86) };
}

const makeGesture = (name, seconds, update) => {
  gesture = { name, time: 0, seconds, update };
};
export const isHandBusy = () => gesture !== null && gesture.name !== 'reach';

const wave = (t, rise, fall, end) => smoothstep(0, rise, t) * (1 - smoothstep(end - fall, end, t));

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

export function drinkFromCup(onSip) {
  let hasDrunk = false;
  makeGesture('cup', 2.6, (t, rest) => {
    const up = wave(t, 0.7, 0.6, 2.5);
    const tilt = wave(t - 0.7, 0.5, 0.4, 1.3);
    target.position.lerpVectors(rest, vec(0.035, -0.085 + 0.03 * tilt, -0.2), up);
    target.turn.copy(CUP_TURN);
    target.turn.premultiply(new THREE.Quaternion().setFromAxisAngle(vec(1, 0, 0), 0.75 * tilt));
    if (t > 1.15 && !hasDrunk) {
      hasDrunk = true;
      onSip();
    }
  });
}

export function pressPlay(onPress) {
  let hasPressed = false;
  makeGesture('walkman', 2.8, (t, rest) => {
    target.position.lerpVectors(rest, vec(0.075, -0.09, -0.25), wave(t, 0.6, 0.6, 2.7));
    if (t > 0.9 && !hasPressed) {
      hasPressed = true;
      onPress();
    }
    if (hasPressed) reels.forEach((reel) => (reel.rotation.x += 0.06));
    target.turn.copy(TAPE_TURN);
  });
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
  strangerTime = Infinity;
  stranger.visible = false;
}

const isOutOfSight = () =>
  !isMode('play', 'held') ||
  game.phase === 'seat' ||
  Boolean(vending.on) ||
  Boolean(phoneCall.mode === 'player' || phoneCall.mode === 'hangUp');

function followLook(dt) {
  const k = Math.min(1, dt * 9);
  const swing = (value) => clamp(value, -0.05, 0.05);
  inertia.yaw = lerp(inertia.yaw, swing(angleDelta(inertia.lastYaw, player.yaw)), k);
  inertia.pitch = lerp(inertia.pitch, swing(player.pitch - inertia.lastPitch), k);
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
  right.visible = !isPulling();
  viewModel.position.copy(camera.position);
  viewModel.quaternion.copy(camera.quaternion);
  const { x, y } = corner();
  const stride = Math.min(1, player.speed / 2);
  const bobX = Math.sin(player.bob * 0.5) * 0.011 * stride;
  const bobY = -Math.abs(Math.cos(player.bob * 0.5)) * 0.012 * stride;
  const breathing = Math.sin(view.clock * 1.1) * 0.002;
  const swayX = inertia.yaw * 0.45;
  const swayY = -inertia.pitch * 0.4 + breathing + bobY;

  left.position.set(x * 0.98 - bobX - swayX + tremor(1), y + swayY + lowered * FAR_BELOW + tremor(2), -0.31);
  left.quaternion.copy(TORCH_TURN);
  lens.material.color.setScalar(game.round === LAST_ROUND || view.flicker < 0.5 ? 0.12 : 1);

  moveRight(dt, vec(x + bobX + swayX, y + 0.02 + swayY, -0.3));
  moveStranger(dt);
}

function moveRight(dt, rest) {
  target.position.copy(rest);
  target.turn.copy(REST_TURN);
  if (gesture) {
    gesture.time += dt;
    if (gesture.time >= gesture.seconds) gesture = null;
    else gesture.update(gesture.time, rest);
  }
  const holds = gesture?.name;
  cup.visible = holds === 'cup';
  walkman.visible = holds === 'walkman';
  fist.visible = cup.visible;
  openHand.visible = !fist.visible;
  now.position.lerp(target.position, 1 - Math.exp(-dt * 22));
  now.turn.slerp(target.turn, 1 - Math.exp(-dt * 14));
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
