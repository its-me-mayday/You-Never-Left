import * as THREE from 'three';
import { PI } from '../core/random.js';
import { materials } from '../render/materials.js';
import { scene, vec } from '../render/renderer.js';
import { rooms } from './building.js';
import { addMesh } from './primitives.js';

/** Light switches. */
export const switches = [
  null,
  {
    p: vec(-10.95, 1.3, 0.13),
    ry: 0,
  },
  {
    p: vec(-8.13, 1.3, -5.75),
    ry: -PI / 2,
  },
  {
    p: vec(10.4, 1.3, -0.13),
    ry: PI,
  },
  {
    p: vec(4.13, 1.3, 4.1),
    ry: PI / 2,
  },
];
switches.forEach((s) => {
  if (!s) {
    return;
  }
  const g = (s.g = new THREE.Group());
  g.position.copy(s.p);
  g.rotation.y = s.ry;
  scene.add(g);
  addMesh(g, new THREE.BoxGeometry(0.18, 0.26, 0.04), materials.white, 0, 0, 0);
  s.l = addMesh(g, new THREE.BoxGeometry(0.07, 0.12, 0.05), materials.dark, 0, 0, 0.03);
  s.led = addMesh(
    g,
    new THREE.BoxGeometry(0.12, 0.035, 0.02),
    new THREE.MeshBasicMaterial({
      color: 0xff3020,
      fog: false,
    }),
    0,
    0.18,
    0.01,
    false,
  );
});
export const beacon = new THREE.Mesh(
  new THREE.CylinderGeometry(0.16, 0.5, 5.6, 20, 1, true),
  new THREE.MeshBasicMaterial({
    color: 0xff2a14,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  }),
);
beacon.position.set(9.5, 0.6, -9);
beacon.visible = false;
rooms[3].g.add(beacon);
