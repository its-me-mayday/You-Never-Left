import * as THREE from 'three';
import { DETAIL } from '../actors/anatomy.js';
import { double } from '../actors/human.js';
import { capsuleDistance, ellipsoidDistance, sculpt, smoothMin } from '../actors/sculpt.js';
import { skinMaterial } from '../actors/skin.js';
import { clack, spatial } from '../audio/sounds.js';
import { hiss, tone } from '../audio/synth.js';
import { $ } from '../core/dom.js';
import { PI, random } from '../core/random.js';
import { after, game, player, view } from '../core/state.js';
import { angleDelta, clamp, lerp, smoothstep } from '../domain/math.js';
import { materials, phong } from '../render/materials.js';
import { camera, vec } from '../render/renderer.js';
import { isSpeaking, startDialogue } from '../ui/dialogue.js';
import { clearSpeech } from '../ui/messages.js';
import { rooms } from '../world/building.js';
import { payphone } from '../world/payphone.js';
import { addMesh } from '../world/primitives.js';

/**
 * The receiver. `mode` is '' on the hook, 'player' in the player's hand, 'hangUp' going back,
 * 'double' in the hand of the double, 'drop' hanging from its cord.
 */
export const phoneCall = { mode: '', time: 0, from: null, soundStep: 0 };

export const setPhone = (mode) => Object.assign(phoneCall, { mode, time: 0, soundStep: 0 });
export const isPlayerOnPhone = () => phoneCall.mode === 'player' || phoneCall.mode === 'hangUp';
export const hangUpAtOnce = () => (phoneCall.mode = '');
/** Not while the arm is still reaching for it. */
export const isHandsetInHand = () =>
  (phoneCall.mode === 'player' && phoneCall.time > 0.5) ||
  (phoneCall.mode === 'hangUp' && phoneCall.time < 0.7);

