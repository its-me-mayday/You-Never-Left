import * as THREE from 'three';
import { PI } from '../core/random.js';
import { addDropShadow } from '../graphics/drop-shadow.js';
import { drawText, paintedTexture, roundedBox } from '../graphics/print.js';
import { t } from '../i18n/index.js';
import { materials, phong } from '../render/materials.js';
import { vec } from '../render/renderer.js';
import { rooms } from './building.js';
import { addMesh } from './primitives.js';

function addPayphone() {
  const r = rooms[0];
  const o = new THREE.Group();
  r.g.add(o);
  o.position.set(-1.6, 1.42, 0.12);
  const casing = phong({
    color: 0xd8602a,
    shininess: 90,
    specular: 0x5a5a5a,
  });
  const darkPart = phong({
    color: 0x2a2e30,
    shininess: 70,
    specular: 0x444444,
  });
  const grey = phong({
    color: 0xa9adaa,
    shininess: 80,
    specular: 0x777777,
  });
  addDropShadow(o, 0.42, 0.62, -0.03);
  addMesh(o, roundedBox(0.4, 0.6, 0.03, 0.04, 0.006), grey, 0, 0, 0);
  addMesh(o, roundedBox(0.36, 0.55, 0.11, 0.045, 0.018), casing, 0, 0, 0.028);
  const f = new THREE.Group();
  f.position.set(0.052, 0, 0.139);
  o.add(f);
  addMesh(f, roundedBox(0.2, 0.47, 0.012, 0.02, 0.004), darkPart, 0, 0, 0, false);
  const dis = paintedTexture(256, 72, (g, W, H) => {
    g.fillStyle = '#16240e';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#b8f04a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    drawText(g, '23:40', W / 2, H * 0.54, 66, W * 0.9, 'VT323,monospace', '');
  });
  r.phoneDisplay = new THREE.MeshBasicMaterial({
    map: dis,
    fog: false,
  });
  addMesh(f, roundedBox(0.16, 0.062, 0.008, 0.006, 0.002), materials.black, 0, 0.175, 0.012, false);
  addMesh(f, new THREE.PlaneGeometry(0.145, 0.042), r.phoneDisplay, 0, 0.175, 0.0215, false);
  /* keypad */
  '1 2 3 4 5 6 7 8 9 * 0 #'.split(' ').forEach((n, i) => {
    const x = ((i % 3) - 1) * 0.05;
    const y = 0.085 - ((i / 3) | 0) * 0.045;
    addMesh(f, roundedBox(0.041, 0.034, 0.014, 0.007, 0.004), grey, x, y, 0.01, false);
    const m = paintedTexture(64, 54, (g, W, H) => {
      g.fillStyle = '#b6bab6';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#1a1e20';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      drawText(g, n, W / 2, H * 0.55, 50);
    });
    addMesh(
      f,
      new THREE.PlaneGeometry(0.03, 0.025),
      phong({
        map: m,
        shininess: 40,
      }),
      x,
      y,
      0.0245,
      false,
    );
  });
  /* coins, change, instructions */
  addMesh(f, roundedBox(0.075, 0.05, 0.01, 0.008, 0.003), materials.chrome, -0.045, -0.125, 0.01, false);
  addMesh(f, new THREE.BoxGeometry(0.006, 0.032, 0.004), materials.black, -0.045, -0.125, 0.021, false);
  addMesh(
    f,
    new THREE.CylinderGeometry(0.016, 0.016, 0.02, 16),
    materials.chrome,
    0.048,
    -0.125,
    0.018,
    false,
  ).rotation.x = PI / 2;
  addMesh(f, roundedBox(0.155, 0.062, 0.01, 0.01, 0.003), materials.chrome, 0, -0.195, 0.01, false);
  addMesh(f, roundedBox(0.125, 0.04, 0.004, 0.006, 0.001), materials.black, 0, -0.195, 0.02, false);
  const instructions = paintedTexture(256, 512, (g, W, H) => {
    g.fillStyle = '#f2ecd8';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#c8301c';
    g.fillRect(0, 0, W, 96);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    drawText(g, t('sign.phone'), W / 2, 50, 60, W * 0.88);
    g.fillStyle = '#22303a';
    [
      ['113', t('sign.police')],
      ['115', t('sign.fire')],
      ['118', t('sign.doctor')],
    ].forEach(([a, b], i) => {
      drawText(g, a, W / 2, 165 + i * 116, 72, W * 0.8);
      drawText(g, b, W / 2, 212 + i * 116, 34, W * 0.8);
    });
  });
  addMesh(
    o,
    new THREE.PlaneGeometry(0.17, 0.34),
    phong({
      map: instructions,
      shininess: 60,
    }),
    0.32,
    0.02,
    0.034,
    false,
  );
  addDropShadow(o, 0.17, 0.34, 0.0, 0.031).position.x = 0.325;
  r.phoneLamp = new THREE.MeshBasicMaterial({
    color: 0xff3a20,
    fog: false,
  });
  addMesh(o, new THREE.SphereGeometry(0.014, 12, 8), r.phoneLamp, 0.13, 0.25, 0.142, false).scale.z = 0.6;
  /* receiver */
  for (const y of [0.17, -0.17]) {
    addMesh(o, roundedBox(0.095, 0.075, 0.03, 0.014, 0.006), darkPart, -0.115, y, 0.135, false);
  }
  const c = new THREE.Group();
  c.position.set(-0.115, 0, 0.168);
  o.add(c);
  r.handset = c;
  const curve = new THREE.CatmullRomCurve3([
    vec(0, 0.17, 0.012),
    vec(0, 0.12, 0.04),
    vec(0, 0, 0.052),
    vec(0, -0.12, 0.04),
    vec(0, -0.17, 0.012),
  ]);
  const mg = addMesh(c, new THREE.TubeGeometry(curve, 24, 0.024, 10), darkPart, 0, 0, 0);
  mg.scale.x = 1.25;
  for (const s of [1, -1]) {
    const k = addMesh(c, new THREE.CylinderGeometry(0.043, 0.036, 0.045, 20), darkPart, 0, s * 0.175, 0.004);
    k.rotation.x = PI / 2;
    addMesh(c, new THREE.TorusGeometry(0.036, 0.005, 6, 20), materials.metal, 0, s * 0.175, 0.026, false);
  }
  addMesh(o, new THREE.CylinderGeometry(0.012, 0.012, 1.0, 8), grey, 0.1, 0.8, 0.02);
  /* shelf with the phone book */
  addMesh(o, roundedBox(0.5, 0.025, 0.2, 0.01, 0.004), materials.wood, 0.05, -0.63, 0).rotation.x = 0;
  addMesh(o, new THREE.BoxGeometry(0.2, 0.05, 0.15), materials.yellow, 0.14, -0.592, 0.1);
  addMesh(o, new THREE.BoxGeometry(0.19, 0.042, 0.152), materials.white, 0.146, -0.592, 0.103, false);
  return o;
}

export const payphone = addPayphone();
