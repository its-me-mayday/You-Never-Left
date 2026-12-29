import * as THREE from 'three';
import { PI } from '../core/random.js';
import { addSign } from '../graphics/signs.js';
import { materials } from '../render/materials.js';
import { rooms } from './building.js';
import { addCylinder, addNeonTube } from './lamps.js';
import { addBox, addMesh } from './primitives.js';

/** The showers. */
/** The curtain of the last shower; it has enough points to take the shape of what is behind it. */
export let curtain;
export const showerHeads = [];
function buildShowers() {
  const r = rooms[2];
  for (const z of [-1.6, -3.2, -4.8, -6.4, -8]) {
    addBox(r, -13.88, 0.15, z - 0.04, -12.7, 2, z + 0.04, materials.showers, true);
  }
  for (const z of [-2.4, -4, -5.6, -7.2]) {
    addMesh(r.g, new THREE.CylinderGeometry(0.02, 0.02, 1.2, 8), materials.pipe, -13.8, 1.65, z);
    const a = addMesh(r.g, new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8), materials.pipe, -13.6, 2.25, z);
    a.rotation.z = PI / 2;
    addMesh(r.g, new THREE.CylinderGeometry(0.03, 0.09, 0.08, 16), materials.pipe, -13.4, 2.2, z);
    showerHeads.push(z);
    const d = addMesh(r.g, new THREE.CircleGeometry(0.1, 20), materials.dark, -13.3, 0.006, z, false);
    d.rotation.x = -PI / 2;
  }
  const cg = new THREE.PlaneGeometry(1.5, 1.9, 48, 36);
  for (let i = 0; i < cg.attributes.position.count; i++) {
    cg.attributes.position.setZ(i, Math.sin(cg.attributes.position.getX(i) * 26) * 0.04);
  }
  cg.computeVertexNormals();
  curtain = addMesh(
    r.g,
    cg,
    new THREE.MeshPhongMaterial({
      color: 0xc8d8c0,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      shininess: 30,
    }),
    -12.72,
    1.15,
    -7.2,
    false,
  );
  curtain.rotation.y = PI / 2;
  const rod = addMesh(
    r.g,
    new THREE.CylinderGeometry(0.015, 0.015, 1.6, 8),
    materials.pipe,
    -12.72,
    2.1,
    -7.2,
  );
  rod.rotation.x = PI / 2;
  addBox(r, -9.4, 0, -3.4, -8.12, 0.45, -2.8, materials.showers, true);
}
/** The pool. */
buildShowers();
function furnishShowers() {
  const r = rooms[2];
  const b = (...a) => addBox(r, ...a);
  addNeonTube(2, -10.4, 2.9, -2.4, 'z');
  addNeonTube(2, -10.4, 2.9, -6.4, 'z');
  for (const z of [-1.6, -3.2, -4.8, -6.4, -8]) {
    b(-13.88, 2, z - 0.06, -12.66, 2.05, z + 0.06, materials.blue);
  }
  addCylinder(2, 0.025, 0.025, 7.6, materials.pipe, -13.8, 2.42, -4.6, 'z');
  for (const z of [-2.4, -4, -5.6, -7.2]) {
    b(-13.88, 1.1, z - 0.1, -13.8, 1.18, z + 0.1, materials.chrome);
    b(-13.86, 1.0, z + 0.35, -13.74, 1.03, z + 0.6, materials.white);
    b(-13.8, 1.03, z + 0.4, -13.75, 1.07, z + 0.5, materials.yellow);
  }
  b(-10.55, 0.002, -8.4, -10.25, 0.008, -0.6, materials.metal);
  addSign(2, 'pool', 0.8, 0.22, -8.13, 2.42, -7, -PI / 2);
  addSign(2, 'showerRequired', 0.6, 0.42, -8.13, 1.75, -2, -PI / 2, '#f0ead8', '#1c4a52');
}
furnishShowers();
