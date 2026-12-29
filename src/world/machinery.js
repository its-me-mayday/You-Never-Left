/** The machines of the pump room: three filters, the pump that feeds them and what controls it all. */
import * as THREE from 'three';
import { PI } from '../core/random.js';
import { cupboardTexture, dialTexture, panelTexture, tankTexture } from '../graphics/machine-paint.js';
import { materials, phong } from '../render/materials.js';
import { rooms } from './building.js';
import { mergeParts } from './merge.js';
import { addBox, addMesh } from './primitives.js';

const room = rooms[4];
/** Everything here that never moves. */
const still = { g: new THREE.Group(), obstacles: room.obstacles };
room.g.add(still.g);
const steel = phong({ color: 0xa8b0b2, shininess: 120, specular: 0xaaaaaa });
const brass = phong({ color: 0xb08a3a, shininess: 110, specular: 0x998855 });
const cast = phong({ color: 0x3a4a4a, shininess: 40, specular: 0x333333 });
const blue = phong({ color: 0x1d5f8a, shininess: 60, specular: 0x444444 });
const redPaint = phong({ color: 0xa82a1c, shininess: 70, specular: 0x553333 });
const yellowPaint = phong({ color: 0xd8a828, shininess: 40 });
const dialFace = phong({ map: dialTexture, shininess: 90, specular: 0x666666 });
const lens = phong({ color: 0xffffff, transparent: true, opacity: 0.16, shininess: 220, specular: 0xffffff });

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const tube = (r, h, n = 24) => new THREE.CylinderGeometry(r, r, h, n);
const torus = (r, thickness, n = 28) => new THREE.TorusGeometry(r, thickness, 10, n);

/** A cylinder that looks at the room, with its axis along z. */
function disc(parent, r, depth, material, x, y, z, n) {
  const mesh = addMesh(parent, tube(r, depth, n), material, x, y, z);
  mesh.rotation.x = PI / 2;
  return mesh;
}

/** Bolts in a circle; `axis` is 'y' for horizontal flanges and 'z' for vertical ones. */
function bolts(parent, count, r, x, y, z, axis) {
  const geometry = tube(0.013, 0.026, 6);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * PI * 2;
    const [a, b] = [Math.cos(angle) * r, Math.sin(angle) * r];
    const bolt = addMesh(
      parent,
      geometry,
      steel,
      x + a,
      axis === 'y' ? y : y + b,
      axis === 'y' ? z + b : z,
      false,
    );
    if (axis === 'z') bolt.rotation.x = PI / 2;
  }
}

function flange(parent, r, x, y, z) {
  addMesh(parent, tube(r, 0.028), cast, x, y - 0.016, z);
  addMesh(parent, tube(r, 0.028), cast, x, y + 0.016, z);
  bolts(parent, 8, r - 0.022, x, y, z, 'y');
}

/**
 * A round instrument with a needle that can be turned.
 * @returns {THREE.Mesh} the needle
 */
function addGauge(parent, r, x, y, z) {
  disc(parent, r, 0.04, cast, x, y, z - 0.012);
  const face = addMesh(parent, new THREE.CircleGeometry(r * 0.92, 32), dialFace, x, y, z + 0.0095, false);
  const needle = addMesh(room.g, box(r * 0.07, r * 0.78, 0.004), materials.red, x, y, z + 0.015, false);
  needle.geometry.translate(0, r * 0.3, 0);
  disc(parent, r * 0.1, 0.012, materials.black, x, y, z + 0.018);
  addMesh(parent, torus(r * 0.96, r * 0.075), steel, x, y, z + 0.012, false);
  addMesh(parent, new THREE.CircleGeometry(r * 0.9, 32), lens, x, y, z + 0.024, false);
  face.receiveShadow = false;
  return needle;
}

/** The outline of a tank with rounded ends, turned around its axis. */
function domeProfile(radius, half) {
  const points = [];
  for (let i = 0; i <= 8; i++) {
    const angle = (i / 8) * (PI / 2);
    points.push(new THREE.Vector2(Math.max(0.001, Math.sin(angle) * radius), Math.cos(angle) * 0.17));
  }
  return new THREE.LatheGeometry(
    points.map(({ x, y }) => new THREE.Vector2(x, y + half)),
    40,
  );
}

