import * as THREE from 'three';
import { PI, random } from '../core/random.js';
import { clamp } from '../domain/math.js';
import { buildDoorLeaf } from '../graphics/door-leaf.js';
import { addPaper } from '../graphics/paper.js';
import { POSTERS } from '../graphics/posters.js';
import { addShopSign } from '../graphics/shop-sign.js';
import { addSign } from '../graphics/signs.js';
import { materials, phong } from '../render/materials.js';
import { makeTexture } from '../render/textures.js';
import { rooms } from './building.js';
import { addCylinder, addNeonTube } from './lamps.js';
import { mergeParts } from './merge.js';
import { addBox, addMesh, addPlane } from './primitives.js';

const BEADS = 44;
const BEAD_STEP = 0.0475;

/** Two leaves of glass and aluminium, with long handles. */
function furnishStreetDoor(r) {
  const door = new THREE.Group();
  r.g.add(door);
  const chrome = phong({ color: 0xb4bcc0, shininess: 140, specular: 0xffffff });
  const bar = (x, y, w, h, d = 0.03, z = 6.8) =>
    addMesh(door, new THREE.BoxGeometry(w, h, d), materials.metal, x, y, z, false);
  for (const x of [-1.895, -1.115]) {
    bar(x, 0.35, 0.7, 0.05);
    bar(x, 2.2, 0.7, 0.05);
    addMesh(door, new THREE.BoxGeometry(0.68, 0.26, 0.012), materials.dark, x, 0.17, 6.812, false);
    for (let i = 0; i < 5; i++) bar(x, 0.08 + i * 0.045, 0.62, 0.012, 0.014, 6.803);
    const side = x < -1.5 ? 1 : -1;
    const handle = x + side * 0.27;
    addMesh(door, new THREE.CylinderGeometry(0.017, 0.017, 0.72, 16), chrome, handle, 1.12, 6.735);
    for (const y of [0.82, 1.42]) {
      addMesh(door, new THREE.CylinderGeometry(0.011, 0.011, 0.07, 10), chrome, handle, y, 6.77).rotation.x =
        PI / 2;
    }
    addSign(0, 'push', 0.2, 0.07, x - side * 0.16, 1.62, 6.825, PI, '#c8301c', '#fff6e8');
  }
  mergeParts(door);
  // A weld is not a line: it is a row of drops, one above the other.
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 8, 6), materials.rust, BEADS);
  const place = new THREE.Object3D();
  for (let i = 0; i < BEADS; i++) {
    place.position.set(-1.51 + (((i * 13) % 7) - 3) * 0.0022, 0.13 + i * BEAD_STEP, 6.776);
    const size = 0.9 + ((i * 7) % 5) * 0.09;
    place.scale.set(size, size, 0.55);
    place.updateMatrix();
    beads.setMatrixAt(i, place.matrix);
  }
  beads.frustumCulled = false;
  r.g.add(beads);
  /** Shows the drops up to a height. */
  r.weldUpTo = (y) => (beads.count = clamp(Math.floor((y - 0.13) / BEAD_STEP) + 1, 0, BEADS));
}

