import * as THREE from 'three';
import { PI } from '../core/random.js';
import { addPaper } from '../graphics/paper.js';
import { POSTERS } from '../graphics/posters.js';
import { addSign } from '../graphics/signs.js';
import { materials, phong } from '../render/materials.js';
import { rooms } from './building.js';
import { addCylinder, addNeonTube } from './lamps.js';
import { mergeParts } from './merge.js';
import { addBox, addMesh } from './primitives.js';

/** The changing room. */
export const lockers = [];
function buildLockers() {
  const r = rooms[1];
  const still = { g: new THREE.Group(), obstacles: r.obstacles };
  r.g.add(still.g);
  const lk = (x, z, face) => {
    const d = new THREE.Group();
    d.position.set(x - 0.2, 0, z + face * 0.25);
    r.g.add(d);
    const m = addMesh(d, new THREE.BoxGeometry(0.4, 1.72, 0.025), materials.teal, 0.205, 0.98, 0);
    for (let i = 0; i < 3; i++) {
      addMesh(d, new THREE.BoxGeometry(0.2, 0.012, 0.03), materials.dark, 0.2, 1.6 + i * 0.04, 0, false);
    }
    addMesh(d, new THREE.BoxGeometry(0.025, 0.14, 0.05), materials.chrome, 0.35, 1.05, 0, false);
    addMesh(d, new THREE.BoxGeometry(0.11, 0.06, 0.03), materials.white, 0.2, 1.42, 0, false);
    if (lockers.length % 3 === 1) {
      m.material = materials.orange;
    }
    mergeParts(d);
    d.face = face;
    lockers.push(d);
  };
  const body = (x0, z, n, face) => {
    const c = phong({
      color: 0x23403e,
      side: THREE.BackSide,
    });
    const b = addBox(still, x0, 0.1, z - 0.25, x0 + n * 0.42, 1.86, z + 0.24, materials.dark);
    b.material = c;
    addBox(still, x0, 0, z - 0.24, x0 + n * 0.42, 0.1, z + 0.24, materials.dark);
    addBox(still, x0 - 0.02, 1.85, z - 0.26, x0 + n * 0.42 + 0.02, 1.9, z + 0.26, materials.metal);
    r.obstacles.push([x0, z - 0.27, x0 + n * 0.42, z + 0.27]);
    for (let i = 0; i <= n; i++) {
      addBox(
        still,
        x0 + i * 0.42 - 0.01,
        0.1,
        z - 0.24,
        x0 + i * 0.42 + 0.01,
        1.86,
        z + 0.22 * 1,
        materials.teal,
      );
    }
    for (let i = 0; i < n; i++) {
      lk(x0 + i * 0.42 + 0.2, z, face);
    }
    const coat = new THREE.BoxGeometry(0.26, 0.95, 0.1);
    for (let i = 0; i < n; i++) {
      addMesh(still.g, coat, materials.cloth, x0 + i * 0.42 + 0.21, 1.2, z, false);
    }
  };
  body(-10, 0.4, 13, 1);
  body(-10.4, 2.2, 11, -1);
  body(-10.4, 2.7, 11, 1);
  mergeParts(still.g);
  addBox(r, -10, 0.42, 5.2, -7, 0.48, 5.6, materials.wood, true);
  for (const x of [-9.8, -7.3]) {
    addBox(r, x, 0, 5.25, x + 0.08, 0.42, 5.55, materials.metal);
  }
  addBox(r, -13.8, 0.4, 2.6, -13.4, 0.46, 6.4, materials.wood, true);
}
/** The showers. */
buildLockers();
function furnishChangingRoom() {
  const r = rooms[1];
  const b = (...a) => addBox(r, ...a);
  addNeonTube(1, -7.5, 2.9, 4);
  addNeonTube(1, -11.6, 2.9, 4.6);
  addNeonTube(1, -8, 2.9, 1.3);
  for (let i = 0; i < 4; i++) {
    const x = -11 + i * 1.35;
    b(x - 0.3, 0.72, 6.42, x + 0.3, 0.86, 6.86, materials.white);
    b(x - 0.22, 0.858, 6.48, x + 0.22, 0.864, 6.78, materials.metal);
    addCylinder(1, 0.035, 0.035, 0.7, materials.pipe, x, 0.36, 6.7);
    addCylinder(1, 0.014, 0.014, 0.2, materials.chrome, x, 0.95, 6.78);
    addCylinder(1, 0.012, 0.012, 0.13, materials.chrome, x, 1.04, 6.72, 'z');
  }
  r.obstacles.push([-11.4, 6.35, -6.5, 6.9]);
  b(-13.88, 1.66, 2.6, -13.84, 1.76, 6.4, materials.wood);
  for (let i = 0; i < 9; i++) {
    b(-13.85, 1.62, 2.8 + i * 0.42, -13.76, 1.65, 2.83 + i * 0.42, materials.chrome);
  }
  [
    [3.25, materials.white],
    [4.5, materials.blue],
    [5.8, materials.red],
  ].forEach(([z, m]) => {
    b(-13.83, 0.95, z - 0.17, -13.77, 1.63, z + 0.17, m);
  });
  addSign(1, 'showers', 0.8, 0.22, -12, 2.42, 0.128, 0);
  addPaper(1, 0.5, 0.5, -13.865, 2.25, 2, PI / 2, POSTERS.belongings, {
    changes: 1,
    folds: 0,
    tilt: 0,
    curl: 0.01,
  });
  b(-4.6, 0, 6.1, -4.2, 0.5, 6.5, materials.blue, true);
}
furnishChangingRoom();