const TANK = { radius: 0.38, half: 0.42 };

function buildFilter(x, number) {
  const z = 6.1;
  addBox(still, x - 0.5, 0, 5.6, x + 0.5, 0.16, 6.5, materials.concrete, true);
  addBox(still, x - 0.5, 0.12, 5.596, x + 0.5, 0.162, 5.6, yellowPaint);
  const tank = new THREE.Group();
  tank.position.set(x, 0.8, z);
  room.g.add(tank);
  const { radius, half } = TANK;
  const body = addMesh(
    tank,
    tube(radius, half * 2, 44),
    phong({ map: tankTexture(number), shininess: 85, specular: 0x4a4a4a }),
    0,
    0,
    0,
  );
  // The number faces who walks in.
  body.rotation.y = 0;
  const cap = domeProfile(radius, half);
  const enamel = phong({ color: 0x2f7d72, shininess: 85, specular: 0x4a4a4a });
  addMesh(tank, cap, enamel, 0, 0, 0);
  addMesh(tank, cap, enamel, 0, 0, 0).rotation.x = PI;
  for (const y of [-half, half]) {
    const seam = addMesh(tank, torus(radius + 0.002, 0.012, 44), cast, 0, y, 0, false);
    seam.rotation.x = PI / 2;
  }
  for (const angle of [PI / 4, (3 * PI) / 4, (5 * PI) / 4, (7 * PI) / 4]) {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    addMesh(still.g, box(0.07, 0.36, 0.07), cast, x + cos * 0.3, 0.32, z + sin * 0.3);
    addMesh(still.g, box(0.15, 0.02, 0.15), cast, x + cos * 0.32, 0.17, z + sin * 0.32);
  }
  // Inspection hatch, looking at the room.
  disc(tank, 0.125, 0.05, cast, 0, -0.06, -radius - 0.004, 32);
  disc(tank, 0.105, 0.03, enamel, 0, -0.06, -radius - 0.034, 32);
  bolts(tank, 10, 0.113, 0, -0.06, -radius - 0.03, 'z');
  addMesh(tank, box(0.02, 0.05, 0.05), steel, 0, -0.06, -radius - 0.06);
  sightGlass(tank, -0.27, radius);
  buildValve(x, z);
  return tank;
}

/** A glass tube that shows how high the water is inside. */
function sightGlass(tank, x, radius) {
  const z = -Math.sqrt(radius ** 2 - x ** 2) - 0.045;
  addMesh(tank, tube(0.014, 0.5, 12), lens, x, 0.05, z, false);
  addMesh(
    tank,
    tube(0.0095, 0.31, 12),
    phong({ color: 0x5ab8a8, emissive: 0x0c2a26, shininess: 120 }),
    x,
    -0.04,
    z,
    false,
  );
  for (const y of [-0.21, 0.31]) {
    disc(tank, 0.02, 0.07, brass, x, y, z + 0.02, 14);
    addMesh(tank, tube(0.02, 0.035, 6), brass, x, y, z);
  }
}

/** The pipe that leaves from the top, its flanges, and the wheel that closes it. */
function buildValve(x, z) {
  const { g } = still;
  addMesh(g, tube(0.085, 0.62), materials.rust, x, 1.62, z);
  flange(g, 0.145, x, 1.44, z);
  flange(g, 0.145, x, 1.94, z);
  addMesh(g, tube(0.085, 0.5), materials.pipe, x, 2.2, z);
  addMesh(g, new THREE.SphereGeometry(0.135, 24, 18), cast, x, 1.5 + 0.15, z);
  // The stem comes out towards the room, and the wheel is on it.
  disc(g, 0.075, 0.16, cast, x, 1.65, z - 0.15);
  disc(g, 0.1, 0.03, cast, x, 1.65, z - 0.235);
  bolts(g, 6, 0.082, x, 1.65, z - 0.25, 'z');
  disc(g, 0.017, 0.2, brass, x, 1.65, z - 0.33, 12);
  addGauge(g, 0.075, x + 0.25, 1.6, z - 0.4);
  addMesh(g, tube(0.012, 0.3, 10), brass, x + 0.25, 1.42, z - 0.36);
  const wheel = addMesh(room.g, torus(0.17, 0.018, 36), redPaint, x, 1.65, z - 0.42);
  for (let i = 0; i < 3; i++)
    addMesh(wheel, box(0.33, 0.02, 0.014), redPaint, 0, 0, 0).rotation.z = (i * PI) / 3;
  disc(wheel, 0.038, 0.04, redPaint, 0, 0, 0);
  disc(wheel, 0.018, 0.056, brass, 0, 0, 0, 6);
  room.wheels.push(wheel);
}

