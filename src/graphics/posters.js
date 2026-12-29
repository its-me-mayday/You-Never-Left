import { PI } from '../core/random.js';
import { game } from '../core/state.js';
import { clamp } from '../domain/math.js';
import { t, tLines } from '../i18n/index.js';
import { drawLines } from './paper.js';
import { FONT_POP, PICTOGRAMS, drawPictogram, drawText } from './print.js';

/** The walls change with every round: the last entry is for the white one. */
const now = () => clamp(game.paintedRound, 1, 5) - 1;
const byRound = (key) => tLines(key)[now()];
const linesByRound = (key) => tLines(`poster.${key}.round${now() + 1}`);

/** The cat, seen from behind, then someone who is not a cat, then nobody. */
function catPhoto(g, W, H) {
  if (game.paintedRound > 4) return;
  if (game.paintedRound === 4) {
    g.fillStyle = '#4a443c';
    g.beginPath();
    g.arc(W * 0.5, H * 0.31, W * 0.085, 0, 7);
    g.fill();
    g.beginPath();
    g.ellipse(W * 0.5, H * 0.6, W * 0.21, H * 0.2, 0, PI, 0);
    g.fill();
    return;
  }
  g.fillStyle = '#5a5248';
  g.beginPath();
  g.ellipse(W * 0.5, H * 0.49, W * 0.2, H * 0.1, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.arc(W * 0.5, H * 0.35, W * 0.115, 0, 7);
  g.fill();
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(W * (0.5 + s * 0.11), H * 0.34);
    g.lineTo(W * (0.5 + s * 0.105), H * 0.24);
    g.lineTo(W * (0.5 + s * 0.025), H * 0.285);
    g.fill();
  }
  // In the second round it has turned away.
  if (game.paintedRound === 2) return;
  g.fillStyle = '#e8d84a';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(W * (0.5 + s * 0.048), H * 0.345, 13, 9, 0, 0, 7);
    g.fill();
  }
}

