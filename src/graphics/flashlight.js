/** The torch, lit along its z axis. */
import * as THREE from 'three';
import { PI } from '../core/random.js';
import { materials } from '../render/materials.js';
import { addMesh } from '../world/primitives.js';

const cylinder = (r0, r1, h, n = 20) => new THREE.CylinderGeometry(r0, r1, h, n);

export function buildFlashlight() {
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
