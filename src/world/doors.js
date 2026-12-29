import * as THREE from 'three';
import { PI } from '../core/random.js';
import { addDoorTrim, buildDoorLeaf, wiredGlassTexture } from '../graphics/door-leaf.js';
import { materials } from '../render/materials.js';
import { scene } from '../render/renderer.js';
import { DOOR_HEIGHT, doors } from './building.js';
import { mergeParts } from './merge.js';
import { addMesh, addPlane } from './primitives.js';

/** Doors. */
export const doorGlassMaterial = new THREE.MeshBasicMaterial({
  color: 0x3a4a46,
  map: wiredGlassTexture,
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
  addDoorTrim(
    (along, y, across, lu, ly, lv) => {
      if (d.axis === 'x')
        addMesh(d.g, new THREE.BoxGeometry(lv, ly, lu), materials.metal, d.c + across, y, m + along);
      else addMesh(d.g, new THREE.BoxGeometry(lu, ly, lv), materials.metal, m + along, y, d.c + across);
    },
    w,
    DOOR_HEIGHT,
  );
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
  mergeParts(d.g);
  buildDoorLeaf(d.h, { width: w, height: DOOR_HEIGHT, style: i, glass: doorGlassMaterial });
  d.sgn = [1, -1, -1, 1, -1][i] * -1;
});
