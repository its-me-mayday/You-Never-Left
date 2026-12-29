import * as THREE from 'three';
import { PI } from '../core/random.js';
import { game } from '../core/state.js';
import { seededRandom } from '../domain/rng.js';
import { translator } from '../i18n/index.js';
import { makeTexture } from '../render/textures.js';

export const FONT_SIGN = '"Insegna","Arial Narrow",Arial,sans-serif';
export const FONT_POP = '"Shrikhand",Georgia,serif';
export const fontsReady = document.fonts
  ? Promise.all(
      [
        '700 40px Insegna',
        '40px Shrikhand',
        '40px VT323',
        '40px "Reenie Beanie"',
        '40px "Cutive Mono"',
        '40px Fell',
      ].map((f) => document.fonts.load(f)),
    )
  : Promise.resolve();
const paintings = [];
const roundPaintings = [];
const repaintAll = () => paintings.forEach((texture) => texture.repaint());
fontsReady.then(repaintAll, () => {});
translator.onChange(repaintAll);

/** A texture drawn with the 2D canvas, drawn again when the fonts arrive or the language changes. */
export function paintedTexture(w, h, f) {
  const t = makeTexture(w, h, () => {});
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 8;
  const go = () => {
    t.g.save();
    t.g.clearRect(0, 0, w, h);
    f(t.g, w, h);
    t.g.restore();
    t.needsUpdate = true;
  };
  t.repaint = go;
  paintings.push(t);
  go();
  return t;
}
export function drawText(g, t, x, y, px, max, font = FONT_SIGN, weight = '700 ') {
  g.font = `${weight}${px}px ${font}`;
  const m = g.measureText(t).width;
  if (max && m > max) {
    px *= max / m;
    g.font = `${weight}${px}px ${font}`;
  }
  g.fillText(t, x, y);
  return px;
}
export function roundedRectPath(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
export function roundedBox(w, h, d, r, sm = 0.008) {
  const s = new THREE.Shape();
  const x = -w / 2 + sm;
  const y = -h / 2 + sm;
  w -= sm * 2;
  h -= sm * 2;
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.001, d - sm * 2),
    bevelEnabled: true,
    bevelThickness: sm,
    bevelSize: sm,
    bevelSegments: 2,
    curveSegments: 5,
  });
  g.translate(0, 0, sm);
  return g;
}
/** Like `paintedTexture`, but `paint` also gets the round and is called again when it changes. */
export const roundTexture = (w, h, paint) => {
  const texture = paintedTexture(w, h, (g, W, H) => paint(g, W, H, game.paintedRound));
  roundPaintings.push(texture);
  return texture;
};

export function repaintForRound(round) {
  game.paintedRound = round;
  roundPaintings.forEach((texture) => texture.repaint());
}

