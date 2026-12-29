import * as THREE from 'three';
import { random } from '../core/random.js';
import { EVIDENCE } from '../domain/evidence.js';
import { paintedTexture } from '../graphics/print.js';
import { tLines } from '../i18n/index.js';
import { scene } from '../render/renderer.js';
import { makeTexture } from '../render/textures.js';
import { addMesh } from './primitives.js';

export function glowTexture() {
  return (
    glowTexture.t ||
    (glowTexture.t = makeTexture(32, 32, (g) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 32, 32);
      const q = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      q.addColorStop(0, '#fff');
      q.addColorStop(0.15, '#c8e8a0');
      q.addColorStop(0.3, '#182010');
      q.addColorStop(1, '#000');
      g.fillStyle = q;
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#dff';
      g.fillRect(15, 2, 2, 28);
      g.fillRect(2, 15, 28, 2);
    }))
  );
}
/** Width, height and depth of each model, in metres. */
const SIZES = {
  timecard: [0.2, 0.3, 0.01],
  polaroid: [0.22, 0.26, 0.01],
  ordinance: [0.21, 0.3, 0.01],
  tape: [0.24, 0.16, 0.03],
  nametag: [0.26, 0.1, 0.015],
  watch: [0.17, 0.17, 0.03],
  notice: [0.21, 0.3, 0.01],
  key: [0.1, 0.26, 0.02],
};

/** For each piece of evidence, its model and the glint that shows where it is. */
export const evidenceProps = EVIDENCE.map(({ id }) => {
  const g = new THREE.Group();
  const [w, h, d] = SIZES[id];
  const mat = (o) =>
    new THREE.MeshBasicMaterial({
      fog: false,
      ...o,
    });
  scene.add(g);
  if (id === 'key') {
    const m = mat({
      color: 0xb8903a,
    });
    addMesh(g, new THREE.TorusGeometry(0.045, 0.012, 6, 14), m, 0, 0.09, 0, false);
    addMesh(g, new THREE.BoxGeometry(0.018, 0.17, 0.016), m, 0, -0.03, 0, false);
    addMesh(g, new THREE.BoxGeometry(0.05, 0.018, 0.016), m, 0.024, -0.1, 0, false);
    addMesh(g, new THREE.BoxGeometry(0.04, 0.018, 0.016), m, 0.02, -0.065, 0, false);
  } else {
    const t = paintedTexture(128, Math.round((128 * h) / w), (c, W, H) => {
      c.fillStyle = id === 'tape' ? '#18181c' : '#cfc6a4';
      c.fillRect(0, 0, W, H);
      if (id === 'polaroid') {
        c.fillStyle = '#e8e4d6';
        c.fillRect(0, 0, W, H);
        c.fillStyle = '#1c3a40';
        c.fillRect(9, 9, W - 18, H - 44);
        for (let k = 0; k < 7; k++) {
          const x = 24 + (k % 4) * 26 + (k > 3 ? 12 : 0);
          const y = k > 3 ? 38 : 62;
          c.fillStyle = k === 6 ? '#0a0c0e' : '#8a6a58';
          c.beginPath();
          c.arc(x, y, 8, 0, 7);
          c.fill();
          c.fillStyle = '#20303c';
          c.fillRect(x - 10, y + 8, 20, 26);
        }
        c.strokeStyle = '#e8e4d6';
        for (let k = 0; k < 9; k++) {
          c.beginPath();
          c.moveTo(76 + random() * 20, 28 + random() * 20);
          c.lineTo(76 + random() * 24, 28 + random() * 22);
          c.stroke();
        }
      } else if (id === 'tape') {
        c.fillStyle = '#d8cfae';
        c.fillRect(8, 8, W - 16, H - 32);
        c.fillStyle = '#18181c';
        c.beginPath();
        c.arc(40, 46, 11, 0, 7);
        c.arc(88, 46, 11, 0, 7);
        c.fill();
        c.font = '15px VT323,monospace';
        c.fillText('28/12 23:34', 24, 25);
      } else if (id === 'watch') {
        c.fillStyle = '#dfe6dc';
        c.beginPath();
        c.arc(W / 2, H / 2, 58, 0, 7);
        c.fill();
        c.strokeStyle = '#14181a';
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(64, 64);
        c.lineTo(30, 85);
        c.moveTo(64, 64);
        c.lineTo(46, 58);
        c.stroke();
        c.fillStyle = '#2a8a8a77';
        c.fillRect(6, 74, W - 12, 50);
      } else {
        c.strokeStyle = '#8a7a5a';
        c.strokeRect(5, 5, W - 10, H - 10);
        c.fillStyle = '#241c18';
        c.textAlign = 'center';
        const paper = tLines(`evidence.${id}.paper`);
        const n = paper.length;
        paper.forEach((x, k) => {
          c.font = `${k ? 17 : 25}px VT323,monospace`;
          c.fillText(x, W / 2, ((k + 0.85) * (H - 14)) / n + 4);
        });
        if (id === 'notice') {
          c.fillStyle = '#3a3a38';
          c.fillRect(34, 34, 60, 78);
          c.fillStyle = '#8a8878';
          c.beginPath();
          c.ellipse(64, 72, 17, 24, 0, 0, 7);
          c.fill();
        }
      }
    });
    t.encoding = THREE.sRGBEncoding;
    t.magFilter = THREE.NearestFilter;
    const e = mat({
      color: id === 'tape' ? 0x111114 : 0x6a6048,
    });
    const m = mat({
      map: t,
    });
    addMesh(g, new THREE.BoxGeometry(w, h, d), [e, e, e, e, m, id === 'polaroid' ? e : m], 0, 0, 0, false);
  }
  const glint = addMesh(
    scene,
    new THREE.PlaneGeometry(0.5, 0.5),
    new THREE.MeshBasicMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      map: glowTexture(),
    }),
    0,
    0,
    0,
    false,
  );
  return { model: g, glint };
});
