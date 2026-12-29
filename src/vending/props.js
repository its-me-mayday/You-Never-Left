import * as THREE from 'three';
import { DETAIL, handGeometries, headGeometry } from '../actors/anatomy.js';
import { capsuleDistance, ellipsoidDistance, sculpt, smoothMin } from '../actors/sculpt.js';
import { skinMaterial } from '../actors/skin.js';
import { statueMaterial } from '../actors/statues.js';
import { PI } from '../core/random.js';
import { seededRandom } from '../domain/rng.js';
import { drawText, paintedTexture } from '../graphics/print.js';
import { t } from '../i18n/index.js';
import { grippingHandGeometry } from '../phone/phone-call.js';
import { materials, phong } from '../render/materials.js';
import { scene, vec } from '../render/renderer.js';
import { rooms } from '../world/building.js';
import { addMesh } from '../world/primitives.js';

const gripDistance = (s, pt) => (x, y, z) => {
  x *= s;
  let d = ellipsoidDistance(x, y, z, 0.002, -0.05, 0, 0.0165, 0.05, 0.04);
  d = smoothMin(d, capsuleDistance(x, y, z, [0, 0.02, 0], [0, -0.03, 0], 0.026, 0.027), 0.02);
  [
    [-0.029, 0.0086],
    [-0.0095, 0.0092],
    [0.0095, 0.009],
    [0.027, 0.0076],
  ].forEach(([q, r], i) => {
    const a = [0, -0.082, q * 0.95];
    let b;
    let c;
    let e;
    if (pt && !i) {
      b = [-0.003, -0.125, q];
      c = [-0.006, -0.152, q];
      e = [-0.009, -0.176, q];
    } else if (pt) {
      b = [-0.022, -0.108, q];
      c = [-0.046, -0.088, q];
      e = [-0.036, -0.062, q];
    } else {
      const k = i === 3 ? 0.9 : 1;
      b = [-0.014, -0.119 * k - 0.003, q];
      c = [-0.056, -0.123 * k - 0.002, q * 0.98];
      e = [-0.08, -0.094, q * 0.96];
    }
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
  const t = pt
    ? [
        [-0.002, -0.022, -0.024],
        [-0.02, -0.066, -0.05],
        [-0.016, -0.11, -0.05],
      ]
    : [
        [-0.002, -0.022, -0.024],
        [-0.03, -0.04, -0.045],
        [-0.07, -0.062, -0.034],
      ];
  return smoothMin(
    d,
    Math.min(
      capsuleDistance(x, y, z, t[0], t[1], 0.0145, 0.0115),
      capsuleDistance(x, y, z, t[1], t[2], 0.0115, 0.0085),
    ),
    0.014,
  );
};
const gripBounds = [
  [-0.1, -0.195, -0.08],
  [0.045, 0.05, 0.055],
];
export const gripGeometry = sculpt(gripDistance(1), ...gripBounds, 0.0042 * DETAIL, 2);
const pointGeometry = sculpt(gripDistance(1, 1), ...gripBounds, 0.0042 * DETAIL, 2);
export function addSleeve(p, s) {
  const br = new THREE.Group();
  br.position.y = 0.012;
  br.rotation.set(0.62, 0, -0.12 * s);
  p.add(br);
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
  return br;
}
/** Right hand: its origin is the tip of the index finger, or the centre of the grip. */
export const rightHand = new THREE.Group();
function buildRightHand() {
  const mm = skinMaterial();
  const I = new THREE.Group();
  const G = new THREE.Group();
  addMesh(I, pointGeometry, mm, 0, 0, 0, false);
  I.position.set(0.009, 0.18, 0.028);
  addSleeve(I, 1);
  addMesh(G, gripGeometry, mm, 0, 0, 0, false);
  G.position.set(0.046, 0.076, 0);
  addSleeve(G, 1);
  rightHand.add(I, G);
  rightHand.I = I;
  rightHand.G = G;
  rightHand.visible = false;
  scene.add(rightHand);
}
buildRightHand();
export const leftHand = new THREE.Group();
function buildLeftHand() {
  addMesh(leftHand, handGeometries[0], skinMaterial(), 0, 0, 0, false);
  addSleeve(leftHand, -1);
  leftHand.visible = false;
  scene.add(leftHand);
}
buildLeftHand();
export const otherHand = new THREE.Group();
function buildOtherHand() {
  addMesh(otherHand, grippingHandGeometry, skinMaterial(), 0, 0, 0, false);
  addSleeve(otherHand, -1);
  otherHand.visible = false;
  scene.add(otherHand);
}
/** The can seen up close. */
buildOtherHand();
function createCan() {
  const g = new THREE.Group();
  const lm = phong({
    color: 0xffffff,
    shininess: 110,
    specular: 0x999999,
  });
  g.lm = lm;
  addMesh(g, new THREE.CylinderGeometry(0.033, 0.033, 0.094, 28, 1, true), lm, 0, 0, 0, false);
  addMesh(g, new THREE.CylinderGeometry(0.027, 0.033, 0.012, 28), materials.chrome, 0, 0.053, 0, false);
  addMesh(g, new THREE.CylinderGeometry(0.033, 0.026, 0.01, 28), materials.chrome, 0, -0.052, 0, false);
  const o = addMesh(g, new THREE.TorusGeometry(0.0262, 0.0022, 6, 28), materials.chrome, 0, 0.0595, 0, false);
  o.rotation.x = PI / 2;
  g.tab = new THREE.Group();
  g.tab.position.set(0, 0.0606, 0.004);
  g.add(g.tab);
  const l = addMesh(
    g.tab,
    new THREE.TorusGeometry(0.0065, 0.0019, 6, 16),
    materials.chrome,
    0,
    0,
    0.007,
    false,
  );
  l.rotation.x = PI / 2;
  g.hole = addMesh(
    g,
    new THREE.CircleGeometry(0.0095, 16),
    new THREE.MeshBasicMaterial({
      color: 0x050303,
    }),
    0,
    0.0602,
    0.013,
    false,
  );
  g.hole.rotation.x = -PI / 2;
  g.hole.scale.set(1.15, 0.8, 1);
  g.hole.visible = false;
  g.visible = false;
  g.rotation.order = 'YXZ';
  scene.add(g);
  return g;
}
export const can = createCan();
export const secondCan = createCan();
const drawPortrait = (g, x, y, s) => {
  g.fillStyle = '#b8b09a';
  g.fillRect(x - s, y - s * 1.2, s * 2, s * 2.4);
  g.fillStyle = '#2a2620';
  g.beginPath();
  g.ellipse(x, y + s * 1.1, s * 0.85, s * 0.55, 0, PI, 0);
  g.fill();
  g.beginPath();
  g.ellipse(x, y - s * 0.12, s * 0.44, s * 0.6, 0, 0, 7);
  g.fill();
  g.fillStyle = '#8a7a64';
  g.beginPath();
  g.ellipse(x, y, s * 0.38, s * 0.5, 0, 0, 7);
  g.fill();
  g.fillStyle = '#2a2620';
  for (const q of [-1, 1]) {
    g.beginPath();
    g.ellipse(x + q * s * 0.15, y - s * 0.04, s * 0.07, s * 0.045, 0, 0, 7);
    g.fill();
  }
  g.fillRect(x - s * 0.13, y + s * 0.27, s * 0.26, s * 0.04);
};
export const missingLabel = paintedTexture(1024, 512, (g, W, H) => {
  g.fillStyle = '#b9ae90';
  g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const x of [0.25, 0.75]) {
    g.fillStyle = '#a0201a';
    drawText(g, t('vending.missing'), W * x, H * 0.13, 92, W * 0.29);
    g.fillStyle = '#2a2620';
    drawText(g, '28.12.1997', W * x, H * 0.245, 50, W * 0.25);
    drawPortrait(g, W * x, H * 0.5, H * 0.17);
    g.fillStyle = '#2a2620';
    drawText(g, t('vending.bestBefore'), W * x, H * 0.9, 34, W * 0.32);
  }
});
const eyeLabel = (ap) =>
  paintedTexture(512, 256, (g, W, H) => {
    g.fillStyle = '#d8a888';
    g.fillRect(0, 0, W, H);
    for (const x of [0.25, 0.75]) {
      const X = W * x;
      const Y = H * 0.5;
      g.fillStyle = '#8a4a3a55';
      g.beginPath();
      g.ellipse(X, Y, 96, 70, 0, 0, 7);
      g.fill();
      if (ap) {
        g.save();
        g.beginPath();
        g.moveTo(X - 88, Y);
        g.quadraticCurveTo(X, Y - 76, X + 88, Y);
        g.quadraticCurveTo(X, Y + 58, X - 88, Y);
        g.clip();
        g.fillStyle = '#f0e8dc';
        g.fillRect(X - 100, Y - 90, 200, 180);
        g.fillStyle = '#5a3218';
        g.beginPath();
        g.arc(X, Y - 4, 40, 0, 7);
        g.fill();
        g.fillStyle = '#080504';
        g.beginPath();
        g.arc(X, Y - 4, 19, 0, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(X + 12, Y - 18, 8, 0, 7);
        g.fill();
        g.restore();
      }
      g.strokeStyle = '#2a1410';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(X - 88, Y);
      g.quadraticCurveTo(X, Y + (ap ? -76 : 34), X + 88, Y);
      g.stroke();
    }
  });
export const openEyes = eyeLabel(true);
export const closedEyes = eyeLabel(false);
/** Small things that come out of the can. */
export const tooth = new THREE.Group();
function buildTooth() {
  const m = phong({
    color: 0xe8dcc0,
    shininess: 90,
    specular: 0x888888,
  });
  const c = addMesh(tooth, new THREE.SphereGeometry(0.006, 14, 10), m, 0, 0.004, 0, false);
  c.scale.set(1.05, 0.85, 0.9);
  for (const a of [-1, 1]) {
    const r = addMesh(tooth, new THREE.ConeGeometry(0.0028, 0.012, 8), m, a * 0.0025, -0.005, 0, false);
    r.rotation.z = PI + a * 0.18;
  }
  const s = addMesh(
    tooth,
    new THREE.SphereGeometry(0.0034, 8, 6),
    phong({
      color: 0x7a1a12,
      shininess: 120,
    }),
    0,
    -0.0085,
    0,
    false,
  );
  s.scale.set(1.4, 0.6, 1);
  tooth.rotation.set(1.35, 0.4, 0.3);
  tooth.visible = false;
  tooth.scale.setScalar(1.5);
  scene.add(tooth);
}
buildTooth();
export const coin = new THREE.Group();
function buildCoin() {
  const f = paintedTexture(128, 128, (g, W) => {
    const q = g.createRadialGradient(50, 44, 8, 64, 64, 64);
    q.addColorStop(0, '#f2e2a0');
    q.addColorStop(1, '#a8842c');
    g.fillStyle = q;
    g.fillRect(0, 0, W, W);
    g.strokeStyle = '#6a4e14';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(64, 64, 54, 0, 7);
    g.stroke();
    g.fillStyle = '#4a340a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    drawText(g, '2026', 64, 68, 54, 90);
  });
  const fm = phong({
    map: f,
    shininess: 100,
    specular: 0x888866,
  });
  const e = phong({
    color: 0xb8923a,
    shininess: 100,
  });
  addMesh(coin, new THREE.CylinderGeometry(0.0125, 0.0125, 0.0022, 28), [e, fm, fm], 0, 0, 0, false);
  coin.visible = false;
  scene.add(coin);
}
buildCoin();
export const hairLock = new THREE.Group();
function buildHairLock() {
  const m = phong({
    color: 0x1a100a,
    shininess: 140,
    specular: 0xaaaaaa,
  });
  const d = seededRandom(7);
  for (let i = 0; i < 46; i++) {
    const a = d() * 6.3;
    const L = 0.07 + d() * 0.17;
    const r0 = 0.0365 + d() * 0.004;
    const c = Math.cos(a);
    const q = Math.sin(a);
    const p = [
      vec((d() - 0.5) * 0.01, -0.004, (d() - 0.5) * 0.007),
      vec(c * 0.008, 0.006 + d() * 0.006, q * 0.008),
      vec(c * 0.024, 0.007 + d() * 0.005, q * 0.024 - 0.006),
      vec(c * r0, -0.006, q * r0 - 0.013),
    ];
    for (let j = 1; j <= 5; j++) {
      const u = j / 5;
      p.push(
        vec(
          c * (r0 + 0.004 * Math.sin(u * 7 + i)) + 0.004 * Math.sin(u * 11 + i * 2),
          -0.006 - L * u,
          q * (r0 + 0.004 * Math.cos(u * 6 + i)) - 0.013,
        ),
      );
    }
    addMesh(
      hairLock,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 26, 0.0013, 4),
      m,
      0,
      0,
      0,
      false,
    );
  }
  hairLock.position.set(0, 0.06, 0.013);
  can.add(hairLock);
  hairLock.visible = false;
}
buildHairLock();
export const headInMachine = new THREE.Group();
addMesh(headInMachine, headGeometry, statueMaterial, 0, 0, 0, false);
headInMachine.visible = false;
headInMachine.scale.setScalar(0.92);
rooms[0].g.add(headInMachine);
