import * as THREE from 'three';
import { seededRandom } from '../domain/rng.js';
import { materials, phong } from '../render/materials.js';
import { rooms } from '../world/building.js';
import { addMesh } from '../world/primitives.js';
import { addDropShadow } from './drop-shadow.js';
import { FONT_SIGN, drawText, paintedTexture, roundTexture } from './print.js';

/** A sheet on the wall: curved paper, folds, pins or tape. */
export function addPaper(ri, w, h, x, y, z, ry, f, o = {}) {
  const g = new THREE.Group();
  const W = 512;
  const H = Math.round((W * h) / w);
  rooms[ri].g.add(g);
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const seed = Math.round((x + 20) * 131 + (y + 3) * 977 + (z + 30) * 53);
  const d = seededRandom(seed);
  const rz = o.tilt ?? (d() - 0.5) * 0.09;
  const cu = o.curl ?? 0.016 + d() * 0.02;
  const map = (o.changes ? roundTexture : paintedTexture)(W, H, (q) => {
    q.fillStyle = o.bg || '#f1ead6';
    q.fillRect(0, 0, W, H);
    q.textAlign = 'center';
    q.textBaseline = 'middle';
    q.fillStyle = '#22262a';
    f(q, W, H);
    const k = seededRandom(seed + 3);
    q.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 3; i++) {
      const X = k() * W;
      const Y = k() * H;
      const R = W * (0.3 + k() * 0.4);
      const l = q.createRadialGradient(X, Y, 0, X, Y, R);
      l.addColorStop(0, '#e2cd9c');
      l.addColorStop(1, '#ffffff');
      q.globalAlpha = 0.55;
      q.fillStyle = l;
      q.fillRect(0, 0, W, H);
    }
    q.globalAlpha = 1;
    q.globalCompositeOperation = 'source-over';
    for (const [a, b, c, e] of o.folds === 0
      ? []
      : [
          [0, H / 2, W, 1.5],
          [W / 2, 0, 1.5, H],
        ]) {
      q.fillStyle = '#00000024';
      q.fillRect(a, b, c, e);
      q.fillStyle = '#ffffff40';
      q.fillRect(a + (e > 3 ? 2 : 0), b + (e > 3 ? 0 : 2), c, e);
    }
    for (let i = 0; i < 60; i++) {
      q.fillStyle = '#6a4a1a14';
      q.fillRect(k() * W, k() * H, 1 + k() * 3, 1 + k() * 3);
    }
  });
  const p = new THREE.PlaneGeometry(w, h, 8, 10);
  const a = p.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const u = a.getX(i) / w;
    const v = a.getY(i) / h;
    a.setZ(
      i,
      cu *
        (Math.pow(Math.max(0, 0.1 - v) / 0.6, 2) * (1 + u * 1.2) +
          Math.pow(Math.max(0, Math.abs(u) - 0.28) / 0.22, 2) * 0.35 * (v < 0.2 ? 1 : 0.3)),
    );
  }
  p.computeVertexNormals();
  const s = new THREE.Group();
  s.rotation.z = rz;
  g.add(s);
  addDropShadow(s, w * 0.94, h * 0.94, -0.014);
  addMesh(
    s,
    p,
    phong({
      map,
      side: THREE.DoubleSide,
      shininess: 4,
      specular: 0x0c0c0c,
    }),
    0,
    0,
    0.004,
    false,
  );
  if (o.tape) {
    const nm = tapeMaterial;
    for (const [a, b, r] of [
      [-w / 2 + 0.015, h / 2 - 0.012, 0.7],
      [w / 2 - 0.015, h / 2 - 0.012, -0.7],
    ]) {
      const n = addMesh(s, new THREE.PlaneGeometry(0.075, 0.026), nm, a, b, 0.009, false);
      n.rotation.z = r;
    }
  } else {
    const m = [materials.red, materials.blue, materials.yellow, materials.green][seed % 4];
    for (const a of w > 0.24 ? [-w / 2 + 0.025, w / 2 - 0.025] : [0]) {
      const c = addMesh(s, new THREE.SphereGeometry(0.0095, 10, 8), m, a, h / 2 - 0.022, 0.014, false);
      c.scale.z = 0.75;
    }
  }
  return g;
}
const tapeMaterial = new THREE.MeshPhongMaterial({
  color: 0xd8c890,
  transparent: true,
  opacity: 0.62,
  shininess: 60,
  depthWrite: false,
});
export const drawLines = (g, a, x, y, dy, px, max, font = FONT_SIGN, weight = '700 ') =>
  a.forEach((t, i) => drawText(g, t, x, y + i * dy, px, max, font, weight));