export const POSTERS = {
  hours(g, W, H) {
    g.fillStyle = '#14558c';
    g.fillRect(0, 0, W, H * 0.2);
    g.fillStyle = '#fff';
    drawText(g, t('poster.hours.title'), W / 2, H * 0.075, 48, W * 0.88);
    drawText(g, t('poster.hours.season'), W / 2, H * 0.148, 28, W * 0.8);
    const isStuck = game.paintedRound === 3 || game.paintedRound === 4;
    const week = ['9 - 22', '9 - 22', '9 - 22', '9 - 22', '9 - 23', '10 - 20'];
    const hours = [...(isStuck ? week.map(() => '23:40') : week), byRound('poster.hours.sunday')];
    tLines('poster.hours.days').forEach((a, i) => {
      const b = hours[i];
      const y = H * (0.265 + i * 0.092);
      if (i % 2) {
        g.fillStyle = '#14558c18';
        g.fillRect(18, y - H * 0.046, W - 36, H * 0.092);
      }
      g.fillStyle = i === 6 ? '#b0281c' : '#22303a';
      g.textAlign = 'left';
      drawText(g, a, 38, y, 40, 230);
      g.textAlign = 'right';
      drawText(g, b, W - 38, y, 40, 190);
    });
    g.textAlign = 'center';
    g.fillStyle = '#22303a';
    drawText(g, byRound('poster.hours.lastEntry'), W / 2, H * 0.945, 25, W * 0.86);
  },
  aquafit(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, '#ffcf3a');
    q.addColorStop(0.5, '#ff7a5a');
    q.addColorStop(1, '#e84a86');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff6c8';
    g.beginPath();
    g.arc(W * 0.5, H * 0.42, W * 0.26, 0, 7);
    g.fill();
    g.fillStyle = '#2a1a5a';
    g.strokeStyle = '#2a1a5a';
    g.lineCap = 'round';
    g.lineWidth = 24;
    // One of them is gone, then all of them are.
    const people = [[0.3, 0.5, 0.7], [0.3, 0.7], [0.3, 0.5, 0.7], [0.5], []][now()];
    for (const x of people) {
      const X = W * x;
      const Y = H * (x === 0.5 ? 0.36 : 0.42);
      g.beginPath();
      g.arc(X, Y, 21, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(X, Y + 34);
      g.lineTo(X, Y + 110);
      g.moveTo(X, Y + 44);
      g.lineTo(X - 42, Y - 26);
      g.moveTo(X, Y + 44);
      g.lineTo(X + 42, Y - 26);
      g.stroke();
    }
    // In the third round the water is above their heads.
    const level = game.paintedRound === 3 ? 0.24 : 0.56;
    g.globalAlpha = game.paintedRound === 3 ? 0.62 : 1;
    for (let k = 0; k < 3; k++) {
      g.fillStyle = ['#17a0c0', '#0e7fa8', '#0a5f8c'][k];
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 12) {
        g.lineTo(x, H * (level + k * 0.055) + Math.sin(x * 0.03 + k * 2) * 11);
      }
      g.lineTo(W, H);
      g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#fff';
    drawText(g, byRound('poster.aquafit.title'), W / 2, H * 0.13, 100, W * 0.9, FONT_POP, '');
    drawText(g, byRound('poster.aquafit.days'), W / 2, H * 0.79, 46, W * 0.86);
    drawText(g, byRound('poster.aquafit.place'), W / 2, H * 0.88, 34, W * 0.86);
  },
  trophy(g, W, H) {
    g.fillStyle = '#0c3f7a';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 18; i++) {
      g.fillStyle = i % 2 ? '#1a5fa8' : '#0c3f7a';
      g.beginPath();
      g.moveTo(W / 2, H * 0.52);
      g.arc(W / 2, H * 0.52, H, (i * PI) / 9, ((i + 1) * PI) / 9);
      g.fill();
    }
    g.fillStyle = '#ffd23a';
    g.beginPath();
    g.arc(W / 2, H * 0.5, W * 0.35, 0, 7);
    g.fill();
    drawPictogram(g, 'wave', W / 2, H * 0.5, W * 0.27, '#c8301c');
    g.fillStyle = '#fff';
    drawText(g, t('poster.trophy.title'), W / 2, H * 0.1, 84, W * 0.8);
    g.fillStyle = '#ffd23a';
    drawText(g, 'Nettuno', W / 2, H * 0.205, 108, W * 0.86, FONT_POP, '');
    g.fillStyle = '#c8301c';
    g.fillRect(0, H * 0.77, W, H * 0.12);
    g.fillStyle = '#fff';
    drawText(g, byRound('poster.trophy.date'), W / 2, H * 0.832, 58, W * 0.88);
    drawText(g, byRound('poster.trophy.text'), W / 2, H * 0.945, 34, W * 0.84);
  },
  passes(g, W, H) {
    g.fillStyle = '#c8301c';
    drawText(g, t('poster.passes.title'), W / 2, H * 0.2, 110, W * 0.86);
    g.fillStyle = '#22303a';
    drawText(g, byRound('poster.passes.text'), W / 2, H * 0.44, 50, W * 0.86);
    g.fillRect(40, H * 0.56, W - 80, 4);
    drawLines(g, linesByRound('passes.prices'), W / 2, H * 0.69, H * 0.16, 46, W * 0.86);
  },
  cat(g, W, H) {
    g.fillStyle = '#22262a';
    drawText(g, byRound('poster.cat.title'), W / 2, H * 0.1, 96, W * 0.86);
    g.fillStyle = '#d8d2c0';
    g.fillRect(W * 0.14, H * 0.18, W * 0.72, H * 0.42);
    catPhoto(g, W, H);
    g.fillStyle = '#22262a';
    drawText(g, byRound('poster.cat.name'), W / 2, H * 0.665, 58, W * 0.86, '"Reenie Beanie",cursive', '');
    drawText(g, byRound('poster.cat.text'), W / 2, H * 0.735, 46, W * 0.88, '"Reenie Beanie",cursive', '');
    g.fillRect(0, H * 0.8, W, 2);
    for (let i = 0; i < 7; i++) {
      const x = (i * W) / 7;
      g.fillRect(x, H * 0.8, 2, H * 0.2);
      g.save();
      g.translate(x + W / 14, H * 0.9);
      g.rotate(-PI / 2);
      drawText(g, '0774 55 41', 0, 0, 30, H * 0.18);
      g.restore();
    }
  },
  calendar(g, W, H) {
    g.fillStyle = '#b0281c';
    g.fillRect(0, 0, W, H * 0.27);
    const q = g.createLinearGradient(0, 0, 0, H * 0.27);
    q.addColorStop(0, '#0e3a5a');
    q.addColorStop(1, '#5ab0c8');
    g.fillStyle = q;
    g.fillRect(14, 14, W - 28, H * 0.25);
    g.fillStyle = '#e8f0f0';
    g.beginPath();
    g.moveTo(14, H * 0.27);
    g.lineTo(W * 0.3, H * 0.1);
    g.lineTo(W * 0.47, H * 0.2);
    g.lineTo(W * 0.68, H * 0.07);
    g.lineTo(W - 14, H * 0.27);
    g.fill();
    g.fillStyle = '#b0281c';
    drawText(g, byRound('poster.calendar.month'), W / 2, H * 0.335, 66, W * 0.88);
    tLines('poster.calendar.days').forEach((d, i) => {
      g.fillStyle = i === 6 ? '#b0281c' : '#5a6066';
      drawText(g, d, W * (0.11 + i * 0.13), H * 0.43, 38);
    });
    const isStuck = game.paintedRound === 3 || game.paintedRound === 4;
    const crossed = [28, 29, 32, 0, 0][now()];
    for (let n = 1; n <= 31; n++) {
      const c = (n - 1) % 7;
      const r = ((n - 1) / 7) | 0;
      const x = W * (0.11 + c * 0.13);
      const y = H * (0.52 + r * 0.098);
      g.fillStyle = c === 6 || n === 8 || n === 25 || n === 26 ? '#b0281c' : '#22303a';
      drawText(g, isStuck ? '28' : '' + n, x, y, 46);
      if (n < crossed) {
        g.strokeStyle = '#22303a88';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x - 20, y + 16);
        g.lineTo(x + 20, y - 18);
        g.stroke();
      }
      if (n === 28 ? game.paintedRound < 5 : game.paintedRound === 4) {
        g.strokeStyle = '#d8301c';
        g.lineWidth = 7;
        g.beginPath();
        g.ellipse(x, y, 36, 33, 0.2, 0.3, 6.9);
        g.stroke();
      }
    }
  },
  rules(g, W, H) {
    g.fillStyle = '#14558c';
    g.fillRect(0, 0, W, H * 0.13);
    g.fillStyle = '#fff';
    drawText(g, t('poster.rules.title'), W / 2, H * 0.068, 72, W * 0.86);
    const bans = tLines(`poster.rules.round${now() + 1}`);
    const isForbidden = game.paintedRound < 5;
    const R = [
      [
        t('poster.rules.cap'),
        (q) => {
          q.beginPath();
          q.arc(0, 0.05, 0.52, PI, 0);
          q.fill();
          q.beginPath();
          q.arc(0, 0.05, 0.44, 0, PI);
          q.lineWidth = 0.12;
          q.stroke();
        },
        0,
      ],
      [t('poster.rules.shower'), PICTOGRAMS.shower, 0],
      [bans[0], PICTOGRAMS.runner, isForbidden],
      [
        bans[1],
        (q) => {
          q.save();
          q.rotate(2.4);
          PICTOGRAMS.runner(q);
          q.restore();
        },
        isForbidden,
      ],
      [
        bans[2],
        (q) => {
          q.beginPath();
          q.arc(0, -0.55, 0.22, 0, 7);
          q.fill();
          q.fillRect(-0.24, -0.26, 0.48, 0.62);
          q.fillRect(-0.2, 0.3, 0.16, 0.55);
          q.fillRect(0.04, 0.3, 0.16, 0.55);
        },
        isForbidden,
      ],
    ];
    R.forEach(([text, f, no], i) => {
      const y = H * (0.225 + i * 0.152);
      const s = H * 0.06;
      const k = document.createElement('canvas');
      k.width = k.height = 200;
      const q = k.getContext('2d');
      q.translate(100, 100);
      q.scale(56, 56);
      q.fillStyle = q.strokeStyle = '#1a2a36';
      f(q);
      if (!no) {
        g.fillStyle = '#14558c';
        g.beginPath();
        g.arc(W * 0.15, y, s, 0, 7);
        g.fill();
        q.globalCompositeOperation = 'source-in';
        q.fillStyle = '#fff';
        q.fillRect(-2, -2, 4, 4);
      } else {
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(W * 0.15, y, s, 0, 7);
        g.fill();
      }
      g.drawImage(k, W * 0.15 - s * 1.1, y - s * 1.1, s * 2.2, s * 2.2);
      if (no) {
        g.strokeStyle = '#d0281c';
        g.lineWidth = s * 0.2;
        g.beginPath();
        g.arc(W * 0.15, y, s * 0.92, 0, 7);
        g.moveTo(W * 0.15 - s * 0.64, y - s * 0.64);
        g.lineTo(W * 0.15 + s * 0.64, y + s * 0.64);
        g.stroke();
      }
      g.fillStyle = '#22303a';
      g.textAlign = 'left';
      drawText(g, text, W * 0.29, y, 42, W * 0.66);
    });
    g.textAlign = 'center';
    g.fillStyle = '#5a6066';
    drawText(g, t('poster.rules.signature'), W / 2, H * 0.965, 28, W * 0.6);
  },
  belongings(g, W, H) {
    g.fillStyle = '#ffd23a';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#1a1a1a';
    g.fillRect(0, 0, W, H * 0.24);
    g.fillStyle = '#ffd23a';
    drawText(g, t('poster.belongings.title'), W / 2, H * 0.125, 96, W * 0.88);
    g.fillStyle = '#1a1a1a';
    drawLines(g, linesByRound('belongings.lines'), W / 2, H * 0.39, H * 0.175, 82, W * 0.88);
    drawText(g, byRound('poster.belongings.text'), W / 2, H * 0.92, 30, W * 0.86);
  },
  shifts(g, W, H) {
    const F = '"Cutive Mono",monospace';
    g.fillStyle = '#22262a';
    drawText(g, t('poster.shifts.title'), W / 2, H * 0.09, 44, W * 0.86, F, '');
    g.fillRect(36, H * 0.14, W - 72, 3);
    g.textAlign = 'left';
    const names = ['Bruni', 'Sala', '-', '-', 'Bruni', 'Sala', ''];
    tLines('poster.shifts.days').forEach((day, i, days) => {
      const a = game.paintedRound === 3 ? days[6] : day;
      const b = names[i];
      const y = H * (0.23 + i * 0.095);
      g.fillStyle = '#22262a';
      drawText(g, a, 46, y, 36, 190, F, '');
      if (game.paintedRound > 1 && i < 6) {
        g.fillStyle = '#1a3a9a';
        drawText(g, byRound('poster.shifts.who'), 290, y, 62, 190, '"Reenie Beanie",cursive', '');
      } else {
        drawText(g, b, 280, y, 36, 190, F, '');
      }
      if (i === 6) {
        g.fillStyle = '#1a3a9a';
        drawText(g, byRound('poster.shifts.who'), 290, y, 74, 190, '"Reenie Beanie",cursive', '');
      }
    });
    g.textAlign = 'center';
    g.fillStyle = '#c8281c';
    drawText(g, byRound('poster.shifts.last'), W / 2, H * 0.93, 66, W * 0.8, '"Reenie Beanie",cursive', '');
  },
};
