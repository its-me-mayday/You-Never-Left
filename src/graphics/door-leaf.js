/** Doors of a municipal building: painted steel, wired glass, years of hands and feet. */
import * as THREE from 'three';
import { PI } from '../core/random.js';
import { t } from '../i18n/index.js';
import { materials, phong } from '../render/materials.js';
import { makeTexture } from '../render/textures.js';
import { mergeParts } from '../world/merge.js';
import { addMesh } from '../world/primitives.js';
import { drawPictogram, drawText, paintedTexture, wearOut } from './print.js';

/** Paint, band and what is written on each kind of door. */
const DOOR_STYLES = [
  {
    paint: '#2f7f79',
    shade: '#246660',
    band: '#e9dfc6',
    ink: '#f4efe0',
    label: 'sign.changing',
    icon: 'hanger',
  },
  {
    paint: '#dfe5dc',
    shade: '#bccabf',
    band: '#1f6f9a',
    ink: '#1f5f86',
    label: 'sign.showers',
    icon: 'shower',
  },
  { paint: '#1f6a9c', shade: '#17537c', band: '#f2f4ea', ink: '#f4f6ee', label: 'sign.pool', icon: 'wave' },
  {
    paint: '#767d78',
    shade: '#5f6662',
    band: '#e8b828',
    ink: '#17140e',
    label: 'sign.pumps',
    isHazard: true,
  },
  { paint: '#2f7f79', shade: '#246660', band: '#e9dfc6', ink: '#f4efe0', label: 'sign.entrance' },
  { paint: '#7a4a2a', shade: '#63391e', band: '#d8c49a', ink: '#f0e4c8', label: 'sign.caretaker' },
];

const chrome = phong({ color: 0xb4bcc0, shininess: 140, specular: 0xffffff });
const rubber = phong({ color: 0x14181a, shininess: 20 });
const edge = phong({ color: 0x59615f, shininess: 60, specular: 0x444444 });
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

const steelTexture = makeTexture(256, 128, (g, w, h = 128) => {
  g.fillStyle = '#a9b0b0';
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) {
    g.fillStyle = `rgba(${y % 3 ? '255,255,255' : '30,36,38'},${0.05 + ((y * 37) % 11) / 130})`;
    g.fillRect(0, y, w, 1);
  }
  // Where feet have pushed it.
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = i % 3 ? '#2a2c2c55' : '#e8ecec66';
    g.lineWidth = 1 + (i % 3);
    g.beginPath();
    const x = (i * 71) % w;
    g.moveTo(x, h * 0.35 + ((i * 23) % 60));
    g.lineTo(x + 18 + ((i * 13) % 30), h * 0.4 + ((i * 41) % 60));
    g.stroke();
  }
});
const kickPlate = phong({ map: steelTexture, shininess: 110, specular: 0x999999 });

/** Glass with a wire net inside; its light comes from the room behind it. */
export const wiredGlassTexture = makeTexture(128, 208, (g, w, h = 208) => {
  const light = g.createLinearGradient(0, 0, w, h);
  light.addColorStop(0, '#ffffff');
  light.addColorStop(0.45, '#b8c4c0');
  light.addColorStop(0.55, '#e8f0ec');
  light.addColorStop(1, '#98a4a0');
  g.fillStyle = light;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#1c242488';
  g.lineWidth = 1;
  g.beginPath();
  for (let i = -h; i < w; i += 13) {
    g.moveTo(i, 0);
    g.lineTo(i + h, h);
    g.moveTo(i + h, 0);
    g.lineTo(i, h);
  }
  g.stroke();
});

