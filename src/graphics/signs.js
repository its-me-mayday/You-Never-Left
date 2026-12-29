import * as THREE from 'three';
import { PI } from '../core/random.js';
import { tLines } from '../i18n/index.js';
import { materials, phong } from '../render/materials.js';
import { rooms } from '../world/building.js';
import { addMesh } from '../world/primitives.js';
import { addDropShadow } from './drop-shadow.js';
import { drawPictogram, drawText, paintedTexture, roundedBox, roundedRectPath, wearOut } from './print.js';

const SIGN_ICONS = {
  changing: 'hanger',
  showers: 'shower',
  pool: 'wave',
  pumps: 'wheel',
  entrance: 'door',
  cash: 'ticket',
  exit: 'runner',
};
/** A sign: a plate with screws, a pictogram and words. */
export function addSign(ri, id, w, h, x, y, z, ry, bg = '#14558c', fg = '#f6f4ea', lum = 0) {
  const o = new THREE.Group();
  const W = 1024;
  const H = Math.round((W * h) / w);
  const R = Math.min(W, H) * 0.13;
  const icon = SIGN_ICONS[id];
  const seed = id.length * 977 + 7;
  rooms[ri].g.add(o);
  o.position.set(x, y, z);
  o.rotation.y = ry;
  const map = paintedTexture(W, H, (g) => {
    const L = tLines(`sign.${id}`);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, '#ffffff2a');
    q.addColorStop(0.5, '#ffffff00');
    q.addColorStop(1, '#00000030');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = fg;
    g.lineWidth = H * 0.028;
    roundedRectPath(g, H * 0.075, H * 0.075, W - H * 0.15, H * 0.85, R * 0.8);
    g.stroke();
    g.textBaseline = 'middle';
    g.fillStyle = fg;
    if (icon) {
      const s = H * 0.29;
      drawPictogram(g, icon, H * 0.56, H * 0.5, s, fg);
      g.fillRect(H * 0.98, H * 0.2, H * 0.022, H * 0.6);
      g.textAlign = 'left';
      drawText(g, L[0], H * 1.12, H * 0.535, H * 0.62, W - H * 1.45);
    } else if (id === 'noEntry') {
      drawPictogram(g, 'forbidden', H * 0.42, H * 0.5, H * 0.3, fg);
      g.textAlign = 'left';
      L.forEach((l, i) => drawText(g, l, H * 0.8, H * (0.35 + i * 0.31), H * 0.29, W - H * 0.95));
    } else if (id === 'danger') {
      g.fillStyle = fg;
      g.beginPath();
      g.moveTo(W / 2, H * 0.1);
      g.lineTo(W * 0.67, H * 0.55);
      g.lineTo(W * 0.33, H * 0.55);
      g.closePath();
      g.fill();
      drawPictogram(g, 'bolt', W / 2, H * 0.385, H * 0.17, bg);
      g.textAlign = 'center';
      drawText(g, L[0], W / 2, H * 0.68, H * 0.17, W * 0.86);
      drawText(g, L[1], W / 2, H * 0.835, H * 0.12, W * 0.84);
    } else if (id === 'ticketPrice') {
      g.textAlign = 'center';
      g.fillRect(H * 0.075, H * 0.075, W - H * 0.15, H * 0.28);
      g.fillStyle = bg;
      drawText(g, L[0], W / 2, H * 0.225, H * 0.21, W * 0.7);
      g.fillStyle = fg;
      drawText(g, L[1], W / 2, H * 0.55, H * 0.33, W * 0.84);
      drawText(g, L[2], W / 2, H * 0.8, H * 0.11, W * 0.8);
    } else {
      g.textAlign = 'center';
      L.forEach((l, i) =>
        drawText(
          g,
          l,
          W / 2,
          H * (0.5 + (i - (L.length - 1) / 2) * 0.27),
          H * (L.length > 2 ? 0.2 : L.length > 1 ? 0.28 : 0.6),
          W * 0.84,
        ),
      );
    }
    if (!lum) {
      wearOut(g, W, H, 120, seed);
    }
  });
  const isOnFloor = y < 0.1;
  if (!isOnFloor) {
    addDropShadow(o, w, h, -h * 0.06);
  }
  const sp = lum ? 0.09 : 0.016;
  addMesh(
    o,
    roundedBox(w, h, sp, Math.min(w, h) * 0.14, lum ? 0.012 : 0.004),
    lum ? materials.metal : materials.white,
    0,
    0,
    0,
    !isOnFloor,
  );
  const f = new THREE.PlaneGeometry(w * 0.965, h * 0.93);
  const m = lum
    ? new THREE.MeshBasicMaterial({
        map,
        fog: false,
      })
    : phong({
        map,
        shininess: 26,
        specular: 0x161818,
      });
  m.polygonOffset = true;
  m.polygonOffsetFactor = -3;
  m.polygonOffsetUnits = -12;
  addMesh(o, f, m, 0, 0, sp + 0.004, false);
  o.light = lum ? m : null;
  if (!lum && !isOnFloor) {
    for (const a of [-1, 1]) {
      const v = addMesh(
        o,
        new THREE.CylinderGeometry(0.007, 0.007, 0.006, 8),
        materials.chrome,
        a * (w / 2 - 0.022),
        0,
        sp + 0.005,
        false,
      );
      v.rotation.x = PI / 2;
    }
  }
  return o;
}