/** Electric motor and pump on one frame: fins, fan cover, snail-shaped body. */
function buildMotor() {
  const g = new THREE.Group();
  g.position.set(5.75, 0, 6.15);
  room.g.add(g);
  room.obstacles.push([5.12, 5.8, 6.38, 6.5]);
  addMesh(g, box(1.24, 0.12, 0.6), materials.concrete, 0, 0.06, 0);
  for (const z of [-0.17, 0.17]) addMesh(g, box(1.12, 0.07, 0.06), cast, 0, 0.155, z);
  const along = (r, length, material, x, n = 32) => {
    const mesh = addMesh(g, tube(r, length, n), material, x, 0.44, 0);
    mesh.rotation.z = PI / 2;
    return mesh;
  };
  along(0.165, 0.52, blue, 0.22);
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * PI * 2;
    const fin = addMesh(
      g,
      box(0.48, 0.035, 0.008),
      blue,
      0.22,
      0.44 + Math.sin(angle) * 0.178,
      Math.cos(angle) * 0.178,
      false,
    );
    fin.rotation.x = PI / 2 - angle;
  }
  along(0.19, 0.12, cast, 0.52);
  for (const r of [0.05, 0.09, 0.13, 0.17])
    addMesh(g, torus(r, 0.004), steel, 0.583, 0.44, 0, false).rotation.y = PI / 2;
  along(0.045, 0.2, steel, -0.12, 20);
  along(0.1, 0.05, yellowPaint, -0.14, 24);
  addMesh(g, box(0.18, 0.12, 0.13), cast, 0.2, 0.66, 0);
  addMesh(g, box(0.15, 0.02, 0.1), steel, 0.2, 0.728, 0, false);
  // The pump: a round body and the pipe that goes up to the others.
  along(0.225, 0.16, redPaint, -0.36, 40);
  const snail = addMesh(g, torus(0.2, 0.075, 40), redPaint, -0.36, 0.44, 0);
  snail.rotation.y = PI / 2;
  along(0.12, 0.05, cast, -0.47, 24);
  addMesh(g, tube(0.075, 1.35), materials.pipe, -0.36, 1.3, 0.16);
  flange(g, 0.125, -0.36, 0.76, 0.16);
  flange(g, 0.125, -0.36, 1.86, 0.16);
  mergeParts(g);
}

/** Two steel cupboards full of switches, with the cables that go up from them. */
function buildCupboards() {
  addBox(still, 5.6, 0, 0.12, 7.6, 0.1, 0.72, cast, true);
  addBox(still, 5.6, 0.1, 0.12, 7.6, 1.7, 0.69, phong({ color: 0x7a847e, shininess: 50 }));
  addBox(still, 5.56, 1.7, 0.12, 7.64, 1.74, 0.75, cast);
  [6.02, 6.6, 7.18].forEach((x, i) => {
    const door = phong({ map: cupboardTexture(i * 83 + 29), shininess: 55, specular: 0x3a3a3a });
    addMesh(still.g, box(0.63, 1.54, 0.03), cast, x, 0.9, 0.695, false);
    addMesh(still.g, new THREE.PlaneGeometry(0.61, 1.52), door, x, 0.9, 0.7115, false);
    disc(still.g, 0.024, 0.02, steel, x + 0.24, 0.92, 0.72);
    addMesh(still.g, box(0.02, 0.13, 0.022), materials.black, x + 0.24, 0.9, 0.738, false);
    for (const y of [0.3, 1.5]) addMesh(still.g, tube(0.011, 0.09, 10), steel, x - 0.31, y, 0.718, false);
  });
  // The big red button nobody pressed.
  addMesh(still.g, box(0.11, 0.11, 0.05), yellowPaint, 6.6, 0.66, 0.735, false);
  disc(still.g, 0.036, 0.05, redPaint, 6.6, 0.66, 0.78);
  for (const [x, r] of [
    [5.8, 0.035],
    [5.92, 0.035],
    [6.04, 0.022],
    [7.2, 0.05],
    [7.4, 0.035],
  ]) {
    addMesh(still.g, tube(r, 1.7, 16), materials.pipe, x, 2.57, 0.3);
    addMesh(still.g, tube(r + 0.014, 0.05, 16), cast, x, 1.765, 0.3);
    addMesh(still.g, box(r * 2 + 0.07, 0.03, 0.05), steel, x, 2.5, 0.16);
  }
}

