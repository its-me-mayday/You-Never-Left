/**
 * Knife switches: an enamel plate, copper contacts, a lever with a crossbar and a pilot lamp.
 * `lever.to` is where the lever is going, `grip` is the point where a hand holds it.
 */
import * as THREE from 'three';
import { PI } from '../core/random.js';
import { addDropShadow } from '../graphics/drop-shadow.js';
import { drawText, paintedTexture, roundedBox, wearOut } from '../graphics/print.js';
import { t } from '../i18n/index.js';
import { materials, phong } from '../render/materials.js';
import { scene, vec } from '../render/renderer.js';
import { makeTexture } from '../render/textures.js';
import { rooms } from './building.js';
import { addMesh } from './primitives.js';

const WIDTH = 0.3;
const HEIGHT = 0.5;
const LEVER_LENGTH = 0.15;
/** Lever angles, from straight up: the current passes when it is up. */
export const LEVER_ON = 0.2;
export const LEVER_OFF = PI - 0.2;
export const LAMP = { TODO: 0xff3020, DONE: 0x1a7a3a };

/** Room `i` has the switch at index `i`; the lobby has none. */
export const switches = [
  null,
  { p: vec(-10.95, 1.3, 0.13), ry: 0 },
  { p: vec(-8.13, 1.3, -5.75), ry: -PI / 2 },
  { p: vec(10.4, 1.3, -0.13), ry: PI },
  { p: vec(4.13, 1.3, 4.1), ry: PI / 2 },
];

const copper = phong({ color: 0xb8703a, shininess: 110, specular: 0xa08060 });
const bakelite = phong({ color: 0x9a1c12, shininess: 120, specular: 0x777777 });
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

const haloTexture = makeTexture(64, 64, (g) => {
  const light = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, '#ffffff');
  light.addColorStop(0.25, '#777777');
  light.addColorStop(1, '#000000');
  g.fillStyle = light;
  g.fillRect(0, 0, 64, 64);
});

function plateTexture(seed) {
  return paintedTexture(512, Math.round((512 * HEIGHT) / WIDTH), (g, W, H) => {
    g.fillStyle = '#d9d2bb';
    g.fillRect(0, 0, W, H);
    // A worn hazard border: this is not a switch for guests.
    g.save();
    g.beginPath();
    g.rect(0, H * 0.87, W, H * 0.13);
    g.clip();
    g.fillStyle = '#e8b828';
    g.fillRect(0, H * 0.87, W, H * 0.13);
    g.fillStyle = '#17140e';
    for (let x = -120; x < W; x += 92) {
      g.beginPath();
      g.moveTo(x, H);
      g.lineTo(x + 46, H);
      g.lineTo(x + 46 + 110, H * 0.87);
      g.lineTo(x + 110, H * 0.87);
      g.fill();
    }
    g.restore();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#22303a';
    drawText(g, t('sign.lights'), W * 0.3, H * 0.09, 74, W * 0.44);
    g.fillStyle = '#b0261a';
    drawText(g, 'I', W * 0.87, H * 0.3, 110, 90);
    g.fillStyle = '#22303a';
    drawText(g, 'O', W * 0.87, H * 0.72, 110, 90);
    // Years of fingers around the lever.
    for (let i = 0; i < 5; i++) {
      const smear = g.createRadialGradient(W / 2, H * (0.3 + i * 0.1), 0, W / 2, H * (0.3 + i * 0.1), 130);
      smear.addColorStop(0, '#3a2a1420');
      smear.addColorStop(1, '#3a2a1400');
      g.fillStyle = smear;
      g.fillRect(0, 0, W, H);
    }
    wearOut(g, W, H, 170, seed, '#5a34141f');
  });
}

function addContacts(g) {
  for (const x of [-0.045, 0.045]) {
    for (const y of [0.075, -0.145]) {
      for (const side of [-1, 1]) {
        addMesh(g, box(0.005, 0.034, 0.04), copper, x + side * 0.009, y, 0.045);
      }
      addMesh(g, box(0.034, 0.045, 0.012), copper, x, y, 0.03);
    }
    addMesh(g, box(0.034, 0.034, 0.03), copper, x, -0.035, 0.036);
    addMesh(
      g,
      new THREE.CylinderGeometry(0.006, 0.006, 0.04, 10),
      materials.chrome,
      x,
      -0.035,
      0.052,
    ).rotation.z = PI / 2;
  }
}

