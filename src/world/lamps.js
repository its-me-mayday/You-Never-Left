import * as THREE from 'three';
import { PI } from '../core/random.js';
import { materials } from '../render/materials.js';
import { rooms } from './building.js';
import { addBox, addMesh } from './primitives.js';

export const neonMaterials = [[], [], [], [], []];

export const addCylinder = (ri, a, b, h, m, x, y, z, ax, cast = true) => {
  const c = addMesh(rooms[ri].g, new THREE.CylinderGeometry(a, b, h, 16), m, x, y, z, cast);
  if (ax === 'x') {
    c.rotation.z = PI / 2;
  }
  if (ax === 'z') {
    c.rotation.x = PI / 2;
  }
  return c;
};
export function addNeonTube(ri, x, y, z, ax = 'x', L = 1.3) {
  const r = rooms[ri];
  const d = ax === 'x';
  addBox(
    r,
    x - (d ? L / 2 + 0.06 : 0.1),
    y,
    z - (d ? 0.1 : L / 2 + 0.06),
    x + (d ? L / 2 + 0.06 : 0.1),
    y + 0.06,
    z + (d ? 0.1 : L / 2 + 0.06),
    materials.white,
  ).castShadow = false;
  const m = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    fog: false,
  });
  for (const o of [-0.045, 0.045]) {
    addCylinder(ri, 0.018, 0.018, L, m, x + (d ? 0 : o), y - 0.02, z + (d ? o : 0), d ? 'x' : 'z', false);
  }
  neonMaterials[ri].push(m);
}
