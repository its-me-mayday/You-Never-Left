/** The pool. */
export const windowMaterials = [];
let poolSignTexture;
let poolSignKey = null;
function buildPool() {
  const r = rooms[3];
  const q = (pts, flip) => {
    const g = new THREE.BufferGeometry();
    const p = [];
    const uv = [];
    const [a, b, c, d] = pts;
    for (const v of flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) {
      p.push(...v);
      uv.push((v[0] + (pts.end ? v[2] : 0)) / 1.2, (pts.fl ? v[2] : v[1]) / 1.2);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = addMesh(r.g, g, materials.basin, 0, 0, 0, false);
    return m;
  };
  const F = (...a) => {
    a.fl = 1;
    return a;
  };
  q(F([-4, 0, -4], [6, -2.2, -4], [6, -2.2, -14], [-4, 0, -14]));
  q(F([6, -2.2, -4], [10, -2.2, -4], [10, -2.2, -14], [6, -2.2, -14]));
  q([
    [-4, 0, -14],
    [6, -2.2, -14],
    [10, -2.2, -14],
    [10, 0, -14],
  ]);
  q(
    [
      [-4, 0, -4],
      [6, -2.2, -4],
      [10, -2.2, -4],
      [10, 0, -4],
    ],
    true,
  );
  {
    const e = [
      [10, -2.2, -4],
      [10, 0, -4],
      [10, 0, -14],
      [10, -2.2, -14],
    ];
    e.end = 1;
    q(e);
  }
  for (let i = 0; i < 4; i++) {
    addBox(r, 10.1, 0, -13 + i * 2.4, 10.6, 0.52, -12.4 + i * 2.4, materials.white, true);
  }
  for (const x of [-6.5, 0, 6.5, 12.6]) {
    addBox(r, x - 0.2, 0, -17.6, x + 0.2, 7, -17.2, materials.pool, true);
  }
  for (let i = 0; i < 4; i++) {
    const m = new THREE.MeshBasicMaterial({
      color: 0x123040,
      fog: false,
    });
    addMesh(r.g, new THREE.PlaneGeometry(3.2, 1.8), m, -3.2 + i * 4.5 - 1, 5, -17.86, false);
    windowMaterials.push(m);
    addBox(r, -3.2 + i * 4.5 - 1.05, 4.1, -17.85, -3.2 + i * 4.5 - 0.95, 5.9, -17.8, materials.metal);
    addBox(r, -5.8 + i * 4.5, 4.97, -17.85, -2.6 + i * 4.5, 5.03, -17.8, materials.metal);
  }
  /* lifeguard chair, for its long shadow */
  for (const [x, z] of [
    [-6, -12.6],
    [-5.2, -12.6],
    [-6, -11.8],
    [-5.2, -11.8],
  ]) {
    addBox(r, x - 0.03, 0, z - 0.03, x + 0.03, 2.1, z + 0.03, materials.white);
  }
  addBox(r, -6.05, 1.7, -12.65, -5.15, 1.76, -11.75, materials.wood);
  addBox(r, -6.05, 1.7, -12.65, -5.99, 2.5, -11.75, materials.wood);
  for (let i = 1; i < 5; i++) {
    addBox(r, -5.2, i * 0.35, -12.6, -5.17, i * 0.35 + 0.04, -11.8, materials.white);
  }
  r.obstacles.push([-6.1, -12.7, -5.1, -11.7]);
  poolSignTexture = makeTexture(1024, 160, () => {});
  poolSignTexture.encoding = THREE.sRGBEncoding;
  const s = addMesh(
    r.g,
    new THREE.PlaneGeometry(7, 1.1),
    phong({
      map: poolSignTexture,
      transparent: true,
      shininess: 10,
    }),
    3,
    2.6,
    -0.13,
    false,
  );
  s.rotation.y = PI;
  addMesh(r.g, new THREE.PlaneGeometry(7, 1.1), s.material, 2, 2.7, -17.15, false);
}
buildPool();
/** @param {string | null} key text of the big sign, or null to leave the wall bare */
export function setPoolSign(key) {
  poolSignKey = key;
  const text = key ? t(key) : '';
  const g = poolSignTexture.g;
  g.clearRect(0, 0, 1024, 160);
  g.fillStyle = '#0f4470';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.letterSpacing = '10px';
  drawText(g, text, 517, 84, 142, 960);
  g.letterSpacing = '0px';
  if (text) {
    g.fillRect(40, 8, 944, 7);
    g.fillRect(40, 147, 944, 7);
  }
  g.globalCompositeOperation = 'destination-out';
  const d = seededRandom(91);
  for (let i = 0; i < 420; i++) {
    g.globalAlpha = 0.25 + d() * 0.6;
    g.fillRect(d() * 1024, d() * 160, 1 + d() * 5, 1 + d() * (i % 9 ? 4 : 26));
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  poolSignTexture.needsUpdate = true;
}
/** The pump room. */
import * as THREE from 'three';
import { PI } from '../core/random.js';
import { seededRandom } from '../domain/rng.js';
import { drawText, fontsReady } from '../graphics/print.js';
import { addSign } from '../graphics/signs.js';
import { t, translator } from '../i18n/index.js';
import { materials, phong } from '../render/materials.js';
import { makeTexture } from '../render/textures.js';
import { rooms } from './building.js';
import { addCylinder, neonMaterials } from './lamps.js';
import { mergeParts } from './merge.js';
import { addBox, addMesh } from './primitives.js';

export const laneRopes = new THREE.Group();
function furnishPool() {
  const r = rooms[3];
  const b = (...a) => addBox(r, ...a);
  r.g.add(laneRopes);
  for (const z of [-7.4, -10.3]) {
    for (let i = 0; i < 52; i++) {
      const c = addMesh(
        laneRopes,
        new THREE.CylinderGeometry(0.055, 0.055, 0.2, 10),
        i % 8 < 4 ? materials.red : materials.white,
        -2.6 + i * 0.24,
        -0.12,
        z,
        false,
      );
      c.rotation.z = PI / 2;
    }
  }
  mergeParts(laneRopes);
  for (let i = 0; i < 8; i++) {
    b(-7.8 + i * 3 + 0.6, 6.55, -17.8, -7.8 + i * 3 + 0.8, 6.95, -0.15, materials.metal).castShadow = false;
  }
  for (const x of [-4.6, 1.4, 7.4, 12]) {
    for (const z of [-3, -15]) {
      addCylinder(3, 0.012, 0.012, 0.8, materials.dark, x, 6.3, z, 0, false);
      addCylinder(3, 0.1, 0.34, 0.2, materials.metal, x, 5.92, z, 0, false);
      const m = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        fog: false,
      });
      const d = addMesh(r.g, new THREE.CircleGeometry(0.29, 20), m, x, 5.815, z, false);
      d.rotation.x = PI / 2;
      neonMaterials[3].push(m);
    }
  }
  /* edge and lane lines */
  const L = (x0, z0, x1, z1, m) => {
    const q = addMesh(
      r.g,
      new THREE.PlaneGeometry(x1 - x0, z1 - z0),
      m,
      (x0 + x1) / 2,
      0.006,
      (z0 + z1) / 2,
      false,
    );
    q.rotation.x = -PI / 2;
  };
  L(-4.35, -14.35, 10.35, -14, materials.blue);
  L(-4.35, -4, 10.35, -3.65, materials.blue);
  L(10, -14, 10.35, -4, materials.blue);
  L(-4.35, -14, -4, -4, materials.blue);
  for (const z of [-5.6, -8.85, -12.1]) {
    const n = addMesh(
      r.g,
      new THREE.PlaneGeometry(Math.hypot(9, 1.98), 0.28),
      materials.dark,
      1.5,
      -1.2,
      z,
      false,
    );
    n.rotation.order = 'ZXY';
    n.rotation.set(-PI / 2, 0, -Math.atan(0.22));
    const f = addMesh(r.g, new THREE.PlaneGeometry(3.4, 0.28), materials.dark, 7.7, -2.19, z, false);
    f.rotation.x = -PI / 2;
    const w = addMesh(r.g, new THREE.PlaneGeometry(0.28, 1.3), materials.dark, 9.985, -1.2, z, false);
    w.rotation.y = -PI / 2;
  }
  /* ladders, life rings, benches */
  for (const [z, s] of [
    [-4, 1],
    [-14, -1],
  ]) {
    for (const x of [7.4, 7.95]) {
      addCylinder(3, 0.02, 0.02, 1.5, materials.chrome, x, 0.05, z - s * 0.1);
      addCylinder(3, 0.02, 0.02, 0.5, materials.chrome, x, 0.8, z + s * 0.13, 'z');
      addCylinder(3, 0.02, 0.02, 0.8, materials.chrome, x, 0.4, z + s * 0.36);
    }
  }
  for (const x of [-5.4, 7.6]) {
    addMesh(r.g, new THREE.TorusGeometry(0.3, 0.075, 10, 24), materials.red, x, 1.55, -0.2, false);
    for (let i = 0; i < 4; i++) {
      const q = addMesh(
        r.g,
        new THREE.TorusGeometry(0.3, 0.079, 10, 6, 0.4),
        materials.white,
        x,
        1.55,
        -0.2,
        false,
      );
      q.rotation.z = (i * PI) / 2 + 0.6;
    }
  }
  for (let k = 0; k < 2; k++) {
    b(
      -3.4,
      0.3 + k * 0.35,
      -16.7 - k * 0.4,
      11.6,
      0.36 + k * 0.35,
      -16.3 - k * 0.4,
      k ? materials.orange : materials.wood,
    );
  }
  for (const x of [-3, 0, 3.2, 6, 9, 11.2]) {
    b(x, 0, -17.1, x + 0.08, 0.65, -16.4, materials.metal);
  }
  r.obstacles.push([-3.5, -17.9, 11.7, -16.2]);
  for (const [id, x] of [
    ['depthShallow', -3.4],
    ['depthMiddle', 1],
    ['depthDeep', 7],
  ]) {
    const q = addSign(3, id, 0.5, 0.24, x, 0.008, -3.45, 0, '#e8ebe0', '#1c4a7a');
    q.rotation.set(-PI / 2, 0, PI);
  }
  addSign(3, 'pumps', 1, 0.22, 11.6, 2.42, -0.128, PI, '#a82a1c');
  addSign(3, 'showers', 0.8, 0.22, -7.87, 2.42, -7, PI / 2);
  const ck = addMesh(
    r.g,
    new THREE.CylinderGeometry(0.5, 0.5, 0.06, 32),
    materials.white,
    -7.84,
    3.4,
    -3.6,
    false,
  );
  ck.rotation.z = PI / 2;
  b(-7.82, 3.4, -3.62, -7.79, 3.78, -3.58, materials.dark);
  b(-7.82, 3.38, -3.6, -7.79, 3.42, -3.33, materials.dark);
}
furnishPool();

translator.onChange(() => setPoolSign(poolSignKey));
fontsReady.then(
  () => setPoolSign(poolSignKey),
  () => {},
);