export const grippingHandGeometry = sculpt(
  (x, y, z) => {
    x = -x;
    let d = ellipsoidDistance(x, y, z, 0.002, -0.05, 0, 0.0165, 0.05, 0.04);
    d = smoothMin(d, capsuleDistance(x, y, z, [0, 0.02, 0], [0, -0.03, 0], 0.026, 0.027), 0.02);
    [
      [-0.029, 0.0086],
      [-0.0095, 0.0092],
      [0.0095, 0.009],
      [0.027, 0.0076],
    ].forEach(([q, r], i) => {
      const k = i === 3 ? 0.9 : 1;
      const a = [0, -0.082, q * 0.95];
      const b = [-0.014, -0.119 * k - 0.003, q];
      const c = [-0.052, -0.121 * k - 0.002, q * 0.98];
      const e = [-0.073, -0.092, q * 0.96];
      d = smoothMin(
        d,
        Math.min(
          capsuleDistance(x, y, z, a, b, r * 1.1, r),
          capsuleDistance(x, y, z, b, c, r, r * 0.95),
          capsuleDistance(x, y, z, c, e, r * 0.95, r * 0.8),
        ),
        0.006,
      );
    });
    return smoothMin(
      d,
      Math.min(
        capsuleDistance(x, y, z, [-0.002, -0.022, -0.024], [-0.03, -0.04, -0.045], 0.0145, 0.0115),
        capsuleDistance(x, y, z, [-0.03, -0.04, -0.045], [-0.066, -0.062, -0.034], 0.0115, 0.0085),
      ),
      0.014,
    );
  },
  [-0.045, -0.145, -0.075],
  [0.095, 0.05, 0.055],
  0.0042 * DETAIL,
  2,
);
const phoneHand = new THREE.Group();
function buildPhoneHand() {
  const mm = skinMaterial();
  addMesh(phoneHand, grippingHandGeometry, mm, 0, 0, 0, false);
  const br = new THREE.Group();
  br.position.y = 0.012;
  br.rotation.set(0.62, 0, 0.12);
  phoneHand.add(br);
  const st = phong({
    color: 0x24324e,
    shininess: 8,
  });
  const L = (a, b, h, m, y) => addMesh(br, new THREE.CylinderGeometry(a, b, h, 18), m, 0, y, 0, false);
  L(
    0.034,
    0.031,
    0.05,
    phong({
      color: 0xe4ddc8,
    }),
    0.045,
  );
  L(0.066, 0.046, 0.62, st, 0.37);
  L(0.0505, 0.0495, 0.013, materials.yellow, 0.09);
  phoneHand.visible = false;
}
buildPhoneHand();
const HANDSET_REST = vec(-0.115, 0, 0.168);
const handsetTurn = new THREE.Quaternion();
const quatA = new THREE.Quaternion();
const quatB = new THREE.Quaternion();
const eulerA = new THREE.Euler();
const vecA = vec(0, 0, 0);
const vecB = vec(0, 0, 0);
/** Cord: a helix computed again between receiver and phone. */
const CORD_RINGS = 250;
const CORD_SIDES = 5;
const cordGeometry = new THREE.BufferGeometry();
function buildCord() {
  const X = [];
  for (let i = 0; i < CORD_RINGS; i++) {
    for (let j = 0; j < CORD_SIDES; j++) {
      const a = i * CORD_SIDES + j;
      const b = i * CORD_SIDES + ((j + 1) % CORD_SIDES);
      X.push(a, a + CORD_SIDES, b, b, a + CORD_SIDES, b + CORD_SIDES);
    }
  }
  cordGeometry.setIndex(X);
  for (const n of ['position', 'normal']) {
    cordGeometry.setAttribute(
      n,
      new THREE.BufferAttribute(new Float32Array((CORD_RINGS + 1) * CORD_SIDES * 3), 3),
    );
  }
}
buildCord();
const cord = addMesh(
  payphone,
  cordGeometry,
  phong({
    color: 0x24282a,
    shininess: 70,
    specular: 0x555555,
  }),
  0,
  0,
  0,
  false,
);
cord.frustumCulled = false;
function stretchCord(a, b) {
  const d = a.distanceTo(b);
  const sag = Math.max(0.04, 0.4 - d * 0.62);
  const cx = (a.x + b.x) / 2;
  const cy = Math.min(a.y, b.y) - sag * 1.7;
  const cz = (a.z + b.z) / 2 + 0.02;
  const P = cordGeometry.attributes.position.array;
  const N = cordGeometry.attributes.normal.array;
  const t = vec(0, 0, 0);
  const u = vec(0, 0, 0);
  const w = vec(0, 0, 0);
  const c = vec(0, 0, 0);
  const pr = vec(0, 0, 0);
  const g = vec(0, 0, 0);
  const n1 = vec(0, 0, 0);
  const n2 = vec(0, 0, 0);
  const at = (s, o) => {
    const q = 1 - s;
    return o.set(
      q * q * a.x + 2 * q * s * cx + s * s * b.x,
      q * q * a.y + 2 * q * s * cy + s * s * b.y,
      q * q * a.z + 2 * q * s * cz + s * s * b.z,
    );
  };
  const el = (s, i, o) => {
    at(s, c);
    at(Math.min(1, s + 0.01), t)
      .sub(at(Math.max(0, s - 0.01), w))
      .normalize();
    u.set(-t.z, 0, t.x);
    if (u.lengthSq() < 0.01) {
      u.set(1, 0, 0);
    }
    u.normalize();
    w.crossVectors(t, u);
    const an = i * 0.86;
    const k = 0.0118 * clamp(Math.min(s, 1 - s) * 14, 0.1, 1);
    return o
      .copy(c)
      .addScaledVector(u, Math.cos(an) * k)
      .addScaledVector(w, Math.sin(an) * k);
  };
  for (let i = 0; i <= CORD_RINGS; i++) {
    const s = i / CORD_RINGS;
    el(s, i, pr);
    el(Math.min(1, (i + 0.5) / CORD_RINGS), i + 0.5, g)
      .sub(pr)
      .normalize();
    n1.set(-g.y, g.x, 0);
    if (n1.lengthSq() < 0.01) {
      n1.set(1, 0, 0);
    }
    n1.normalize();
    n2.crossVectors(g, n1);
    for (let j = 0; j < CORD_SIDES; j++) {
      const an = (j / CORD_SIDES) * PI * 2;
      const q = (i * CORD_SIDES + j) * 3;
      const x = n1.x * Math.cos(an) + n2.x * Math.sin(an);
      const y = n1.y * Math.cos(an) + n2.y * Math.sin(an);
      const z = n1.z * Math.cos(an) + n2.z * Math.sin(an);
      N[q] = x;
      N[q + 1] = y;
      N[q + 2] = z;
      P[q] = pr.x + x * 0.0038;
      P[q + 1] = pr.y + y * 0.0038;
      P[q + 2] = pr.z + z * 0.0038;
    }
  }
  cordGeometry.attributes.position.needsUpdate = cordGeometry.attributes.normal.needsUpdate = true;
}
export function answerPhone(lines, onDone) {
  game.mode = 'held';
  game.phase = '';
  game.timers.clear();
  clearSpeech();
  setPhone('player');
  phoneCall.from = [player.x, player.z, player.yaw, player.pitch];
  after(1.85, () => {
    $('call').classList.add('phone');
    startDialogue(lines, () => {
      $('call').classList.remove('phone');
      game.mode = 'held';
      setPhone('hangUp');
      after(1.25, onDone);
    });
  });
}
export const holdHandset = (h) => {
  h.AL.a.rotation.set(1.02, -0.12, -0.42);
  h.AL.k.rotation.x = 2.28;
};
export function walkToPhone() {
  if (phoneCall.mode !== 'player' && phoneCall.mode !== 'hangUp') {
    return;
  }
  const k = smoothstep(0, 0.75, phoneCall.mode === 'player' ? phoneCall.time : 9);
  const [x, z, y, p] = phoneCall.from;
  player.x = lerp(x, -1.53, k);
  player.z = lerp(z, 0.93, k);
  player.yaw = y + angleDelta(y, 0.05) * k;
  const down =
    phoneCall.mode === 'player' ? 1 - smoothstep(1, 1.6, phoneCall.time) : smoothstep(0, 0.5, phoneCall.time);
  player.pitch = lerp(p, lerp(-0.05, -0.17, down), k);
}
export function animatePhone(dt) {
  const A = rooms[0];
  const c = A.handset;
  const o = payphone;
  if (!o.parent.visible && !phoneCall.mode) {
    return;
  }
  phoneCall.time += dt;
  const t = phoneCall.time;
  const isRinging =
    !phoneCall.mode &&
    (game.phase === 'ring' || game.phase === 'ringForDouble' || game.phase === 'dial') &&
    game.ringIn > 1.7;
  let hx = 0;
  let hy = 0;
  let hz = 0;
  let curve = false;
  if (!phoneCall.mode) {
    c.position.copy(HANDSET_REST);
    c.quaternion.identity();
    if (isRinging) {
      c.rotation.z = Math.sin(view.clock * 72) * 0.045;
      c.position.y += Math.abs(Math.sin(view.clock * 47)) * 0.006;
      c.position.z += Math.abs(Math.sin(view.clock * 47)) * 0.009;
    }
  } else if (phoneCall.mode === 'player' || phoneCall.mode === 'hangUp') {
    camera.updateMatrixWorld();
    const hw = 0.3 * Math.tan((camera.fov * PI) / 360) * camera.aspect;
    const ex = -Math.min(0.215, hw * 0.8);
    const speaking = isSpeaking() ? 1 : 0;
    vecA
      .set(ex, -0.045 + Math.sin(view.clock * 1.1) * 0.003, -0.3)
      .applyMatrix4(camera.matrixWorld)
      .sub(o.position);
    vecA.x += speaking * (random() - 0.5) * 0.0012;
    quatA
      .copy(camera.quaternion)
      .multiply(quatB.setFromEuler(eulerA.set(0, 0, 0.24)))
      .multiply(quatB.setFromEuler(eulerA.set(0, -1.12, 0)));
    vecB.copy(HANDSET_REST);
    vecB.y += 0.035;
    vecB.z += 0.1;
    const T1 = phoneCall.mode === 'player';
    const su = T1 ? smoothstep(0.68, 0.92, t) : 1 - smoothstep(0.55, 0.78, t);
    const or = T1 ? smoothstep(0.88, 1.65, t) : 1 - smoothstep(0, 0.6, t);
    curve = T1 || t < 1.2;
    c.position.lerpVectors(HANDSET_REST, vecB, su).lerp(vecA, or);
    c.position.y += Math.sin(or * PI) * 0.03;
    handsetTurn.identity().slerp(quatA, or);
    c.quaternion.copy(handsetTurn);
    if (T1 && t < 0.68 && t > 0.5) {
      c.rotation.z = Math.sin(((t - 0.5) / 0.18) * PI) * 0.03;
    }
    const v = T1 ? 1 - smoothstep(0.05, 0.55, t) : smoothstep(0.8, 1.2, t);
    hx = -0.1 * v;
    hy = -0.42 * v;
    hz = 0.34 * v;
    if (T1 && !phoneCall.soundStep && t > 0.6) {
      phoneCall.soundStep = 1;
      clack(0.55, -0.15);
      tone(1180, 900, 0.05, 0.05, 'triangle', -0.1, 0.3);
    }
    if (T1 && phoneCall.soundStep === 1 && t > 1.5) {
      phoneCall.soundStep = 2;
      hiss(1500, 0.6, 0.7, 0.05, -0.55, 0.1, 0, 0.1);
      tone(425, 425, 0.35, 0.05, 'sine', -0.6, 0.1);
    }
    if (!T1 && !phoneCall.soundStep && t > 0.72) {
      phoneCall.soundStep = 1;
      clack(0.8, -0.15);
      tone(2100, 1900, 0.12, 0.06, 'triangle', 0.05, 0.9, 0.16);
      tone(1700, 1500, 0.16, 0.05, 'triangle', 0.1, 0.9, 0.27);
    }
  } else if (phoneCall.mode === 'double' || phoneCall.mode === 'drop') {
    const g = double;
    vecA
      .set(-0.115, 1.655, -0.03)
      .applyAxisAngle(vec(0, 1, 0), g.rotation.y)
      .add(g.position)
      .sub(o.position);
    quatA.setFromEuler(eulerA.set(0, g.rotation.y - 1.5, 0.1, 'YXZ'));
    eulerA.order = 'XYZ';
    if (phoneCall.mode === 'double') {
      const k = smoothstep(0, 0.9, t);
      vecB.copy(HANDSET_REST);
      vecB.z += 0.08 * smoothstep(0, 0.3, t);
      c.position.lerpVectors(vecB, vecA, k);
      c.quaternion.identity().slerp(quatA, k);
      phoneCall.p0 = c.position.clone();
      if (!phoneCall.soundStep && t > 0.1) {
        phoneCall.soundStep = 1;
        const s = spatial(-1.6, 0.3);
        clack(0.5 * s.v, s.pan);
      }
    } else {
      const k = Math.min(1, t / 0.42);
      const sw = Math.exp(-t * 0.28) * Math.sin(t * 4.1);
      c.position.set(
        lerp(phoneCall.p0.x, -0.03 + 0.13 * sw, k),
        lerp(phoneCall.p0.y, -0.7 + 0.03 * Math.abs(Math.cos(t * 4.1)) * Math.exp(-t * 0.5), k * k),
        lerp(phoneCall.p0.z, 0.27 + 0.04 * Math.cos(t * 2.7) * Math.exp(-t * 0.3), k),
      );
      c.rotation.set(PI * k, t * 0.9 * Math.exp(-t * 0.1), sw * 0.5);
      if (phoneCall.soundStep < 2 && k === 1) {
        phoneCall.soundStep = 2;
        const s = spatial(-1.6, 0.3);
        clack(0.7 * s.v, s.pan);
        tone(160, 70, 0.12, 0.2 * s.v, 'sine', s.pan, 0.6, 0.1);
      }
    }
  }
  if (curve) {
    if (!phoneHand.parent) {
      c.add(phoneHand);
    }
    phoneHand.position.set(-0.042 + hx, hy, 0.127 + hz);
    phoneHand.rotation.set(PI / 2, 0, 0);
  }
  phoneHand.visible = curve;
  vecA.set(0, -0.205, 0.01).applyQuaternion(c.quaternion).add(c.position);
  stretchCord(vecA, vecB.set(0.02, -0.285, 0.075));
}
