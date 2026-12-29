import * as THREE from 'three';
import { caretaker, figures } from '../actors/statues.js';
import { clack, slam } from '../audio/sounds.js';
import { hiss, tone } from '../audio/synth.js';
import { PI } from '../core/random.js';
import { clamp, lerp, smoothstep } from '../domain/math.js';
import { seededRandom } from '../domain/rng.js';
import { effects } from '../render/post.js';
import { camera, vec } from '../render/renderer.js';
import { lobby } from '../world/vending-machine.js';
import {
  can,
  coin,
  hairLock,
  headInMachine,
  leftHand,
  otherHand,
  rightHand,
  secondCan,
  tooth,
} from './props.js';

/** The scene at the vending machine. */
export const vending = {
  /** 0 not there, 1 the drink is on its way, 2 choosing. */
  on: 0,
  time: 0,
  flavour: 0,
  /** 'I' points with a finger, 'G' grips. */
  hand: null,
  p: vec(0, 0, 0),
  q: new THREE.Quaternion(),
  tp: vec(0, 0, 0),
  tq: new THREE.Quaternion(),
  /** How far the can has turned, and how much higher than the hand it is. */
  spin: 0,
  raise: 0,
  isHolding: 0,
  /** Last sound or change already triggered by the current step. */
  cue: 0,
  cam: null,
  zoom: 0,
  brightness: 1,
  savedPose: null,
};
export const machinePoint = (x, y, z, o = vec(0, 0, 0)) => o.set(-3.49 + z, y, 2.02 - x);
export const cameraPointToWorld = (x, y, z) => vec(x, y, z).applyMatrix4(camera.matrixWorld);
export const quarterTurn = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PI / 2, 0));
const pitchTurn = (a) => new THREE.Quaternion().setFromEuler(new THREE.Euler(a, 0, 0));
export const HAND_TURN = pitchTurn(PI / 2);
const PALM_TURN = new THREE.Quaternion(0.5, 0.5, 0.5, 0.5);
export const moveHand = (p, q) => {
  vending.tp.copy(p);
  vending.tq.copy(q);
};
export const moveHandInView = (x, y, z, rx = 0, rz = 0, ry = 0) =>
  moveHand(
    cameraPointToWorld(x, y, z),
    camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz))),
  );