/** The lobby and the booth. */
function buildLobby() {
  const r = rooms[0];
  const glass = new THREE.MeshPhongMaterial({
    color: 0x6f9a96,
    transparent: true,
    opacity: 0.16,
    shininess: 200,
    specular: 0xffffff,
    depthWrite: false,
  });
  r.obstacles.push([1, 0, 4, 2.6]);
  const b = (a, c, d, e, f, g, m) => addBox(r, a, c, d, e, f, g, m);
  b(0.95, 0, 0.12, 1.03, 0.95, 2.6, materials.teal);
  b(0.95, 0, 2.55, 2.75, 0.95, 2.63, materials.teal);
  b(3.7, 0, 2.55, 3.88, 3.2, 2.63, materials.metal);
  b(0.95, 2.35, 0.12, 1.03, 3.2, 2.6, materials.teal);
  b(0.95, 2.35, 2.55, 3.88, 3.2, 2.63, materials.teal);
  b(0.93, 0.9, 2.53, 1.05, 2.4, 2.65, materials.metal);
  b(2.7, 0, 2.53, 2.8, 2.4, 2.65, materials.metal);
  b(0.9, 0.92, 0.12, 1.08, 0.98, 2.65, materials.metal);
  b(0.95, 0.92, 2.5, 2.75, 0.98, 2.68, materials.metal);
  const g1 = addPlane(r.g, 2.43, 1.4, glass, 0.99, 1.66, 1.33, 0, -PI / 2);
  const g2 = addPlane(r.g, 1.65, 1.4, glass, 1.87, 1.66, 2.59, 0, 0);
  g1.receiveShadow = g2.receiveShadow = false;
  r.boothDoor = new THREE.Group();
  r.boothDoor.position.set(2.8, 0, 2.59);
  r.g.add(r.boothDoor);
  buildDoorLeaf(r.boothDoor, { width: 0.92, height: 2.33, style: 5 });
  b(1.05, 0.74, 0.15, 1.6, 0.78, 2.4, materials.wood);
  b(2.1, 0.42, 0.5, 2.55, 0.46, 0.95, materials.dark);
  b(2.1, 0.46, 0.46, 2.55, 0.95, 0.5, materials.dark);
  addBox(r, -3.85, 0.4, 5.2, -3.35, 0.46, 6.7, materials.wood, true);
  addBox(r, -3.6, 0, 5.3, -3.5, 0.4, 5.4, materials.metal);
  addBox(r, -3.6, 0, 6.5, -3.5, 0.4, 6.6, materials.metal);
  /* street door */
  for (const x of [-2.32, -1.55, -0.76]) {
    b(x, 0, 6.8, x + 0.08, 2.3, 6.9, materials.metal);
  }
  b(-2.32, 2.24, 6.8, -0.68, 2.34, 6.9, materials.metal);
  b(-2.3, 0, 6.82, -0.7, 0.32, 6.88, materials.metal);
  furnishStreetDoor(r);
  const no = makeTexture(256, 256, (g, w) => {
    const q = g.createLinearGradient(0, 0, 0, w);
    q.addColorStop(0, '#0a1424');
    q.addColorStop(0.6, '#13233a');
    q.addColorStop(1, '#0a0f16');
    g.fillStyle = q;
    g.fillRect(0, 0, w, w);
    const l = g.createRadialGradient(176, 70, 0, 176, 70, 90);
    l.addColorStop(0, '#ffd08a');
    l.addColorStop(0.12, '#c8843a88');
    l.addColorStop(1, '#0000');
    g.fillStyle = l;
    g.fillRect(0, 0, w, w);
    g.fillStyle = '#05080c';
    g.fillRect(172, 70, 5, 190);
    g.fillRect(0, 205, w, 60);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = '#ffffff0e';
      g.fillRect(random() * w, random() * w, 2, 2 + random() * 8);
    }
  });
  no.encoding = THREE.sRGBEncoding;
  r.night = new THREE.MeshBasicMaterial({
    map: no,
    fog: false,
  });
  const vt = addMesh(r.g, new THREE.PlaneGeometry(1.6, 2), r.night, -1.5, 1.3, 6.86, false);
  vt.rotation.y = PI;
  vt.position.z = 6.835;
  r.weld = addMesh(
    r.g,
    new THREE.BoxGeometry(0.035, 2.1, 0.03),
    new THREE.MeshBasicMaterial({
      color: 0x6a3a1a,
    }),
    -1.51,
    1.15,
    6.79,
    false,
  );

  const ck = addMesh(
    r.g,
    new THREE.CylinderGeometry(0.24, 0.24, 0.05, 32),
    materials.white,
    -0.2,
    2.45,
    0.15,
  );
  ck.rotation.x = PI / 2;
  const h1 = b(-0.21, 2.45, 0.18, -0.19, 2.62, 0.19, materials.dark);
  const h2 = b(-0.21, 2.44, 0.18, -0.19, 2.56, 0.19, materials.dark);
  h1.geometry.translate(0, 0.085, 0);
  h1.position.y = 2.45;
  h1.rotation.z = (2 * PI) / 3;
  h2.geometry.translate(0, 0.06, 0);
  h2.position.y = 2.45;
  h2.rotation.z = 2.0;
  r.clock = h1;
  r.clockHour = h2;
}
/** The changing room. */
function furnishLobby() {
  const r = rooms[0];
  const b = (...a) => addBox(r, ...a);
  addNeonTube(0, -1.6, 3.1, 2.1);
  addNeonTube(0, -1.6, 3.1, 5);
  addShopSign();
  /* notice board */
  b(-3.45, 1.15, 0.13, -2.35, 1.95, 0.16, materials.wood);
  b(
    -3.4,
    1.2,
    0.15,
    -2.4,
    1.9,
    0.17,
    phong({
      color: 0xb58a52,
      shininess: 3,
    }),
  );
  r.board = [
    addPaper(0, 0.31, 0.42, -3.24, 1.63, 0.176, 0, POSTERS.hours, {
      changes: 1,
      tilt: -0.02,
    }),
    addPaper(0, 0.29, 0.38, -2.9, 1.67, 0.176, 0, POSTERS.aquafit, {
      changes: 1,
      folds: 0,
      tilt: 0.03,
    }),
    addPaper(0, 0.26, 0.38, -2.58, 1.66, 0.176, 0, POSTERS.trophy, {
      changes: 1,
      folds: 0,
      tilt: -0.03,
    }),
    addPaper(0, 0.27, 0.19, -2.92, 1.36, 0.176, 0, POSTERS.passes, {
      changes: 1,
      folds: 0,
      tilt: -0.05,
    }),
    addPaper(0, 0.21, 0.24, -2.58, 1.345, 0.176, 0, POSTERS.shifts, {
      changes: 1,
      tilt: 0.04,
    }),
  ];
  r.calendar = addPaper(0, 0.36, 0.5, -0.85, 1.72, 0.152, 0, POSTERS.calendar, {
    changes: 1,
    folds: 0,
    tilt: 0,
    curl: 0.02,
  });
  r.cat = addPaper(0, 0.29, 0.4, 0.38, 1.72, 0.152, 0, POSTERS.cat, {
    changes: 1,
    tape: 1,
    tilt: 0.05,
  });
  addPaper(0, 0.7, 0.95, -3.845, 1.8, 6.0, PI / 2, POSTERS.rules, {
    changes: 1,
    folds: 0,
    tilt: 0,
    curl: 0.006,
  });
  r.exitSign = addSign(0, 'exit', 0.82, 0.27, -1.5, 2.62, 6.87, PI, '#0a7a3e', '#f2fff4', 1);
  /* doormat, plant, radiator, bin */
  b(-2.3, 0, 5.75, -0.7, 0.015, 6.65, materials.dark);
  addCylinder(0, 0.2, 0.15, 0.38, materials.rust, 3.4, 0.19, 6.4);
  for (let i = 0; i < 16; i++) {
    const l = addMesh(r.g, new THREE.BoxGeometry(0.05, 0.75, 0.01), materials.green, 3.4, 0.62, 6.4);
    l.geometry.translate(0, 0.2, 0);
    l.rotation.set(0.35 + random() * 0.5, i * 0.8, 0, 'YXZ');
  }
  r.obstacles.push([3.15, 6.15, 3.65, 6.65]);
  for (let i = 0; i < 12; i++) {
    b(0.6 + i * 0.11, 0.18, 6.74, 0.68 + i * 0.11, 0.78, 6.86, materials.white);
  }
  addCylinder(0, 0.14, 0.12, 0.5, materials.metal, -0.3, 0.25, 6.55);
  r.obstacles.push([-0.45, 6.4, -0.15, 6.7]);
  /* counter */
  b(0.88, 0.93, 0.1, 1.12, 0.99, 2.72, materials.wood);
  b(0.93, 0.93, 2.46, 2.8, 0.99, 2.72, materials.wood);
  addSign(0, 'cash', 0.6, 0.2, 0.94, 2.65, 1.3, -PI / 2);
  addSign(0, 'ticketPrice', 0.5, 0.34, 0.944, 0.6, 1.3, -PI / 2, '#f0ead8', '#1c4a52');
  addSign(0, 'changing', 0.9, 0.22, -3.87, 2.42, 4, PI / 2);
  addSign(0, 'noEntry', 0.6, 0.3, 3.87, 2.42, 5.2, -PI / 2, '#a82a1c');
}

export function createLobby() {
  buildLobby();
  furnishLobby();
}
