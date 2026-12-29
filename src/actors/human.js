import * as THREE from 'three';
import { PI } from '../core/random.js';
import { clamp, lerp } from '../domain/math.js';
import { buildFlashlight } from '../graphics/flashlight.js';
import { buildHeadphones } from '../graphics/headphones.js';
import { scene, vec } from '../render/renderer.js';
import { addMesh } from '../world/primitives.js';
import { ARM_ANGLE, SHOULDER, bodyGeometry, handGeometries, headGeometry } from './anatomy.js';
import { skinMaterial } from './skin.js';

const handOffset = -0.278;
export function createHuman() {
  const g = new THREE.Group();
  const ms = [skinMaterial(true), skinMaterial()];
  const bn = (p, x, y, z) => {
    const b = new THREE.Bone();
    b.position.set(x, y, z);
    p.add(b);
    return b;
  };
  const ra = new THREE.Group();
  g.add(ra);
  const tr = bn(ra, 0, 0, 0);
  const limb = (p, a, k, f) => {
    const A = bn(p, ...a);
    const K = bn(A, ...k);
    const F = f && bn(K, ...f);
    return {
      a: A,
      k: K,
      f: F,
    };
  };
  const L = limb(ra, [-0.092, 0.86, 0], [0, -0.41, 0], [0, -0.362, 0.012]);
  const Rr = limb(ra, [0.092, 0.86, 0], [0, -0.41, 0], [0, -0.362, 0.012]);
  const AL = limb(tr, [-SHOULDER[0], SHOULDER[1], SHOULDER[2]], [0, -0.3, 0]);
  const AR = limb(tr, [SHOULDER[0], SHOULDER[1], SHOULDER[2]], [0, -0.3, 0]);
  AL.a.rotation.z = -ARM_ANGLE;
  AR.a.rotation.z = ARM_ANGLE;
  const hd = new THREE.Group();
  hd.position.set(0, 1.56, -0.03);
  tr.add(hd);
  addMesh(hd, headGeometry, ms[1], 0, 0, 0);
  addMesh(AL.k, handGeometries[0], ms[1], 0, handOffset, 0);
  addMesh(AR.k, handGeometries[1], ms[1], 0, handOffset, 0);
  g.updateMatrixWorld(true);
  const sk = new THREE.SkinnedMesh(bodyGeometry, ms[0]);
  sk.castShadow = sk.receiveShadow = true;
  sk.frustumCulled = false;
  g.add(sk);
  sk.bind(
    new THREE.Skeleton([tr, L.a, L.k, L.f, Rr.a, Rr.k, Rr.f, AL.a, AL.k, AR.a, AR.k]),
    new THREE.Matrix4(),
  );
  Object.assign(g, {
    ra,
    tr,
    head: hd,
    sk,
    L,
    Rr,
    AL,
    AR,
    ms,
    ph: 0,
    amp: 0,
    rs: 0,
  });
  scene.add(g);
  return g;
}
/** From 0 to 1 and back over one turn, with no corners. */
const swell = (phase) => (1 - Math.cos(phase)) / 2;

/** How far the knee bends: a lot while the foot is in the air, a little when it takes the weight. */
const kneeBend = (phase) => 0.95 * swell(phase + PI / 2) ** 2 + 0.16 * swell(phase - PI / 2) ** 6;

/**
 * One step of the walk. The hips lead, the chest answers, and the arms arrive a little later.
 * @param {number} v metres per second
 * @param {{ arm?: number, nod?: number, head?: number, tilt?: number, left?: number, right?: number, both?: number }} o
 *   `left` and `right` hold a forearm out, `both` takes the hands to the ears
 */
