/** Painted surfaces of the machines: enamel, rust, dials and labels. */
import { PI } from '../core/random.js';
import { seededRandom } from '../domain/rng.js';
import { t } from '../i18n/index.js';
import { drawPictogram, drawText, paintedTexture, wearOut } from './print.js';

function rustRuns(g, W, H, seed, count, colour) {
  const random = seededRandom(seed);
  for (let i = 0; i < count; i++) {
    const [x, y] = [random() * W, random() * H * 0.8];
    const length = H * (0.06 + random() * 0.35);
    const run = g.createLinearGradient(0, y, 0, y + length);
    run.addColorStop(0, colour);
    run.addColorStop(1, `${colour.slice(0, 7)}00`);
    g.fillStyle = run;
    g.fillRect(x, y, 2 + random() * 7, length);
  }
}

/** Enamel wrapped around a tank, with its number in front. */
export const tankTexture = (number) =>
  paintedTexture(1024, 512, (g, W, H) => {
    g.fillStyle = '#2f7d72';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#e4dcc0';
    g.fillRect(0, H * 0.62, W, H * 0.045);
    g.fillRect(0, H * 0.69, W, H * 0.015);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // Seen from outside, the middle of the texture faces the room.
    g.fillStyle = '#efe8d0';
    drawText(g, `${t('sign.filter')} ${number}`, W * 0.5, H * 0.8, 74, W * 0.24);
    rustRuns(g, W, H, number * 911, 60, '#6a3414aa');
    rustRuns(g, W, H, number * 397, 30, '#d8e0d055');
    wearOut(g, W, H, 420, number * 71, '#2a140a38');
  });

/** Steel sheet of a cupboard: vents, hinges, a lock and a warning. */
export const cupboardTexture = (seed) =>
  paintedTexture(512, 1240, (g, W, H) => {
    g.fillStyle = '#8b958f';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#6b746f';
    g.fillRect(14, 14, W - 28, H - 28);
    g.fillStyle = '#939d97';
    g.fillRect(22, 22, W - 44, H - 44);
    for (const from of [0.07, 0.8]) {
      for (let i = 0; i < 9; i++) {
        const y = H * from + i * 17;
        g.fillStyle = '#1c2220';
        g.fillRect(W * 0.2, y, W * 0.6, 8);
        g.fillStyle = '#c2cac4';
        g.fillRect(W * 0.2, y + 8, W * 0.6, 3);
      }
    }
    const [x, y, s] = [W / 2, H * 0.36, W * 0.17];
    g.fillStyle = '#17140e';
    triangle(g, x, y, s * 1.12);
    g.fillStyle = '#e8b828';
    triangle(g, x, y, s);
    drawPictogram(g, 'bolt', x, y + s * 0.18, s * 0.5, '#17140e');
    rustRuns(g, W, H, seed, 26, '#5a301677');
    wearOut(g, W, H, 330, seed, '#2a180c30');
  });

function triangle(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y - s);
  g.lineTo(x + s, y + s * 0.78);
  g.lineTo(x - s, y + s * 0.78);
  g.closePath();
  g.fill();
}

/** The front of the control panel: the way the water goes, drawn in lines. */
export const panelTexture = paintedTexture(1024, 1098, (g, W, H) => {
  g.fillStyle = '#a7b0a6';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#c4cbc0';
  g.fillRect(26, 26, W - 52, H - 52);
  g.strokeStyle = '#69726a';
  g.lineWidth = 6;
  g.strokeRect(26, 26, W - 52, H - 52);
  g.fillStyle = '#23302f';
  g.fillRect(70, H * 0.055, W - 140, H * 0.265);
  // Below, the circuit: pool, pump, filters and back.
  g.strokeStyle = '#1f6f9a';
  g.lineWidth = 11;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(W * 0.12, H * 0.44);
  g.lineTo(W * 0.88, H * 0.44);
  g.lineTo(W * 0.88, H * 0.505);
  g.moveTo(W * 0.12, H * 0.44);
  g.lineTo(W * 0.12, H * 0.505);
  g.stroke();
  g.lineWidth = 6;
  for (const x of [0.34, 0.5, 0.66]) {
    g.fillStyle = '#c4cbc0';
    g.beginPath();
    g.arc(W * x, H * 0.44, 27, 0, 7);
    g.fill();
    g.stroke();
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#23302f';
  ['1', '2', '3'].forEach((n, i) => drawText(g, n, W * (0.34 + i * 0.16), H * 0.442, 34));
  drawText(g, t('sign.pumps'), W / 2, H * 0.37, 50, W * 0.6);
  drawText(g, 'bar', W * 0.25, H * 0.75, 34);
  drawText(g, 'm³/h', W * 0.715, H * 0.75, 34);
  g.fillStyle = '#c8301c';
  g.fillRect(W * 0.1, H * 0.93, W * 0.8, 8);
  rustRuns(g, W, H, 77, 22, '#5a301655');
  wearOut(g, W, H, 300, 505, '#2a180c26');
});

/** A dial: numbers from 0 to 10, the last ones in red. */
export const dialTexture = paintedTexture(256, 256, (g, W, H) => {
  g.fillStyle = '#f0ead6';
  g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i <= 20; i++) {
    const angle = -PI * 0.75 + (i / 20) * PI * 1.5 - PI / 2;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    g.strokeStyle = i > 15 ? '#c8301c' : '#22282a';
    g.lineWidth = i % 2 ? 3 : 6;
    g.beginPath();
    g.moveTo(cos * 112, sin * 112);
    g.lineTo(cos * (i % 2 ? 100 : 92), sin * (i % 2 ? 100 : 92));
    g.stroke();
    if (i % 4) continue;
    g.fillStyle = i > 15 ? '#c8301c' : '#22282a';
    drawText(g, String(i / 2), cos * 70, sin * 70, 34);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
});
