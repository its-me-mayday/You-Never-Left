import * as THREE from 'three';
import { scene } from '../render/renderer.js';
import { addMesh } from '../world/primitives.js';
import { headGeometry } from './anatomy.js';
import { freezePose, poseArms } from './human.js';
import { skinMaterial } from './skin.js';

const FROZEN_POSES = [
  null,
  /* 1: head bowed */ (h) => {
    h.tr.rotation.x = -0.16;
    h.head.rotation.x = -0.62;
    poseArms(h, 0.1, 0.09, 0.1);
  },
  /* 2: hands over the face */ (h) => {
    h.tr.rotation.x = -0.12;
    h.head.rotation.x = -0.3;
    poseArms(h, 0.98, 0.1, 2.12, -0.5);
  },
  /* 3: one arm out */ (h) => {
    h.AR.a.rotation.set(1.42, 0, 0.05);
    h.AR.k.rotation.x = 0.12;
    h.head.rotation.set(-0.05, 0, 0.16);
    h.tr.rotation.y = 0.12;
  },
  /* 4: off balance */ (h) => {
    h.tr.rotation.set(-0.05, 0.1, 0.13);
    h.head.rotation.set(-0.1, 0.1, -0.42);
    h.AL.a.rotation.z = -0.3;
    h.L.a.rotation.x = 0.12;
    h.L.k.rotation.x = -0.2;
  },
  /* 5: sitting */ (h) => {
    h.ra.position.y = -0.36;
    h.L.a.rotation.x = h.Rr.a.rotation.x = 1.5;
    h.L.k.rotation.x = h.Rr.k.rotation.x = -1.47;
    h.tr.rotation.x = -0.12;
    poseArms(h, 0.62, 0.1, 0.72);
    h.head.rotation.x = 0.02;
  },
  /* 6: drinking */ (h) => {
    h.AR.a.rotation.set(0.98, 0.5, 0.1);
    h.AR.k.rotation.x = 2.06;
    h.head.rotation.x = 0.16;
    h.AL.a.rotation.z = -0.1;
  },
].map(freezePose);
export const statueMaterial = skinMaterial();
export const figures = [];
export function applyPose(f, i) {
  const p = FROZEN_POSES[i];
  f.c.geometry = p.g;
  f.hips.position.copy(p.p);
  f.hips.quaternion.copy(p.q);
}
function createStatue() {
  const g = new THREE.Group();
  g.c = addMesh(g, FROZEN_POSES[0].g, statueMaterial, 0, 0, 0);
  g.hips = new THREE.Group();
  g.add(g.hips);
  g.head = addMesh(g.hips, headGeometry, statueMaterial, 0, 0, 0);
  applyPose(g, 0);
  scene.add(g);
  return g;
}
for (let i = 0; i < 22; i++) {
  const g = createStatue();
  g.visible = false;
  figures.push(g);
}
export const caretaker = createStatue();
export const clearFigures = () =>
  figures.forEach((f) => {
    f.visible = false;
    f.move = 0;
  });
export function placeFigure(i, x, z, yaw, y = 0, move = 0, ps = 0) {
  const f = figures[i];
  f.visible = true;
  f.position.set(x, y, z);
  f.rotation.set(0, yaw, 0);
  f.head.visible = true;
  f.head.rotation.set(0, 0, 0);
  applyPose(f, ps);
  f.scale.setScalar(ps ? 1 - 0.03 * ((i % 3) - 1) : 1);
  f.move = move;
  f.cast = y === 0;
  f.c.castShadow = f.head.castShadow = f.cast;
  return f;
}