/** Frame, dials, knobs and keys of the control panel; the lamps are added by the room. */
function buildPanel() {
  const { g } = still;
  addBox(still, 8.4, 0.5, 0.13, 9.8, 2, 0.42, cast);
  addMesh(
    g,
    new THREE.PlaneGeometry(1.36, 1.46),
    phong({ map: panelTexture, shininess: 45, specular: 0x333333 }),
    9.1,
    1.25,
    0.4215,
    false,
  );
  for (const y of [0.505, 1.995]) addBox(still, 8.38, y - 0.02, 0.4, 9.82, y + 0.02, 0.44, steel);
  for (const x of [8.4, 9.8]) addBox(still, x - 0.02, 0.5, 0.4, x + 0.02, 2, 0.44, steel);
  room.needles = [8.76, 9.4].map((x) => addGauge(g, 0.13, x, 1.05, 0.44));
  for (let i = 0; i < 6; i++) {
    const x = 8.6 + i * 0.2;
    disc(g, 0.032, 0.014, steel, x, 0.76, 0.43);
    disc(g, 0.023, 0.05, i === 4 ? redPaint : materials.black, x, 0.76, 0.45);
    addMesh(g, box(0.006, 0.036, 0.004), materials.white, x, 0.766, 0.477, false).rotation.z =
      ((i * 5) % 7) * 0.35 - 1;
  }
  for (const x of [8.6, 9.1, 9.6]) addMesh(g, tube(0.03, 1.3, 14), materials.pipe, x, 2.65, 0.25);
}

/** Wire guard, motor and foot of the fan; `cage` looks where the fan blows. */
export function dressFan(cage, foot) {
  for (const z of [-0.09, 0.09]) {
    for (const r of [0.16, 0.28, 0.4, 0.52]) addMesh(cage, torus(r, 0.004, 40), steel, 0, 0, z, false);
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * PI * 2;
      const wire = addMesh(
        cage,
        box(0.006, 0.52, 0.006),
        steel,
        Math.sin(angle) * 0.36,
        Math.cos(angle) * 0.36,
        z,
        false,
      );
      wire.rotation.z = -angle;
    }
  }
  addMesh(cage, torus(0.62, 0.028, 40), blue, 0, 0, 0.09);
  addMesh(cage, torus(0.62, 0.028, 40), blue, 0, 0, -0.09);
  disc(cage, 0.115, 0.26, blue, 0, 0, -0.24);
  disc(cage, 0.05, 0.03, steel, 0, 0, 0.1);
  const [x, z] = foot;
  addMesh(still.g, tube(0.035, 1.45, 18), steel, x, 0.74, z);
  addMesh(still.g, tube(0.05, 0.4, 18), cast, x, 0.24, z);
  addMesh(still.g, new THREE.CylinderGeometry(0.27, 0.32, 0.06, 32), cast, x, 0.03, z);
  addMesh(still.g, torus(0.3, 0.012, 32), yellowPaint, x, 0.058, z, false).rotation.x = PI / 2;
}

export function buildMachinery() {
  room.wheels = [];
  room.tanks = [7, 9.4, 11.8].map((x, i) => buildFilter(x, i + 1));
  buildMotor();
  buildCupboards();
  buildPanel();
}

/** Call it once everything is in place. */
export function finishMachinery(...groups) {
  [still.g, ...room.tanks, ...room.wheels, ...groups].forEach(mergeParts);
}