function addLever(g) {
  const lever = new THREE.Group();
  lever.position.set(0, -0.035, 0.052);
  for (const x of [-0.045, 0.045])
    addMesh(lever, box(0.008, LEVER_LENGTH, 0.018), copper, x, LEVER_LENGTH / 2, 0);
  addMesh(lever, box(0.11, 0.02, 0.016), materials.black, 0, LEVER_LENGTH - 0.02, 0);
  const bar = addMesh(
    lever,
    new THREE.CylinderGeometry(0.014, 0.014, 0.16, 18),
    bakelite,
    0,
    LEVER_LENGTH,
    0,
  );
  bar.rotation.z = PI / 2;
  for (const x of [-0.082, 0.082])
    addMesh(lever, new THREE.SphereGeometry(0.018, 14, 10), bakelite, x, LEVER_LENGTH, 0);
  const grip = new THREE.Object3D();
  grip.position.y = LEVER_LENGTH;
  lever.add(grip);
  lever.to = LEVER_ON;
  lever.rotation.x = LEVER_ON;
  g.add(lever);
  return { lever, grip };
}

function addLamp(g) {
  const led = addMesh(
    g,
    new THREE.SphereGeometry(0.02, 18, 12),
    new THREE.MeshBasicMaterial({ color: LAMP.TODO, fog: false }),
    0.09,
    0.205,
    0.028,
    false,
  );
  led.scale.z = 0.7;
  addMesh(g, new THREE.TorusGeometry(0.023, 0.006, 8, 24), materials.chrome, 0.09, 0.205, 0.026, false);
  const halo = addMesh(
    g,
    new THREE.PlaneGeometry(0.26, 0.26),
    new THREE.MeshBasicMaterial({
      map: haloTexture,
      color: LAMP.TODO,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
    0.09,
    0.205,
    0.05,
    false,
  );
  return { led, halo };
}

/** The cable goes up to the ceiling, or into a box where the ceiling is too high. */
function addConduit(g, ceiling) {
  const conduit = new THREE.Group();
  const length = Math.min(ceiling, 1.7) - HEIGHT / 2;
  const tube = (r, h, y) =>
    addMesh(conduit, new THREE.CylinderGeometry(r, r, h, 12), materials.pipe, 0, y, 0.016);
  tube(0.013, length, HEIGHT / 2 + length / 2);
  tube(0.021, 0.04, HEIGHT / 2 + 0.015);
  for (let y = HEIGHT / 2 + 0.3; y < length; y += 0.55)
    addMesh(conduit, box(0.07, 0.018, 0.034), materials.metal, 0, y, 0.014);
  if (ceiling > 1.7) addMesh(conduit, roundedBox(0.13, 0.13, 0.05, 0.02, 0.006), materials.metal, 0, 1.7, 0);
  g.add(conduit);
  return conduit;
}

switches.forEach((s, room) => {
  if (!s) return;
  const g = new THREE.Group();
  g.position.copy(s.p);
  g.rotation.y = s.ry;
  scene.add(g);
  addDropShadow(g, WIDTH, HEIGHT, -0.03, -0.004);
  addMesh(g, roundedBox(WIDTH, HEIGHT, 0.024, 0.02, 0.005), materials.metal, 0, 0, -0.008);
  const plate = phong({ map: plateTexture(room * 331), shininess: 70, specular: 0x333333 });
  addMesh(g, new THREE.PlaneGeometry(WIDTH * 0.93, HEIGHT * 0.95), plate, 0, 0, 0.0175, false);
  for (const x of [-0.128, 0.128]) {
    for (const y of [-0.166, 0.226]) {
      const screw = addMesh(
        g,
        new THREE.CylinderGeometry(0.008, 0.008, 0.007, 10),
        materials.chrome,
        x,
        y,
        0.02,
        false,
      );
      screw.rotation.x = PI / 2;
    }
  }
  addContacts(g);
  Object.assign(s, { g }, addLever(g), addLamp(g));
  s.conduit = addConduit(g, rooms[room].h - s.p.y);
});

/** Shows from afar where the switch is, when it is on the bottom of the empty pool. */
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
