import * as THREE from 'three';
import { PI } from '../core/random.js';
import { materials } from '../render/materials.js';
import { scene } from '../render/renderer.js';
import { DOOR_HEIGHT, doors } from './building.js';
import { addMesh, addPlane } from './primitives.js';

/** Doors. */
export const doorGlassMaterial = new THREE.MeshBasicMaterial({
  color: 0x3a4a46,
});
doors.forEach((d, i) => {
  const w = d.b - d.a;
  const m = (d.a + d.b) / 2;
  d.g = new THREE.Group();
  d.o = 0;
  d.to = 0;
  scene.add(d.g);
  const J = (u, y, lu, ly) =>
    d.axis === 'x'
      ? addMesh(d.g, new THREE.BoxGeometry(0.3, ly, lu), materials.metal, d.c, y, u)
      : addMesh(d.g, new THREE.BoxGeometry(lu, ly, 0.3), materials.metal, u, y, d.c);
  J(d.a - 0.02, DOOR_HEIGHT / 2, 0.07, DOOR_HEIGHT);
  J(d.b + 0.02, DOOR_HEIGHT / 2, 0.07, DOOR_HEIGHT);
  J(m, DOOR_HEIGHT + 0.03, w + 0.1, 0.08);
  addPlane(
    d.g,
    d.axis === 'x' ? 0.3 : w,
    d.axis === 'x' ? w : 0.3,
    materials.dark,
    d.axis === 'x' ? d.c : m,
    0.004,
    d.axis === 'x' ? m : d.c,
    -PI / 2,
    0,
  );
  d.h = new THREE.Group();
  if (d.axis === 'x') {
    d.h.position.set(d.c, 0, d.a + 0.02);
  } else {
    d.h.position.set(d.a + 0.02, 0, d.c);
  }
  d.h.rotation.y = d.axis === 'x' ? -PI / 2 : 0;
  d.base = d.h.rotation.y;
  d.g.add(d.h);
  addMesh(
    d.h,
    new THREE.BoxGeometry(w - 0.04, DOOR_HEIGHT - 0.02, 0.05),
    materials.teal,
    w / 2 - 0.02,
    DOOR_HEIGHT / 2,
    0,
  );
  addMesh(d.h, new THREE.BoxGeometry(0.4, 0.6, 0.058), materials.metal, w / 2, 1.55, 0);
  addMesh(d.h, new THREE.BoxGeometry(0.32, 0.52, 0.064), doorGlassMaterial, w / 2, 1.55, 0, false);
  for (const y of [1.42, 1.68]) {
    addMesh(d.h, new THREE.BoxGeometry(0.32, 0.012, 0.07), materials.metal, w / 2, y, 0, false);
  }
  addMesh(d.h, new THREE.BoxGeometry(w - 0.1, 0.26, 0.056), materials.metal, w / 2 - 0.02, 0.16, 0, false);
  addMesh(d.h, new THREE.BoxGeometry(0.14, 0.03, 0.14), materials.pipe, w - 0.16, 1.02, 0);
  d.sgn = [1, -1, -1, 1, -1][i] * -1;
});
