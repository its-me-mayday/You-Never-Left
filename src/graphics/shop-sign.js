import * as THREE from 'three';
import { PI } from '../core/random.js';
import { lerp } from '../domain/math.js';
import { t } from '../i18n/index.js';
import { materials } from '../render/materials.js';
import { vec } from '../render/renderer.js';
import { rooms } from '../world/building.js';
import { addMesh } from '../world/primitives.js';
import { addDropShadow } from './drop-shadow.js';
import { FONT_POP, drawPictogram, drawText, paintedTexture, roundedBox, wearOut } from './print.js';

/** The main sign: a light box with raised letters and a neon outline. */
export function addShopSign() {
  const o = new THREE.Group();
  rooms[0].g.add(o);
  o.position.set(-2.1, 2.5, 0.13);
  const w = 2.5;
  const h = 0.72;
  addDropShadow(o, w, h, -0.05);
  addMesh(o, roundedBox(w, h, 0.13, 0.09, 0.014), materials.chrome, 0, 0, 0);
  const map = paintedTexture(2048, 590, (g, W, H) => {
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, '#0f4f8a');
    q.addColorStop(0.62, '#1b86b4');
    q.addColorStop(1, '#35b3c4');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 4; k++) {
      g.fillStyle = ['#ffffff1c', '#ffffff26', '#eafcff3a', '#f4fbf4'][k];
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) {
        g.lineTo(x, H * (0.69 + k * 0.075) + Math.sin(x * 0.0085 + k * 1.7) * H * (0.05 - k * 0.006));
      }
      g.lineTo(W, H);
      g.fill();
    }
    g.fillStyle = '#f7f4e6';
    g.beginPath();
    g.arc(H * 0.52, H * 0.44, H * 0.3, 0, 7);
    g.fill();
    drawPictogram(g, 'wave', H * 0.52, H * 0.43, H * 0.215, '#0f4f8a');
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.letterSpacing = '10px';
    g.fillStyle = '#f7f4e6';
    drawText(g, t('sign.municipal'), H * 0.98, H * 0.21, H * 0.18, W * 0.62);
    g.letterSpacing = '0px';
    g.fillStyle = '#07304f';
    drawText(g, 'Nettuno', H * 0.96 + 9, H * 0.5 + 9, H * 0.46, W * 0.62, FONT_POP, '');
    g.fillStyle = '#ffd94a';
    drawText(g, 'Nettuno', H * 0.96, H * 0.5, H * 0.46, W * 0.62, FONT_POP, '');
    wearOut(g, W, H, 90, 51, '#00000014');
  });
  o.light = new THREE.MeshBasicMaterial({
    map,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -12,
  });
  addMesh(o, new THREE.PlaneGeometry(w - 0.07, h - 0.07), o.light, 0, 0, 0.137, false);
  const c = [];
  const a = w / 2 - 0.035;
  const b = h / 2 - 0.035;
  const rr = 0.07;
  for (let i = 0; i <= 40; i++) {
    const k = (i / 40) * 4;
    const s = k | 0;
    const f = k - s;
    const P = [
      [-a + rr, b],
      [a, b - rr],
      [a - rr, -b],
      [-a, -b + rr],
      [-a + rr, b],
    ];
    const p = P[s % 4];
    const q = P[(s % 4) + 1];
    if (i < 40) {
      c.push(vec(lerp(p[0], q[0], f), lerp(p[1], q[1], f), 0.152));
    }
  }
  const pts = [];
  const an = (cx, cy, s) => {
    for (let i = 0; i <= 4; i++) {
      const t = s + (i * PI) / 8;
      pts.push(vec(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr, 0.152));
    }
  };
  an(a - rr, b - rr, 0);
  an(-a + rr, b - rr, PI / 2);
  an(-a + rr, -b + rr, PI);
  an(a - rr, -b + rr, PI * 1.5);
  o.neon = new THREE.MeshBasicMaterial({
    color: 0x7af0ff,
    fog: false,
  });
  const cu = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.05);
  addMesh(o, new THREE.TubeGeometry(cu, 120, 0.009, 6, true), o.neon, 0, 0, 0, false);
  for (const x of [-0.8, 0.8]) {
    addMesh(o, new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), materials.metal, x, 0.52, 0.06);
  }
  rooms[0].shopSign = o;
  return o;
}