function paintFace(style, seed) {
  return paintedTexture(512, 920, (g, W, H) => {
    g.fillStyle = style.paint;
    g.fillRect(0, 0, W, H);
    // Two pressed panels, lit from above.
    for (const [y, h] of [
      [0.045, 0.4],
      [0.5, 0.3],
    ]) {
      const [x0, y0, w, k] = [W * 0.085, H * y, W * 0.83, H * h];
      g.fillStyle = style.shade;
      g.fillRect(x0, y0, w, k);
      g.fillStyle = '#00000055';
      g.fillRect(x0, y0, w, 6);
      g.fillRect(x0, y0, 6, k);
      g.fillStyle = '#ffffff44';
      g.fillRect(x0, y0 + k - 6, w, 6);
      g.fillRect(x0 + w - 6, y0, 6, k);
      g.fillStyle = style.paint;
      g.fillRect(x0 + 14, y0 + 14, w - 28, k - 28);
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (style.isHazard) hazardBand(g, W, H * 0.515, H * 0.05);
    else {
      g.fillStyle = style.band;
      g.fillRect(0, H * 0.463, W, H * 0.02);
    }
    g.fillStyle = style.ink;
    if (style.icon) drawPictogram(g, style.icon, W / 2, H * 0.595, W * 0.15, style.ink);
    drawText(g, t(style.label), W / 2, H * (style.icon ? 0.74 : 0.64), 58, W * 0.68);
    // Hands have worn the paint around the handle, water and dust the lower part.
    const worn = g.createRadialGradient(W * 0.88, H * 0.525, 0, W * 0.88, H * 0.525, W * 0.3);
    worn.addColorStop(0, '#d8d2c066');
    worn.addColorStop(0.5, '#3a2c1c2e');
    worn.addColorStop(1, '#3a2c1c00');
    g.fillStyle = worn;
    g.fillRect(0, 0, W, H);
    const dirt = g.createLinearGradient(0, H * 0.72, 0, H);
    dirt.addColorStop(0, '#2a1e1000');
    dirt.addColorStop(1, '#2a1e1077');
    g.fillStyle = dirt;
    g.fillRect(0, 0, W, H);
    wearOut(g, W, H, 230, seed, '#3a24142a');
    chipPaint(g, W, H, seed);
  });
}

function hazardBand(g, W, y, h) {
  g.save();
  g.beginPath();
  g.rect(0, y - h / 2, W, h);
  g.clip();
  g.fillStyle = '#e8b828';
  g.fillRect(0, y - h / 2, W, h);
  g.fillStyle = '#17140e';
  for (let x = -h; x < W + h; x += h * 1.5) {
    g.beginPath();
    g.moveTo(x, y + h / 2);
    g.lineTo(x + h * 0.75, y + h / 2);
    g.lineTo(x + h * 1.75, y - h / 2);
    g.lineTo(x + h, y - h / 2);
    g.fill();
  }
  g.restore();
}

/** Bare metal and rust along the edges. */
function chipPaint(g, W, H, seed) {
  for (let i = 0; i < 46; i++) {
    const n = (seed * 31 + i * 97) % 1000;
    const isSide = i % 2;
    const x = isSide ? (i % 4 < 2 ? n % 9 : W - (n % 9)) : (n * 7) % W;
    const y = isSide ? (n * 13) % H : i % 4 < 2 ? n % 8 : H - (n % 40);
    g.fillStyle = i % 3 ? '#8a9290' : '#7a4424';
    g.beginPath();
    g.ellipse(x, y, 2 + (n % 7), 2 + ((n >> 3) % 9), n, 0, 7);
    g.fill();
  }
}

function addPushBar(leaf, w, z) {
  const y = 1.0;
  for (const x of [0.12, w - 0.14]) addMesh(leaf, box(0.045, 0.12, 0.05), chrome, x, y, z * 0.045);
  const bar = addMesh(
    leaf,
    new THREE.CylinderGeometry(0.016, 0.016, w - 0.26, 14),
    materials.red,
    w / 2,
    y,
    z * 0.082,
  );
  bar.rotation.z = PI / 2;
}

function addHandle(leaf, w, z) {
  const x = w - 0.13;
  addMesh(leaf, box(0.052, 0.21, 0.01), chrome, x, 1.02, z * 0.031);
  const neck = addMesh(leaf, new THREE.CylinderGeometry(0.011, 0.011, 0.055, 12), chrome, x, 1.05, z * 0.058);
  neck.rotation.x = PI / 2;
  const lever = addMesh(
    leaf,
    new THREE.CylinderGeometry(0.0105, 0.0125, 0.125, 12),
    chrome,
    x - 0.055,
    1.05,
    z * 0.082,
  );
  lever.rotation.z = PI / 2;
  addMesh(leaf, new THREE.SphereGeometry(0.0125, 10, 8), chrome, x - 0.118, 1.05, z * 0.082);
  addMesh(leaf, new THREE.CylinderGeometry(0.009, 0.009, 0.014, 12), rubber, x, 0.96, z * 0.034).rotation.x =
    PI / 2;
}

/** The arm that closes the door by itself. */
function addCloser(leaf, w, h, z) {
  addMesh(leaf, box(0.24, 0.055, 0.045), edge, 0.24, h - 0.09, z * 0.05);
  const arm = addMesh(leaf, box(0.26, 0.012, 0.022), chrome, 0.3, h - 0.052, z * 0.1);
  arm.rotation.y = z * 0.42;
}

/**
 * A door without its frame, hinged at x = 0.
 * @param {THREE.Group} leaf
 * @param {{ width: number, height: number, style: number, glass?: THREE.Material }} door
 */
export function buildDoorLeaf(leaf, { width: w, height: h, style, glass }) {
  const face = phong({
    map: paintFace(DOOR_STYLES[style], style * 173 + 11),
    shininess: 60,
    specular: 0x3c3c3c,
  });
  const middle = w / 2 - 0.02;
  const panel = [edge, edge, edge, edge, face, face];
  addMesh(leaf, box(w - 0.04, h - 0.02, 0.05), panel, middle, h / 2, 0);
  for (const y of [0.24, h / 2, h - 0.26]) {
    addMesh(leaf, new THREE.CylinderGeometry(0.014, 0.014, 0.11, 12), chrome, -0.004, y, 0.03);
  }
  for (const z of [-1, 1]) {
    addMesh(leaf, box(w - 0.12, 0.27, 0.006), kickPlate, middle, 0.17, z * 0.028, false);
    if (glass) addWindow(leaf, w, glass, z);
  }
  addPushBar(leaf, w, 1);
  addHandle(leaf, w, -1);
  addCloser(leaf, w, h, 1);
  mergeParts(leaf);
}

function addWindow(leaf, w, glass, z) {
  const [x, y] = [w / 2, 1.6];
  addMesh(leaf, new THREE.PlaneGeometry(0.32, 0.5), glass, x, y, z * 0.0265, false).rotation.y =
    z > 0 ? 0 : PI;
  for (const side of [-1, 1]) {
    addMesh(leaf, box(0.03, 0.56, 0.018), rubber, x + side * 0.17, y, z * 0.031, false);
    addMesh(leaf, box(0.37, 0.03, 0.018), rubber, x, y + side * 0.265, z * 0.031, false);
    addMesh(leaf, box(0.018, 0.6, 0.01), chrome, x + side * 0.193, y, z * 0.029, false);
    addMesh(leaf, box(0.404, 0.018, 0.01), chrome, x, y + side * 0.291, z * 0.029, false);
  }
}

/** Steel frame around an opening, seen from the side of z; `add` places a box in the wall. */
export function addDoorTrim(add, width, height) {
  for (const side of [-1, 1]) {
    for (const along of [-1, 1])
      add(along * (width / 2 + 0.055), height / 2 + 0.02, side * 0.155, 0.075, height + 0.04, 0.03);
    add(0, height + 0.075, side * 0.155, width + 0.185, 0.075, 0.03);
  }
  for (let i = -2; i <= 2; i++) add(0, 0.012, i * 0.05, width, 0.008, 0.016);
}