export function animateHuman(h, dt, v, o = {}) {
  h.amp = lerp(h.amp, clamp(v / 1.6, 0, 1.25), 1 - Math.exp(-dt * 6));
  // Longer steps when going faster, not only more of them.
  h.ph += dt * v * (3.9 - 0.35 * Math.min(v, 2.5));
  h.rs += dt;
  const { amp: a, ph: phase, rs: rest } = h;
  const s = Math.sin(phase);
  const late = Math.sin(phase - 0.35);
  const breathing = Math.sin(rest * 1.35);
  // Nobody stands perfectly still: the weight goes slowly from one leg to the other.
  const still = 1 - Math.min(1, a);
  const shift = Math.sin(rest * 0.43) * still;
  const up = o.arm || 0;
  const legs = [
    [h.L, s, phase, -1],
    [h.Rr, -s, phase + PI, 1],
  ];
  for (const [leg, swing, step, side] of legs) {
    const bend = kneeBend(step) * a + 0.03 + 0.05 * Math.max(0, shift * side);
    leg.a.rotation.x = swing * 0.46 * a + bend * 0.22 + 0.01;
    leg.a.rotation.z = side * 0.025 - 0.02 * s * a - shift * 0.012;
    leg.k.rotation.x = -bend;
    leg.f.rotation.x = bend * 0.62 - swing * 0.26 * a;
  }
  const arms = [
    [h.AL, -late, -1],
    [h.AR, late, 1],
  ];
  for (const [arm, swing, side] of arms) {
    arm.a.rotation.set(
      swing * 0.34 * a + up - 0.02 + breathing * 0.008,
      0,
      side * (0.13 + (up ? 0.2 : 0) + breathing * 0.004),
    );
    arm.k.rotation.x = 0.16 + 0.12 * a + 0.2 * a * swing;
    const out = (side < 0 ? o.left : o.right) || 0;
    const ears = o.both || 0;
    arm.a.rotation.x = lerp(lerp(arm.a.rotation.x, 0.42 + swing * 0.05 * a, out), 1.15, ears);
    arm.a.rotation.z = lerp(arm.a.rotation.z, side * 0.62, ears);
    arm.k.rotation.x = lerp(lerp(arm.k.rotation.x, 1.12, out), 2.25, ears);
  }
  h.ra.position.set(0.016 * s * a + 0.012 * shift, -0.026 * a * swell(phase * 2), 0);
  h.ra.rotation.y = s * 0.08 * a;
  h.tr.rotation.set(-0.035 - 0.05 * a + breathing * 0.007, -late * 0.15 * a, 0.018 * s * a - 0.014 * shift);
  h.head.position.y = 1.56 + breathing * 0.0018;
  // The head stays level while the rest moves under it.
  h.head.rotation.set(
    (o.nod || 0) + 0.03 + 0.03 * a - breathing * 0.005,
    (o.head || 0) + late * 0.07 * a + Math.sin(rest * 0.31) * 0.05 * still,
    (o.tilt || 0) - 0.015 * s * a,
  );
}
export function setBodyVisible(h, on) {
  h.ms.forEach((m) => {
    m.colorWrite = on;
    m.depthWrite = on;
  });
  h.worn?.forEach((thing) => (thing.visible = on && thing.isWorn));
}
export const playerBody = createHuman();
playerBody.headphones = buildHeadphones().headphones;
playerBody.torch = buildFlashlight().flashlight;
playerBody.worn = [playerBody.headphones, playerBody.torch];
playerBody.worn.forEach((thing) => (thing.isWorn = thing.visible = false));
playerBody.headphones.position.y = 0.05;
playerBody.head.add(playerBody.headphones);
// It points where the forearm does.
playerBody.torch.position.set(0, handOffset - 0.09, 0.02);
playerBody.torch.rotation.x = PI / 2;
playerBody.AL.k.add(playerBody.torch);
export const double = createHuman();
export const shadow = createHuman();
double.visible = shadow.visible = false;
setBodyVisible(shadow, false);
/** Motionless figures: each pose is frozen only once. */
export function freezePose(f) {
  const h = double;
  h.position.set(0, 0, 0);
  h.rotation.set(0, 0, 0);
  h.rs = h.ph = h.amp = 0;
  animateHuman(h, 0, 0);
  if (f) {
    f(h);
  }
  h.updateMatrixWorld(true);
  h.sk.skeleton.update();
  const P = [];
  const Q = [];
  const K = [];
  const X = [];
  const v = vec(0, 0, 0);
  const c = bodyGeometry;
  const n = c.attributes.position.count;
  for (let i = 0; i < n; i++) {
    h.sk.boneTransform(i, v);
    P.push(v.x, v.y, v.z);
    K.push(0);
  }
  Q.push(...c.attributes.rp.array);
  X.push(...c.index.array);
  [
    [h.AL.k, handGeometries[0]],
    [h.AR.k, handGeometries[1]],
  ].forEach(([b, m]) => {
    const o = P.length / 3;
    const a = m.attributes.position;
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      v.y += handOffset;
      v.applyMatrix4(b.matrixWorld);
      P.push(v.x, v.y, v.z);
      K.push(2);
    }
    Q.push(...m.attributes.rp.array);
    for (const i of m.index.array) {
      X.push(i + o);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('rp', new THREE.Float32BufferAttribute(Q, 3));
  g.setAttribute('pt', new THREE.Float32BufferAttribute(K, 1));
  g.setIndex(X);
  g.computeVertexNormals();
  const p = vec(0, 0, 0);
  const q = new THREE.Quaternion();
  h.head.matrixWorld.decompose(p, q, vec(1, 1, 1));
  return {
    g,
    p,
    q,
  };
}
export const poseArms = (h, x, z, k, y = 0) => {
  h.AL.a.rotation.set(x, y, -z);
  h.AR.a.rotation.set(x, -y, z);
  h.AL.k.rotation.x = h.AR.k.rotation.x = k;
};
