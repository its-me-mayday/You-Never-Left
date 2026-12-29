import * as THREE from 'three';
import { clamp, lerp } from '../domain/math.js';
import { scene, vec } from '../render/renderer.js';
import { addMesh } from '../world/primitives.js';
import { ARM_ANGLE, SHOULDER, bodyGeometry, handGeometries, headGeometry } from './anatomy.js';
import { skinMaterial } from './skin.js';

const handOffset = -0.278;
function createHuman() {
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
export function animateHuman(h, dt, v, o = {}) {
  h.amp = lerp(h.amp, clamp(v / 1.6, 0, 1.25), Math.min(1, dt * 8));
  h.ph += dt * (v * 3.4);
  h.rs += dt;
  const s = Math.sin(h.ph);
  const a = h.amp;
  const c = Math.cos(h.ph);
  const r = Math.sin(h.rs * 1.35);
  const up = o.arm || 0;
  const kl = Math.max(0, -c) * 0.95 * a + 0.03;
  const kr = Math.max(0, c) * 0.95 * a + 0.03;
  h.L.a.rotation.x = s * 0.5 * a + 0.02;
  h.Rr.a.rotation.x = -s * 0.5 * a + 0.02;
  h.L.k.rotation.x = -kl;
  h.Rr.k.rotation.x = -kr;
  h.L.f.rotation.x = kl * 0.7 - s * 0.3 * a;
  h.Rr.f.rotation.x = kr * 0.7 + s * 0.3 * a;
  h.L.a.rotation.z = -0.025;
  h.Rr.a.rotation.z = 0.025;
  h.AL.a.rotation.set(-s * 0.36 * a + up - 0.02, 0, -0.13 - (up ? 0.2 : 0));
  h.AR.a.rotation.set(s * 0.36 * a + up - 0.02, 0, 0.13 + (up ? 0.2 : 0));
  h.AL.k.rotation.x = 0.14 + Math.max(0, -s) * 0.35 * a;
  h.AR.k.rotation.x = 0.14 + Math.max(0, s) * 0.35 * a;
  h.ra.position.y = -0.028 * a * Math.abs(c);
  h.ra.rotation.y = s * 0.07 * a;
  h.tr.rotation.set(-0.035 - 0.05 * a + r * 0.006, -s * 0.13 * a, s * 0.02 * a);
  h.head.position.y = 1.56 + r * 0.0015;
  h.head.rotation.set((o.nod || 0) + 0.03, (o.head || 0) + s * 0.05 * a, o.tilt || 0);
}
export const setBodyVisible = (h, on) =>
  h.ms.forEach((m) => {
    m.colorWrite = on;
    m.depthWrite = on;
  });
export const playerBody = createHuman();
export const double = createHuman();
export const shadow = createHuman();
double.visible = shadow.visible = false;
setBodyVisible(shadow, false);
/** Motionless figures: each pose is frozen only once. */
export function freezePose(f) {
  const h = double;
  h.position.set(0, 0, 0);
  h.rotation.set(0, 0, 0);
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