export const aimCamera = (x, y, z, yaw, pitch) => {
  vending.cam = [x, y, z, yaw, pitch];
};
export const editShelf = (k, f) => {
  const L = lobby.shelves[k];
  f(L);
  L.I.instanceMatrix.needsUpdate = L.J.instanceMatrix.needsUpdate = true;
};
export function restoreMachine() {
  lobby.shelves.forEach((L, k) =>
    editShelf(k, (L) => {
      L.I.instanceMatrix.array.set(L.I0);
      L.J.instanceMatrix.array.set(L.J0);
      L.m.map = L.m.emissiveMap = L.map;
    }),
  );
  lobby.setDisplay('price');
  vending.brightness = 1;
  headInMachine.visible =
    tooth.visible =
    coin.visible =
    hairLock.visible =
    leftHand.visible =
    otherHand.visible =
    secondCan.visible =
    can.visible =
    rightHand.visible =
      false;
  can.hole.visible = false;
  can.tab.rotation.x = 0;
  can.scale.setScalar(1);
  if (vending.savedPose) {
    caretaker.c.geometry = vending.savedPose[0];
    caretaker.hips.position.copy(vending.savedPose[1]);
    caretaker.hips.quaternion.copy(vending.savedPose[2]);
    vending.savedPose = null;
  }
  figures[13].visible = false;
}
/** Steps shared by most outcomes: [seconds, onEnter, onUpdate(elapsed, dt)]. */
export const STEPS = {
  insertCoin: () => [
    1.5,
    () => {
      vending.hand = 'I';
      vending.p.copy(cameraPointToWorld(0.22, -0.45, -0.1));
      vending.q.copy(quarterTurn());
      coin.visible = true;
    },
    (t) => {
      const a = smoothstep(0.75, 1.05, t);
      moveHand(machinePoint(0.352, 1.045, 0.42 - 0.03 * a), quarterTurn());
      coin.visible = t < 1.02;
      coin.position.copy(vending.p).add(vec(-0.006, 0.004, 0.0));
      coin.rotation.set(0, PI / 2, PI / 2);
      if (t > 1.02 && !vending.cue) {
        vending.cue = 1;
        tone(2400, 1500, 0.07, 0.07, 'triangle', 0.1, 0.4);
        tone(1900, 900, 0.12, 0.06, 'triangle', 0.1, 0.5, 0.13);
        tone(1300, 700, 0.16, 0.06, 'triangle', 0.1, 0.5, 0.3);
        clack(0.2, 0.1);
      }
    },
  ],
  pressButton: () => [
    0.95,
    () => {},
    (t) => {
      const y = 1.46 - vending.flavour * 0.077;
      const a = Math.sin(clamp((t - 0.42) / 0.3, 0, 1) * PI);
      moveHand(machinePoint(0.3, y, 0.425 - 0.028 * a), quarterTurn());
      if (t > 0.55 && !vending.cue) {
        vending.cue = 1;
        clack(0.35, 0.1);
        lobby.setDisplay('pouring');
      }
    },
  ],
  dropCan: () => [
    1.25,
    () => {
      can.lm.map = lobby.shelves[vending.flavour].map;
      can.lm.needsUpdate = true;
      editShelf(vending.flavour, (L) => {
        const m = new THREE.Matrix4().makeScale(0, 0, 0);
        L.I.setMatrixAt(2, m);
        L.J.setMatrixAt(2, m);
      });
      can.visible = true;
      can.v = 0;
      can.position.copy(machinePoint(-0.2115, 1.5 - vending.flavour * 0.262, 0.332));
      can.quaternion.copy(quarterTurn());
      tone(90, 70, 0.5, 0.12, 'sawtooth', 0, 0.2);
    },
    (t, dt) => {
      moveHand(machinePoint(0.34, 1.1, 0.62), quarterTurn());
      aimCamera(-2.42, 0, 1.98, PI / 2, -0.12 - 0.42 * smoothstep(0.35, 1, t));
      if (t > 0.35) {
        can.v += dt * 8;
        can.position.y -= can.v * dt;
        can.rotation.set(can.rotation.x + dt * 5, PI / 2, can.rotation.z);
        if (can.position.y < 0.42 && !vending.cue) {
          vending.cue = 1;
          can.visible = false;
          slam(0.75);
          tone(320, 140, 0.16, 0.25, 'triangle', 0, 0.6);
          effects.warp = Math.max(effects.warp, 0.12);
        }
      }
    },
  ],
  takeCan: () => [
    1.5,
    () => {
      vending.hand = 'G';
    },
    (t) => {
      aimCamera(
        -2.36,
        -0.42 * smoothstep(0, 0.7, t) * (1 - smoothstep(1, 1.5, t)),
        2.1,
        PI / 2,
        -0.62 + 0.5 * smoothstep(0.95, 1.5, t),
      );
      const a = smoothstep(0.2, 0.72, t);
      moveHand(machinePoint(-0.1275, 0.4, 0.62 - 0.27 * a), quarterTurn());
      lobby.flap.rotation.x = -0.16 - 0.95 * Math.sin(clamp((t - 0.35) / 1, 0, 1) * PI);
      if (t > 0.8) {
        if (!vending.cue) {
          vending.cue = 1;
          vending.isHolding = 1;
          clack(0.3);
        }
        moveHand(machinePoint(-0.1, 0.62, 0.62), quarterTurn());
      }
    },
  ],
  lookAtCan: (d = 1.2) => [
    d,
    () => {},
    (t) => {
      aimCamera(-2.36, 0, 1.98, PI / 2, -0.16);
      moveHandInView(0.035, -0.055, -0.3, 0.12, 0, 0.1);
      vending.spin = lerp(-1.1, 0.5, smoothstep(0, d, t));
    },
  ],
  openCan: (isSilent) => [
    0.85,
    () => {},
    (t) => {
      moveHandInView(0.02, -0.075, -0.27, 0.38, 0, 0.05);
      can.tab.rotation.x = -1.2 * Math.sin(clamp((t - 0.3) / 0.35, 0, 1) * PI);
      if (t > 0.45 && !vending.cue) {
        vending.cue = 1;
        can.hole.visible = true;
        if (!isSilent) {
          clack(0.35, 0.1);
          hiss(5200, 0.8, 0.9, 0.32, 0.1, 0.3, 0.02, 0.01, 2600);
        }
      }
    },
  ],
  drink: (d = 1.7) => [
    d,
    () => {},
    (t) => {
      const a = smoothstep(0, 0.5, t);
      const b = smoothstep(d - 0.4, d, t);
      aimCamera(-2.36, 0, 1.98, PI / 2, -0.1 + 0.42 * a * (1 - b));
      moveHandInView(0.004, -0.112 + 0.03 * a, -0.165, 0.5 + 0.85 * a * (1 - b));
      vending.spin = 0.4;
      const n = (t / 0.42) | 0;
      if (t > 0.45 && t < d - 0.3 && n !== vending.cue) {
        vending.cue = n;
        tone(150, 250, 0.13, 0.22, 'sine', 0, 0.1);
        tone(230, 130, 0.1, 0.12, 'sine', 0, 0.1, 0.09);
      }
    },
  ],
  putAway: () => [
    0.8,
    () => {},
    (t) => {
      aimCamera(-2.36, 0, 1.98, PI / 2, -0.05);
      moveHandInView(0.16, -0.5, -0.25, 0.2);
      if (t > 0.35) {
        vending.isHolding = t < 0.36 ? 1 : 0;
      }
      if (t > 0.42 && !vending.cue) {
        vending.cue = 1;
        can.visible = false;
        tone(900, 500, 0.1, 0.12, 'triangle', 0.4, 0.8);
        tone(700, 420, 0.12, 0.1, 'triangle', 0.4, 0.8, 0.16);
        clack(0.2, 0.4);
      }
    },
  ],
  leave: (d = 0.8) => [
    d,
    () => {
      vending.isHolding = 0;
    },
    () => {
      aimCamera(-2.36, 0, 1.98, PI / 2, -0.04);
      moveHandInView(0.2, -0.6, -0.2);
    },
  ],
};
export const buyingSteps = () => [STEPS.insertCoin(), STEPS.pressButton(), STEPS.dropCan(), STEPS.takeCan()];
export const dimMachine = (v) => {
  vending.brightness = v;
};
/** Twelve things that can happen, each as a list of steps. What is said at the end is `vending.<id>`. */
/** The open left palm, in front of the eyes. */
export function showPalm(t) {
  const v = smoothstep(0, 0.45, t) * (1 - 0);
  leftHand.position.copy(cameraPointToWorld(-0.045, -0.115 - 0.3 * (1 - v), -0.245));
  leftHand.quaternion
    .copy(camera.quaternion)
    .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0.12, 0)))
    .multiply(PALM_TURN);
  leftHand.visible = true;
}
const canMatrix = new THREE.Matrix4();
const canPosition = vec(0, 0, 0);
const canRotation = new THREE.Quaternion();
const canScale = vec(1, 1, 1);
function forEachCan(f) {
  lobby.shelves.forEach((L, k) =>
    editShelf(k, (L) => {
      for (let i = 0; i < L.I.count; i++) {
        for (const [A, B, h] of [
          [L.I, L.I0, 0],
          [L.J, L.J0, 1],
        ]) {
          canMatrix.fromArray(B, i * 16);
          canMatrix.decompose(canPosition, canRotation, canScale);
          f(canPosition, canRotation, i, k, h);
          canMatrix.compose(canPosition, canRotation, canScale);
          A.setMatrixAt(i, canMatrix);
        }
      }
    }),
  );
}
const canEuler = new THREE.Euler();
export function turnCans(u) {
  forEachCan((p, q, i, k) => {
    const a = 0.9 * Math.sin((i % 7) * 4.7 + k);
    const z = clamp(u * 1.5 - (i % 7) * 0.06 - k * 0.05, 0, 1);
    const w = z * z * (3 - 2 * z);
    q.setFromEuler(canEuler.set(0, lerp(a, -PI / 2 + PI * 2 * (k % 2 ? 1 : -1), w), 0));
  });
}
export function dropCans(t) {
  forEachCan((p, q, i, k, h) => {
    const d = seededRandom(i * 31 + k * 97 + 5);
    const u = Math.max(0, t - d() * 0.35);
    const b = 0.56 + d() * 0.16;
    const v = u * u * 5;
    p.y = Math.max(b, p.y - v);
    const f = clamp(v / 0.6, 0, 1);
    p.z += (d() - 0.5) * 0.04 * f;
    p.x += (d() - 0.5) * 0.05 * f;
    q.setFromEuler(canEuler.set((d() - 0.5) * 3 * f, d() * 6, (d() - 0.5) * 3 * f));
    if (h) {
      p.y -= 0;
    }
  });
}