/** Pictograms, drawn in a square from -1 to 1. */
export const PICTOGRAMS = {
  hanger(g) {
    g.lineWidth = 0.17;
    g.beginPath();
    g.moveTo(-0.82, 0.45);
    g.lineTo(0, -0.12);
    g.lineTo(0.82, 0.45);
    g.closePath();
    g.stroke();
    g.beginPath();
    g.moveTo(0, -0.12);
    g.lineTo(0, -0.3);
    g.arc(0, -0.52, 0.2, PI / 2, -PI * 0.95, true);
    g.stroke();
  },
  shower(g) {
    g.lineWidth = 0.17;
    g.beginPath();
    g.moveTo(-0.6, 0.9);
    g.lineTo(-0.6, -0.55);
    g.quadraticCurveTo(-0.6, -0.85, -0.25, -0.85);
    g.quadraticCurveTo(0.2, -0.85, 0.2, -0.5);
    g.stroke();
    g.beginPath();
    g.moveTo(-0.2, -0.3);
    g.quadraticCurveTo(0.2, -0.75, 0.6, -0.3);
    g.closePath();
    g.fill();
    g.lineWidth = 0.11;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const x = -0.1 + i * 0.3 + (i - 1) * j * 0.08;
        const y = -0.08 + j * 0.33;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (i - 1) * 0.05, y + 0.17);
        g.stroke();
      }
    }
  },
  wave(g) {
    g.beginPath();
    g.arc(0.42, -0.42, 0.2, 0, 7);
    g.fill();
    g.lineWidth = 0.2;
    g.beginPath();
    g.moveTo(-0.72, -0.02);
    g.lineTo(-0.18, -0.42);
    g.lineTo(0.3, 0.08);
    g.stroke();
    g.lineWidth = 0.15;
    for (const y of [0.32, 0.68]) {
      g.beginPath();
      for (let i = 0; i <= 24; i++) {
        const x = -0.9 + i * 0.075;
        g[i ? 'lineTo' : 'moveTo'](x, y + Math.sin(i * 0.8) * 0.11);
      }
      g.stroke();
    }
  },
  wheel(g) {
    g.save();
    for (let i = 0; i < 8; i++) {
      g.rotate(PI / 4);
      g.fillRect(-0.15, -0.9, 0.3, 0.4);
    }
    g.restore();
    g.beginPath();
    g.arc(0, 0, 0.64, 0, 7);
    g.arc(0, 0, 0.27, 0, 7, true);
    g.fill();
  },
  door(g) {
    g.fillRect(-0.55, -0.85, 0.75, 1.7);
    g.lineWidth = 0.17;
    g.beginPath();
    g.moveTo(0.3, 0);
    g.lineTo(0.9, 0);
    g.moveTo(0.66, -0.24);
    g.lineTo(0.92, 0);
    g.lineTo(0.66, 0.24);
    g.stroke();
  },
  ticket(g) {
    g.save();
    g.rotate(-0.22);
    g.fillRect(-0.85, -0.42, 1.7, 0.84);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 5; i++) {
      g.fillRect(0.38, -0.38 + i * 0.17, 0.07, 0.09);
    }
    g.beginPath();
    g.arc(-0.85, 0, 0.16, 0, 7);
    g.arc(0.85, 0, 0.16, 0, 7);
    g.fill();
    g.restore();
  },
  runner(g) {
    g.beginPath();
    g.arc(0.12, -0.7, 0.17, 0, 7);
    g.fill();
    g.lineWidth = 0.21;
    g.lineCap = g.lineJoin = 'round';
    const p = (a) => {
      g.beginPath();
      a.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q));
      g.stroke();
    };
    p([
      [0.02, -0.42],
      [-0.16, 0.12],
    ]);
    p([
      [-0.16, 0.12],
      [0.18, 0.36],
      [0.06, 0.84],
    ]);
    p([
      [-0.16, 0.12],
      [-0.36, 0.46],
      [-0.78, 0.5],
    ]);
    g.lineWidth = 0.14;
    p([
      [0.02, -0.4],
      [0.34, -0.12],
      [0.62, -0.24],
    ]);
    p([
      [0.0, -0.4],
      [-0.38, -0.28],
      [-0.52, 0.04],
    ]);
  },
  forbidden(g) {
    g.lineWidth = 0.22;
    g.beginPath();
    g.arc(0, 0, 0.78, 0, 7);
    g.stroke();
    g.beginPath();
    g.moveTo(-0.5, -0.0);
    g.fillRect(-0.52, -0.13, 1.04, 0.26);
  },
  bolt(g) {
    g.beginPath();
    g.moveTo(0.18, -0.62);
    g.lineTo(-0.34, 0.12);
    g.lineTo(-0.02, 0.12);
    g.lineTo(-0.2, 0.7);
    g.lineTo(0.38, -0.1);
    g.lineTo(0.06, -0.1);
    g.closePath();
    g.fill();
  },
};
export const drawPictogram = (g, n, x, y, s, c) => {
  const k = document.createElement('canvas');
  k.width = k.height = 256;
  const q = k.getContext('2d');
  q.translate(128, 128);
  q.scale(112, 112);
  q.fillStyle = q.strokeStyle = c;
  q.lineJoin = 'round';
  PICTOGRAMS[n](q);
  g.drawImage(k, x - s, y - s, s * 2, s * 2);
};
export const wearOut = (g, w, h, n, seed, c = '#0000001c') => {
  const d = seededRandom(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = d() < 0.5 ? c : '#ffffff16';
    g.fillRect(d() * w, d() * h, 1 + d() * 3, 1 + d() * 14);
  }
  for (let i = 0; i < 4; i++) {
    const x = d() * w;
    const y = d() < 0.5 ? 0 : h;
    const r = h * (0.25 + d() * 0.4);
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, '#4a300a30');
    q.addColorStop(1, '#4a300a00');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  }
};
