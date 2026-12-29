import * as THREE from 'three';
import { PI } from '../core/random.js';
import { addSign } from '../graphics/signs.js';
import { materials } from '../render/materials.js';
import { rooms } from './building.js';
import { addNeonTube } from './lamps.js';
import { buildMachinery, dressFan, finishMachinery } from './machinery.js';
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
  buildMachinery();
  const cage = new THREE.Group();
  cage.position.set(13, 2.05, 1.35);
  cage.lookAt(6, 1, 5);
  r.g.add(cage);
  fan = new THREE.Group();
  /** 1 is its normal speed. */
  fan.power = 1;
  cage.add(fan);
  for (let i = 0; i < 4; i++) {
    const b = addMesh(fan, new THREE.BoxGeometry(0.24, 0.5, 0.02), materials.metal, 0, 0, 0);
    b.geometry.translate(0, 0.32, 0);
    b.rotation.z = (i * PI) / 2;
  }
  addMesh(fan, new THREE.SphereGeometry(0.1, 12, 8), materials.dark, 0, 0, 0);
  r.obstacles.push([12.8, 0.1, 13.9, 1.7]);
  dressFan(cage, [13, 1.35]);
  finishMachinery(cage, fan);
}
buildPumps();
function furnishPumpRoom() {
  const r = rooms[4];
  const b = (...a) => addBox(r, ...a);
  addNeonTube(4, 7, 3.2, 3.2);
  addNeonTube(4, 11, 3.2, 3);
  r.obstacles.push([8.3, 0.1, 9.9, 0.5]);
  r.pilotLights = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.MeshBasicMaterial({
      color: i % 3 ? 0x30ff60 : 0xff4020,
      fog: false,
    });
    addMesh(
      r.g,
      new THREE.SphereGeometry(0.028, 16, 10),
      m,
      8.6 + (i % 5) * 0.24,
      1.75 - ((i / 5) | 0) * 0.16,
      0.428,
      false,
    );
    addMesh(
      r.g,
      new THREE.TorusGeometry(0.034, 0.007, 8, 22),
      materials.chrome,
      8.6 + (i % 5) * 0.24,
      1.75 - ((i / 5) | 0) * 0.16,
      0.43,
      false,
    );
    m.userData.hex = m.color.getHex();
    r.pilotLights.push(m);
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
