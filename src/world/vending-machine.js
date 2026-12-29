import * as THREE from 'three';
import { PI } from '../core/random.js';
import { FONT_POP, drawText, paintedTexture, roundedBox } from '../graphics/print.js';
import { t } from '../i18n/index.js';
import { materials, phong } from '../render/materials.js';
import { FLAVOURS } from '../vending/flavours.js';
import { rooms } from './building.js';
import { addMesh } from './primitives.js';

function addVendingMachine() {
  const r = rooms[0];
  const o = new THREE.Group();
  r.g.add(o);
  o.position.set(-3.49, 0, 2.02);
  o.rotation.y = PI / 2;
  r.obstacles.push([-3.86, 1.53, -3.08, 2.52]);
  const redPaint = phong({
    color: 0xc02a1c,
    shininess: 80,
    specular: 0x5a4a4a,
  });
  const cr = materials.chrome;
  const F = 0.37;
  const B = (w, h, d, x, y, z, m, c = false) => addMesh(o, new THREE.BoxGeometry(w, h, d), m, x, y, z, c);
  B(0.95, 0.1, 0.68, 0, 0.05, -0.02, materials.black, true);
  /* the cabinet is hollow behind the glass */
  B(0.95, 1.86, 0.04, 0, 1.03, -0.35, redPaint, true);
  B(0.045, 1.86, 0.7, -0.4525, 1.03, 0, redPaint, true);
  B(0.3, 1.86, 0.7, 0.325, 1.03, 0, redPaint, true);
  B(0.95, 0.42, 0.7, 0, 0.31, 0, redPaint, true);
  B(0.95, 0.32, 0.7, 0, 1.8, 0, redPaint, true);
  for (const x of [-0.462, 0.462]) {
    addMesh(o, new THREE.CylinderGeometry(0.018, 0.018, 1.84, 10), cr, x, 1.03, F - 0.012);
  }
  for (const y of [0.115, 1.955]) {
    const q = addMesh(o, new THREE.CylinderGeometry(0.014, 0.014, 0.93, 10), cr, 0, y, F - 0.012);
    q.rotation.z = PI / 2;
  }
  r.machineLights = [];
  r.shelves = [];
  const lum = (m, k) => {
    r.machineLights.push([m, k]);
    return m;
  };
  /* lit header */
  const te = paintedTexture(1024, 330, (g, W, H) => {
    const q = g.createLinearGradient(0, 0, W, H);
    q.addColorStop(0, '#ffb52e');
    q.addColorStop(1, '#f0601c');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff2a';
    for (const [x, y, a] of [
      [0.06, 0.3, 40],
      [0.13, 0.75, 62],
      [0.9, 0.25, 54],
      [0.95, 0.72, 36],
      [0.82, 0.86, 24],
      [0.2, 0.2, 20],
    ]) {
      g.beginPath();
      g.arc(W * x, H * y, a, 0, 7);
      g.fill();
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.save();
    g.translate(W / 2, H * 0.44);
    g.rotate(-0.045);
    g.fillStyle = '#7a1c0c';
    drawText(g, FLAVOURS[0].name, 9, 9, 230, W * 0.7, FONT_POP, '');
    g.fillStyle = '#fffbe8';
    drawText(g, FLAVOURS[0].name, 0, 0, 230, W * 0.7, FONT_POP, '');
    g.restore();
    g.fillStyle = '#7a1c0c';
    drawText(g, t('vending.slogan'), W / 2, H * 0.87, 52, W * 0.6);
  });
  addMesh(o, roundedBox(0.88, 0.29, 0.03, 0.03, 0.008), cr, 0, 1.8, F - 0.02, false);
  addMesh(
    o,
    new THREE.PlaneGeometry(0.84, 0.25),
    lum(
      new THREE.MeshBasicMaterial({
        map: te,
        fog: false,
      }),
      1,
    ),
    0,
    1.8,
    F + 0.0115,
    false,
  );
  /* window: lit back, shelves, cans */
  const fo = paintedTexture(64, 256, (g, W, H) => {
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, '#fff8e0');
    q.addColorStop(0.5, '#e8e4d0');
    q.addColorStop(1, '#a8b4b0');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
  });
  const gx = -0.1275;
  const gw = 0.605;
  addMesh(
    o,
    new THREE.PlaneGeometry(gw, 1.12),
    lum(
      new THREE.MeshBasicMaterial({
        map: fo,
        fog: false,
      }),
      0.62,
    ),
    gx,
    1.08,
    0.02,
    false,
  );
  const cg = new THREE.CylinderGeometry(0.036, 0.036, 0.125, 18, 1);
  const ch = new THREE.CylinderGeometry(0.031, 0.036, 0.009, 18);
  const mt = new THREE.Matrix4();
  FLAVOURS.forEach(({ name: n, background: bg, ink: fg, taste }, k) => {
    const la = paintedTexture(512, 256, (g, W, H) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const x of [0.25, 0.75]) {
        g.save();
        g.translate(W * x, H * 0.42);
        g.rotate(-0.25);
        g.fillStyle = fg;
        drawText(g, n, 0, 0, 104, W * 0.42, FONT_POP, '');
        g.restore();
        g.fillStyle = fg;
        g.fillRect(W * (x - 0.2), H * 0.72, W * 0.4, 5);
        drawText(g, t(`vending.${taste}`).toUpperCase(), W * x, H * 0.83, 30, W * 0.36);
        for (let i = 0; i < 9; i++) {
          g.globalAlpha = 0.35;
          g.beginPath();
          g.arc(W * (x - 0.2 + 0.05 * i), H * (0.12 + 0.07 * Math.sin(i * 2.1)), 5 + (i % 3) * 4, 0, 7);
          g.fill();
          g.globalAlpha = 1;
        }
      }
      const q = g.createLinearGradient(0, 0, 0, H);
      q.addColorStop(0, '#fff6');
      q.addColorStop(0.08, '#fff0');
      q.addColorStop(0.94, '#0000');
      q.addColorStop(1, '#0006');
      g.fillStyle = q;
      g.fillRect(0, 0, W, H);
    });
    const m = lum(
      new THREE.MeshPhongMaterial({
        map: la,
        emissive: 0xffffff,
        emissiveMap: la,
        shininess: 120,
        specular: 0x888888,
      }),
      0.34,
    );
    m.em = 1;
    const I = new THREE.InstancedMesh(cg, m, 14);
    const J = new THREE.InstancedMesh(ch, materials.chrome, 14);
    let c = 0;
    const y = 1.5 - k * 0.262;
    for (let z = 0; z < 2; z++) {
      for (let i = 0; i < 7; i++) {
        if (k === 2 && i === 4 && !z) {
          continue;
        }
        const ry = 0.9 * Math.sin(i * 4.7 + k);
        mt.makeRotationY(ry);
        mt.setPosition(gx - 0.252 + i * 0.084, y, 0.235 - z * 0.095);
        I.setMatrixAt(c, mt);
        mt.setPosition(gx - 0.252 + i * 0.084, y + 0.067, 0.235 - z * 0.095);
        J.setMatrixAt(c++, mt);
      }
    }
    I.count = J.count = c;
    r.shelves[k] = {
      I,
      J,
      m,
      map: la,
      I0: I.instanceMatrix.array.slice(),
      J0: J.instanceMatrix.array.slice(),
    };
    I.frustumCulled = J.frustumCulled = false;
    o.add(I, J);
    B(gw, 0.012, 0.29, gx, y - 0.07, 0.165, materials.metal);
    const pr = paintedTexture(1024, 52, (g, W, H) => {
      g.fillStyle = '#f4efe0';
      g.fillRect(0, 0, W, H);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (let i = 0; i < 7; i++) {
        g.fillStyle = '#c8281c';
        drawText(g, t('vending.price'), W * (0.075 + i * 0.1417), H * 0.55, 40, 120);
      }
    });
    addMesh(
      o,
      new THREE.PlaneGeometry(gw, 0.03),
      lum(
        new THREE.MeshBasicMaterial({
          map: pr,
          fog: false,
        }),
        0.7,
      ),
      gx,
      y - 0.07,
      0.3115,
      false,
    );
  });
  const tb = lum(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      fog: false,
    }),
    1.6,
  );
  tb.base = 1;
  for (const x of [-0.405, 0.15]) {
    addMesh(
      o,
      new THREE.CylinderGeometry(0.009, 0.009, 1.08, 8),
      tb,
      x + (x < 0 ? 0.005 : 0),
      1.08,
      0.3,
      false,
    );
  }
  const ri = paintedTexture(256, 512, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#ffffff30';
    g.beginPath();
    g.moveTo(W * 0.1, H);
    g.lineTo(W * 0.62, 0);
    g.lineTo(W * 0.86, 0);
    g.lineTo(W * 0.34, H);
    g.fill();
    g.fillStyle = '#ffffff1c';
    g.beginPath();
    g.moveTo(W * 0.46, H);
    g.lineTo(W * 0.95, 0);
    g.lineTo(W, 0);
    g.lineTo(W * 0.56, H);
    g.fill();
  });
  addMesh(
    o,
    new THREE.PlaneGeometry(gw, 1.12),
    new THREE.MeshPhongMaterial({
      map: ri,
      transparent: true,
      opacity: 0.75,
      shininess: 220,
      specular: 0xffffff,
      depthWrite: false,
    }),
    gx,
    1.08,
    F - 0.012,
    false,
  );
  for (const [w, h, x, y] of [
    [gw + 0.03, 0.022, gx, 1.645],
    [gw + 0.03, 0.022, gx, 0.515],
    [0.022, 1.15, gx - gw / 2 - 0.002, 1.08],
    [0.022, 1.15, gx + gw / 2 + 0.002, 1.08],
  ]) {
    B(w, h, 0.03, x, y, F - 0.008, cr);
  }
  /* control panel */
  const px = 0.325;
  addMesh(o, roundedBox(0.225, 1.12, 0.016, 0.02, 0.005), materials.black, px, 1.08, F - 0.008, false);
  let shown = 'price';
  const di = paintedTexture(256, 96, (g, W, H) => {
    g.fillStyle = '#180404';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#ff4a2a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    drawText(g, t(`vending.${shown}`), W / 2, H * 0.56, 80, W * 0.9, 'VT323,monospace', '');
  });
  /** @param {'price' | 'pouring' | 'invalid' | 'served'} message */
  r.setDisplay = (message) => {
    shown = message;
    di.repaint();
  };
  addMesh(
    o,
    new THREE.PlaneGeometry(0.175, 0.062),
    lum(
      new THREE.MeshBasicMaterial({
        map: di,
        fog: false,
      }),
      1.2,
    ),
    px,
    1.565,
    F + 0.0095,
    false,
  );
  FLAVOURS.forEach(({ name: n, background: bg, ink: fg }, k) => {
    const y = 1.46 - k * 0.077;
    addMesh(o, roundedBox(0.185, 0.062, 0.02, 0.012, 0.005), cr, px, y, F + 0.004, false);
    const m = paintedTexture(256, 84, (g, W, H) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      g.fillStyle = fg;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      drawText(g, n, W / 2, H * 0.52, 64, W * 0.8, FONT_POP, '');
    });
    addMesh(
      o,
      new THREE.PlaneGeometry(0.165, 0.046),
      lum(
        new THREE.MeshBasicMaterial({
          map: m,
          fog: false,
        }),
        0.85,
      ),
      px,
      y,
      F + 0.0252,
      false,
    );
  });
  addMesh(o, roundedBox(0.1, 0.13, 0.02, 0.012, 0.005), cr, px + 0.03, 1.02, F + 0.004, false);
  B(0.007, 0.05, 0.004, px + 0.03, 1.04, F + 0.0255, materials.black);
  const lv = addMesh(
    o,
    new THREE.CylinderGeometry(0.013, 0.013, 0.03, 14),
    cr,
    px - 0.055,
    1.04,
    F + 0.018,
    false,
  );
  lv.rotation.x = PI / 2;
  const ad = paintedTexture(200, 260, (g, W, H) => {
    g.fillStyle = '#f4efe0';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#22303a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    drawText(g, t('vending.coins'), W / 2, 40, 44, W * 0.86);
    [
      ['100', 0.25, 0.4],
      ['200', 0.72, 0.4],
      ['500', 0.48, 0.74],
    ].forEach(([n, x, y]) => {
      g.fillStyle = n === '500' ? '#c8b060' : '#c0a040';
      g.beginPath();
      g.arc(W * x, H * y, 42, 0, 7);
      g.fill();
      g.fillStyle = '#4a3a10';
      drawText(g, n, W * x, H * y + 2, 36);
    });
  });
  addMesh(
    o,
    new THREE.PlaneGeometry(0.12, 0.156),
    phong({
      map: ad,
      shininess: 40,
    }),
    px,
    0.84,
    F + 0.0095,
    false,
  );
  addMesh(o, roundedBox(0.12, 0.075, 0.018, 0.01, 0.005), cr, px, 0.665, F + 0.004, false);
  addMesh(o, roundedBox(0.094, 0.05, 0.004, 0.008, 0.001), materials.black, px, 0.665, F + 0.022, false);
  /* collection flap */
  addMesh(o, roundedBox(0.56, 0.22, 0.02, 0.025, 0.006), cr, gx, 0.33, F - 0.01, false);
  B(0.5, 0.165, 0.02, gx, 0.33, F + 0.002, materials.black);
  const sp = addMesh(
    o,
    roundedBox(0.48, 0.1, 0.008, 0.01, 0.002),
    phong({
      color: 0x3a4044,
      shininess: 120,
      specular: 0x888888,
    }),
    gx,
    0.362,
    F + 0.012,
    false,
  );
  sp.rotation.x = -0.16;
  r.flap = sp;
  const ti = paintedTexture(512, 64, (g, W, H) => {
    g.fillStyle = '#8a1a10';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffe9b0';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    drawText(g, t('vending.collect'), W / 2, H * 0.55, 50, W * 0.8);
  });
  addMesh(
    o,
    new THREE.PlaneGeometry(0.3, 0.037),
    phong({
      map: ti,
    }),
    gx,
    0.475,
    F + 0.001,
    false,
  );
  for (let i = 0; i < 7; i++) {
    B(0.2, 0.008, 0.006, px, 0.24 + i * 0.026, F - 0.001, materials.black);
  }
  r.machineLight = {
    color: {
      setScalar(v) {
        v *= r.machineDim ?? 1;
        for (const [m, k] of r.machineLights) {
          if (m.em) {
            m.emissive.setScalar(v * k);
          } else {
            m.color.setScalar(v * k * 1.35);
          }
        }
      },
    },
  };
  r.machineLight.color.setScalar(0.6);
}

addVendingMachine();
/** The lobby, with the machine in it. */
export const lobby = rooms[0];
