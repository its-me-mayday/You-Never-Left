import * as THREE from 'three';
import { PI, random } from '../core/random.js';
import { lerp } from '../domain/math.js';
import { seededRandom } from '../domain/rng.js';
import { PICTOGRAMS, drawText, paintedTexture, roundTexture, roundedBox } from '../graphics/print.js';
import { t, tLines } from '../i18n/index.js';
import { materials, phong } from '../render/materials.js';
import { vec } from '../render/renderer.js';
import { makeTexture } from '../render/textures.js';
import { rooms } from './building.js';
import { addCylinder } from './lamps.js';
import { addBox, addMesh } from './primitives.js';

export function furnishPoolside() {
  const r = rooms[3];
  const b = (...a) => addBox(r, ...a);
  const g = r.g;
  const cl = (ra, rb, h, m, x, y, z, ax, c = true) => addCylinder(3, ra, rb, h, m, x, y, z, ax, c);
  /* Mosaic: waves and fish; from the second round the fish have legs. */
  const mos = roundTexture(1920, 540, (g, W, H, n) => {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 45;
    const q = c.getContext('2d');
    const backdrop =
      n >= 4 ? ['#5a0a10', '#8a1a18', '#c23a2a', '#e8a03a'] : ['#0c3c66', '#14609a', '#2a93b8', '#7fd0cf'];
    q.fillStyle = backdrop[0];
    q.fillRect(0, 0, 160, 45);
    for (let k = 1; k < 4; k++) {
      q.fillStyle = backdrop[k];
      q.beginPath();
      q.moveTo(0, 45);
      for (let x = 0; x <= 160; x += 2) {
        q.lineTo(x, 13 + k * 8 + Math.sin(x * 0.12 + k * 1.9) * 3);
      }
      q.lineTo(160, 45);
      q.fill();
    }
    q.fillStyle = '#f2c84a';
    q.beginPath();
    q.arc(134, 9, 7, 0, 7);
    q.fill();
    for (let i = 0; i < 10; i++) {
      q.save();
      q.translate(134, 9);
      q.rotate((i * PI) / 5);
      q.fillRect(8.5, -0.8, 3.4, 1.6);
      q.restore();
    }
    [
      [24, 24, 1, '#f08a3a'],
      [52, 33, -1, '#f2c84a'],
      [80, 20, 1, '#e8603a'],
      [104, 34, 1, '#f4ead0'],
      [128, 28, -1, '#f08a3a'],
    ].forEach(([x, y, s, col], i) => {
      q.save();
      q.translate(x, y);
      q.scale(s, 1);
      if (n >= 2 && (n > 2 || i % 2 === 0)) {
        q.fillStyle = '#1a1c24';
        q.fillRect(-2.6, -6, 5.2, 9);
        q.fillRect(-2.6, 3, 2, 7);
        q.fillRect(0.6, 3, 2, 7);
        q.fillRect(-4.4, -6, 1.6, 8);
        q.fillRect(2.8, -6, 1.6, 8);
        q.fillStyle = '#e0b088';
        q.beginPath();
        q.arc(0, -9, 2.7, 0, 7);
        q.fill();
        if (n >= 3) {
          q.fillStyle = '#fff';
          q.fillRect(-1.7, -10, 1.2, 1.2);
          q.fillRect(0.6, -10, 1.2, 1.2);
        }
      } else {
        q.fillStyle = col;
        q.beginPath();
        q.ellipse(0, 0, 7, 4, 0, 0, 7);
        q.fill();
        q.beginPath();
        q.moveTo(-5, 0);
        q.lineTo(-11, -4.5);
        q.lineTo(-11, 4.5);
        q.fill();
        q.fillStyle = '#0c2c4a';
        q.fillRect(-1, -3, 1.4, 6);
        q.fillStyle = '#fff';
        q.fillRect(3, -1.6, 2, 2);
        q.fillStyle = '#0c1c2c';
        q.fillRect(3.8, -1, 1, 1);
      }
      q.restore();
    });
    const D = q.getImageData(0, 0, 160, 45).data;
    const d = seededRandom(17);
    const s = W / 160;
    g.fillStyle = '#d8d4c4';
    g.fillRect(0, 0, W, H);
    for (let y = 0; y < 45; y++) {
      for (let x = 0; x < 160; x++) {
        const i = (y * 160 + x) * 4;
        const v = 0.82 + d() * 0.3;
        if (d() < 0.012) {
          continue;
        }
        g.fillStyle = `rgb(${(D[i] * v) | 0},${(D[i + 1] * v) | 0},${(D[i + 2] * v) | 0})`;
        g.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
      }
    }
  });
  const mo = addMesh(
    g,
    new THREE.PlaneGeometry(12.8, 3.6),
    phong({
      map: mos,
      shininess: 60,
    }),
    13.868,
    4.55,
    -9,
    false,
  );
  mo.rotation.y = -PI / 2;
  for (const [y, h] of [
    [2.7, 0.1],
    [6.36, 0.1],
  ]) {
    b(13.8, y, -15.45, 13.88, y + h, -2.55, materials.blue).castShadow = false;
  }
  /* scoreboard */
  const tab = roundTexture(1024, 512, (g, W, H, n) => {
    g.fillStyle = '#0b0e10';
    g.fillRect(0, 0, W, H);
    g.textBaseline = 'middle';
    const F = 'VT323,monospace';
    g.fillStyle = '#e8e4d4';
    g.textAlign = 'left';
    drawText(g, t('sign.lane'), 36, 44, 52, 500, F, '');
    g.textAlign = 'right';
    drawText(g, t('sign.laneTime'), W - 36, 44, 52, 300, F, '');
    const N = [['BRUNI', '1.04.22'], ['SALA', '1.05.81'], [], ['FERRI', '1.07.13'], ['GALLI', '1.09.50']];
    for (let i = 0; i < 5; i++) {
      const isYou = i === 2 || n >= 3 || (n === 2 && i % 2 === 0);
      g.fillStyle = isYou ? '#ff5a3a' : '#ffc04a';
      g.textAlign = 'left';
      const y = 120 + i * 76;
      drawText(g, '' + (i + 1), 60, y, 84, 80, F, '');
      drawText(g, isYou ? t('sign.you') : N[i][0], 206, y, 84, 400, F, '');
      g.textAlign = 'right';
      drawText(g, isYou ? '23.40.00' : N[i][1], W - 36, y, 84, 330, F, '');
    }
  });
  r.scoreboard = new THREE.MeshBasicMaterial({
    map: tab,
    fog: false,
  });
  b(-7.88, 3.05, -12.7, -7.74, 5.05, -8.9, materials.black);
  const tm = addMesh(g, new THREE.PlaneGeometry(3.6, 1.8), r.scoreboard, -7.73, 4.05, -10.8, false);
  tm.rotation.y = PI / 2;
  /* backstroke flags */
  r.flags = [];
  for (const x of [-1.4, 7.2]) {
    for (const z of [-3.7, -14.3]) {
      cl(0.022, 0.022, 2.35, materials.chrome, x, 1.17, z);
      cl(0.09, 0.1, 0.03, materials.metal, x, 0.015, z);
    }
    const N = 22;
    const sh = new THREE.Shape();
    sh.moveTo(-0.13, 0);
    sh.lineTo(0.13, 0);
    sh.lineTo(0, -0.34);
    const fg = new THREE.ShapeGeometry(sh);
    const c = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      c.push(vec(x, 2.3 - Math.sin(t * PI) * 0.22, lerp(-3.7, -14.3, t)));
    }
    addMesh(
      g,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 40, 0.006, 4),
      materials.white,
      0,
      0,
      0,
      false,
    );
    [materials.red, materials.yellow, materials.blue, materials.white].forEach((m, k) => {
      const mm = m.clone();
      mm.side = THREE.DoubleSide;
      for (let i = k; i < N; i += 4) {
        const t = (i + 0.5) / N;
        const f = addMesh(g, fg, mm, x, 2.295 - Math.sin(t * PI) * 0.22, lerp(-3.7, -14.3, t), false);
        f.rotation.order = 'YXZ';
        f.rotation.y = PI / 2;
        f.ph = i * 0.7 + x;
        r.flags.push(f);
      }
    });
  }
  /* underwater lamps */
  r.poolLamps = new THREE.MeshBasicMaterial({
    color: 0xa8fff4,
    fog: false,
  });
  for (const x of [0.6, 4.4, 8.4]) {
    for (const [z, s] of [
      [-4.012, PI],
      [-13.988, 0],
    ]) {
      const y = x < 1 ? -0.62 : -0.95;
      const f = addMesh(g, new THREE.CircleGeometry(0.13, 22), r.poolLamps, x, y, z, false);
      f.rotation.y = s;
      addMesh(g, new THREE.TorusGeometry(0.145, 0.02, 8, 24), materials.chrome, x, y, z, false);
    }
  }
  /* shafts of light from the windows */
  r.lightShafts = new THREE.MeshBasicMaterial({
    color: 0x5aa0c8,
    transparent: true,
    opacity: 0.1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    map: makeTexture(8, 128, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#fff');
      q.addColorStop(0.6, '#555');
      q.addColorStop(1, '#000');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
    }),
  });
  for (let i = 0; i < 4; i++) {
    const x = -4.2 + i * 4.5;
    const L = 9;
    for (const o of [-1.1, 0, 1.1]) {
      const m = addMesh(
        g,
        new THREE.PlaneGeometry(0.95, L),
        r.lightShafts,
        x + o,
        5 - (L / 2) * Math.sin(0.72),
        -17.8 + (L / 2) * Math.cos(0.72),
        false,
      );
      m.rotation.order = 'YXZ';
      m.rotation.x = -(PI / 2 - 0.72);
    }
  }
  /* striped sunbeds */
  const ri = paintedTexture(256, 512, (g, W, H) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#f4efe0' : '#1f7fa8';
      g.fillRect((i * W) / 8, 0, W / 8, H);
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = '#0000000c';
      g.fillRect(random() * W, random() * H, 2, 3);
    }
  });
  const riM = phong({
    map: ri,
    side: THREE.DoubleSide,
    shininess: 8,
  });
  r.sunbeds = [];
  const addSunbed = (x, z, ry, towel) => {
    const o = new THREE.Group();
    o.position.set(x, 0, z);
    o.rotation.y = ry;
    g.add(o);
    const q = (w, h, d, X, Y, Z, m) => addMesh(o, new THREE.BoxGeometry(w, h, d), m, X, Y, Z);
    for (const s of [-0.3, 0.3]) {
      q(0.035, 0.035, 1.15, s, 0.32, 0.28, materials.white);
      for (const Z of [-0.2, 0.78]) {
        q(0.035, 0.32, 0.035, s, 0.16, Z, materials.white);
      }
    }
    q(0.6, 0.012, 1.1, 0, 0.345, 0.28, riM);
    const sc = new THREE.Group();
    sc.position.set(0, 0.34, -0.27);
    sc.rotation.x = -0.75;
    o.add(sc);
    addMesh(sc, new THREE.BoxGeometry(0.6, 0.7, 0.012), riM, 0, 0.35, 0);
    for (const s of [-0.3, 0.3]) {
      addMesh(sc, new THREE.BoxGeometry(0.035, 0.72, 0.035), materials.white, s, 0.36, -0.012);
    }
    if (towel) {
      const a = q(0.4, 0.03, 0.6, 0.04, 0.362, 0.42, towel);
      a.rotation.y = 0.08;
    }
    r.sunbeds.push(o);
    const l = Math.abs(Math.sin(ry)) > 0.5;
    r.obstacles.push(l ? [x - 1, z - 0.4, x + 1, z + 0.4] : [x - 0.4, z - 1, x + 0.4, z + 1]);
  };
  addSunbed(-7, -9.5, PI / 2);
  addSunbed(-7, -14.6, PI / 2, materials.yellow);
  addSunbed(-7, -15.9, PI / 2);
  addSunbed(13.1, -5.4, -PI / 2, materials.red);
  addSunbed(13.1, -11, -PI / 2);
  addSunbed(13.1, -12.4, -PI / 2, materials.white);
  /* potted palms */
  const fo = phong({
    color: 0x2f8a4a,
    side: THREE.DoubleSide,
    shininess: 30,
  });
  const palmTree = (x, z, h) => {
    cl(0.3, 0.22, 0.5, materials.rust, x, 0.25, z);
    cl(0.28, 0.28, 0.03, materials.dark, x, 0.49, z);
    const c = [vec(x, 0.45, z), vec(x + 0.05, h * 0.55, z + 0.03), vec(x + 0.02, h, z)];
    addMesh(
      g,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 10, 0.05, 8),
      phong({
        color: 0x8a6a44,
        shininess: 6,
      }),
      0,
      0,
      0,
    );
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4;
      const L = 0.95 + (i % 3) * 0.14;
      const up = 0.5 - (i % 4) * 0.17;
      const P = [];
      const X = [];
      for (let j = 0; j <= 8; j++) {
        const u = j / 8;
        const w = 0.085 * Math.sin(Math.min(1, u * 1.15 + 0.08) * PI) + 0.004;
        const R = L * u;
        const y = up * R - 1.05 * u * u * 0.62;
        for (const s of [-1, 0, 1]) {
          P.push(
            Math.cos(a) * R - Math.sin(a) * w * s,
            y - (s ? 0.035 : 0),
            Math.sin(a) * R + Math.cos(a) * w * s,
          );
        }
        if (j) {
          for (const k of [0, 1]) {
            const n = (j - 1) * 3 + k;
            X.push(n, n + 3, n + 1, n + 1, n + 3, n + 4);
          }
        }
      }
      const G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      G.setIndex(X);
      G.computeVertexNormals();
      addMesh(g, G, fo, x + 0.02, h, z);
    }
    r.obstacles.push([x - 0.3, z - 0.3, x + 0.3, z + 0.3]);
  };
  palmTree(13.3, -17.1, 2.1);
  palmTree(13.3, -2.2, 1.8);
  palmTree(-7.35, -17.2, 2.2);
  palmTree(-7.4, -1, 1.7);
  /* diving board */
  b(8.95, 0, -16, 9.45, 0.72, -14.5, materials.pool, true);
  b(9, 0.72, -15.9, 9.4, 0.76, -14.6, materials.metal);
  const tr = new THREE.Group();
  tr.position.set(9.2, 0.8, -15.7);
  g.add(tr);
  r.divingBoard = tr;
  addMesh(tr, new THREE.BoxGeometry(0.42, 0.045, 3.3), materials.white, 0, 0.03, 1.65);
  addMesh(tr, new THREE.BoxGeometry(0.4, 0.008, 1.5), materials.blue, 0, 0.057, 2.5, false);
  for (const s of [-0.24, 0.24]) {
    cl(0.018, 0.018, 0.95, materials.chrome, 9.2 + s, 1.25, -15.85);
    cl(0.018, 0.018, 0.95, materials.chrome, 9.2 + s, 1.25, -14.75);
    cl(0.018, 0.018, 1.1, materials.chrome, 9.2 + s, 1.72, -15.3, 'z');
  }
  for (let i = 0; i < 3; i++) {
    b(9.02, 0.15 + i * 0.2, -16.12 - 0.02 * i, 9.38, 0.18 + i * 0.2, -16, materials.chrome);
  }
  /* numbered starting blocks */
  for (let i = 0; i < 4; i++) {
    const z = -12.7 + i * 2.4;
    const p = addMesh(g, new THREE.BoxGeometry(0.52, 0.03, 0.56), materials.blue, 10.33, 0.535, z);
    p.rotation.z = 0.1;
    const n = paintedTexture(128, 128, (g, W) => {
      g.fillStyle = '#e8e4d6';
      g.fillRect(0, 0, W, W);
      g.fillStyle = '#14558c';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      drawText(g, '' + (i + 1), 64, 70, 120);
    });
    for (const [x, ry] of [
      [10.605, PI / 2],
      [10.095, -PI / 2],
    ]) {
      const q = addMesh(
        g,
        new THREE.PlaneGeometry(0.34, 0.34),
        phong({
          map: n,
        }),
        x,
        0.27,
        z,
        false,
      );
      q.rotation.y = ry;
    }
  }
  /* kickboards, wet floor sign, speakers, ball */
  b(-3.2, 0, -0.72, -1.7, 0.32, -0.16, materials.metal, true);
  [
    materials.red,
    materials.yellow,
    materials.blue,
    materials.orange,
    materials.green,
    materials.white,
    materials.red,
    materials.blue,
    materials.yellow,
  ].forEach((m, i) => {
    const t = addMesh(g, roundedBox(0.3, 0.46, 0.035, 0.09, 0.01), m, -3.05 + i * 0.155, 0.5, -0.44);
    t.rotation.set(-0.12, PI / 2 - 0.1, 0);
  });
  {
    const o = new THREE.Group();
    o.position.set(5.6, 0, -0.75);
    o.rotation.y = 2.7;
    g.add(o);
    const k = paintedTexture(256, 440, (g, W, H) => {
      g.fillStyle = '#f2c022';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#16140c';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.beginPath();
      g.moveTo(W / 2, 40);
      g.lineTo(W - 34, 230);
      g.lineTo(34, 230);
      g.fill();
      g.save();
      g.translate(W / 2 - 6, 172);
      g.rotate(0.5);
      g.scale(52, 52);
      g.fillStyle = g.strokeStyle = '#f2c022';
      PICTOGRAMS.runner(g);
      g.restore();
      g.fillStyle = '#16140c';
      drawText(g, tLines('sign.wetFloor')[0], W / 2, 290, 62, W * 0.84);
      drawText(g, tLines('sign.wetFloor')[1], W / 2, 360, 62, W * 0.84);
    });
    for (const s of [1, -1]) {
      const q = addMesh(
        o,
        roundedBox(0.32, 0.6, 0.015, 0.03, 0.004),
        phong({
          map: k,
        }),
        0,
        0.3,
        s * 0.1,
      );
      q.rotation.x = -s * 0.22;
      const f = addMesh(
        o,
        new THREE.PlaneGeometry(0.3, 0.56),
        phong({
          map: k,
          side: THREE.DoubleSide,
        }),
        0,
        0.3,
        s * 0.1 + s * 0.018,
        false,
      );
      f.rotation.set(-s * 0.22, s < 0 ? PI : 0, 0);
    }
    r.obstacles.push([5.35, -1, 5.85, -0.5]);
  }
  for (const [x, z, ry] of [
    [1.5, -0.3, PI],
    [-7.6, -16.2, PI / 2],
  ]) {
    const o = new THREE.Group();
    o.position.set(x, 5.2, z);
    o.rotation.y = ry;
    g.add(o);
    addMesh(o, roundedBox(0.34, 0.5, 0.2, 0.03, 0.01), materials.white, 0, 0, 0, false);
    const m = addMesh(
      o,
      new THREE.CylinderGeometry(0.125, 0.125, 0.02, 24),
      materials.black,
      0,
      0.02,
      0.205,
      false,
    );
    m.rotation.x = PI / 2;
  }
  const pt = paintedTexture(512, 256, (g, W, H) => {
    ['#d8301f', '#f4efe0', '#f2c022', '#f4efe0', '#1f6fb0', '#f4efe0'].forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect((i * W) / 6, 0, W / 6 + 1, H);
    });
  });
  r.ball = addMesh(
    g,
    new THREE.SphereGeometry(0.17, 24, 18),
    phong({
      map: pt,
      shininess: 80,
    }),
    -5.2,
    0.17,
    -15.2,
  );
  r.ball.v = vec(0, 0, 0);
}
/** Light switches. */
