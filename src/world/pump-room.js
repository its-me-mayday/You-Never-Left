import * as THREE from 'three';
import { PI } from '../core/random.js';
import { addSign } from '../graphics/signs.js';
import { materials, phong } from '../render/materials.js';
import { rooms } from './building.js';
import { addCylinder, addNeonTube } from './lamps.js';
import { addBox, addMesh } from './primitives.js';

/** The pump room. */
export let fan;
function buildPumps() {
  const r = rooms[4];
  for (let i = 0; i < 5; i++) {
    const p = addMesh(
      r.g,
      new THREE.CylinderGeometry(0.07 + (i % 2) * 0.05, 0.07 + (i % 2) * 0.05, 9.7, 12),
      i % 2 ? materials.rust : materials.pipe,
      9,
      2.9 - i * 0.24,
      6.6,
    );
    p.rotation.z = PI / 2;
  }
  for (const x of [7, 9.4, 11.8]) {
    addBox(r, x - 0.5, 0, 5.6, x + 0.5, 0.25, 6.5, materials.concrete, true);
    const t = addMesh(r.g, new THREE.CylinderGeometry(0.38, 0.38, 1.1, 20), materials.teal, x, 0.8, 6.1);
    (r.tanks = r.tanks || []).push(t);
    addMesh(r.g, new THREE.CylinderGeometry(0.12, 0.12, 1.3, 12), materials.rust, x, 1.9, 6.1);
    const wheel = addMesh(
      r.g,
      new THREE.TorusGeometry(0.17, 0.025, 8, 20),
      phong({
        color: 0x9a2a1c,
      }),
      x,
      1.5,
      5.68,
    );
    for (const turn of [0, PI / 2]) {
      addMesh(wheel, new THREE.BoxGeometry(0.33, 0.022, 0.016), wheel.material, 0, 0, 0).rotation.z = turn;
    }
    (r.wheels = r.wheels || []).push(wheel);
  }
  for (const z of [1, 2.2, 3.4]) {
    addMesh(r.g, new THREE.CylinderGeometry(0.05, 0.05, 3.3, 10), materials.rust, 6.2, 1.65, 0.4 + z * 0.05);
  }
  addBox(r, 5.6, 0, 0.12, 7.6, 1.7, 0.7, materials.metal, true);
  const cage = new THREE.Group();
  cage.position.set(13, 2.05, 1.35);
  cage.lookAt(6, 1, 5);
  r.g.add(cage);
  addMesh(cage, new THREE.TorusGeometry(0.62, 0.05, 8, 32), materials.dark, 0, 0, 0);
  fan = new THREE.Group();
  /** 1 is its normal speed. */
  fan.power = 1;
  cage.add(fan);
  for (let i = 0; i < 4; i++) {
    const b = addMesh(fan, new THREE.BoxGeometry(0.24, 0.56, 0.03), materials.dark, 0, 0, 0);
    b.geometry.translate(0, 0.32, 0);
    b.rotation.z = (i * PI) / 2;
  }
  addMesh(fan, new THREE.SphereGeometry(0.1, 12, 8), materials.dark, 0, 0, 0);
  r.obstacles.push([12.8, 0.1, 13.9, 1.7]);
  addBox(r, 12.96, 0, 1.31, 13.04, 1.45, 1.39, materials.metal);
}
buildPumps();
function furnishPumpRoom() {
  const r = rooms[4];
  const b = (...a) => addBox(r, ...a);
  addNeonTube(4, 7, 3.2, 3.2);
  addNeonTube(4, 11, 3.2, 3);
  b(8.4, 0.5, 0.13, 9.8, 2, 0.42, materials.metal);
  r.obstacles.push([8.3, 0.1, 9.9, 0.5]);
  r.pilotLights = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.MeshBasicMaterial({
      color: i % 3 ? 0x30ff60 : 0xff4020,
      fog: false,
    });
    addMesh(
      r.g,
      new THREE.BoxGeometry(0.05, 0.05, 0.02),
      m,
      8.6 + (i % 5) * 0.24,
      1.75 - ((i / 5) | 0) * 0.16,
      0.43,
      false,
    );
    m.userData.hex = m.color.getHex();
    r.pilotLights.push(m);
  }
  r.needles = [];
  for (const x of [8.75, 9.4]) {
    addCylinder(4, 0.13, 0.13, 0.03, materials.white, x, 1.1, 0.43, 'z', false);
    const needle = b(x - 0.005, 1.1, 0.445, x + 0.005, 1.2, 0.45, materials.red);
    needle.geometry.translate(0, 0.05, 0);
    needle.position.y = 1.1;
    r.needles.push(needle);
  }
  addSign(4, 'danger', 0.5, 0.34, 8.05, 1.7, 0.155, 0, '#e8b828', '#14100a');
  for (let i = 0; i < 24; i++) {
    const q = addMesh(
      r.g,
      new THREE.PlaneGeometry(0.16, 0.2),
      i % 2 ? materials.yellow : materials.black,
      6.2 + i * 0.27,
      0.006,
      5.35,
      false,
    );
    q.rotation.x = -PI / 2;
  }
  addSign(4, 'entrance', 0.8, 0.22, 4.128, 2.55, 5.2, PI / 2);
  b(12.9, 0, 5.6, 13.6, 0.7, 6.4, materials.wood, true);
  b(13, 0.7, 5.7, 13.5, 1.1, 6.2, materials.wood);
}
furnishPumpRoom();
