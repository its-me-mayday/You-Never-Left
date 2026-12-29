import { PI, random } from '../core/random.js';
import { player } from '../core/state.js';
import { clamp, hypot } from '../domain/math.js';
import { audio, hiss, tone } from './synth.js';

export const spatial = (x, z) => {
  const dx = x - player.x;
  const dz = z - player.z;
  const d = hypot(dx, dz) || 0.1;
  const c = Math.cos(player.yaw);
  const s = Math.sin(player.yaw);
  return {
    pan: clamp((dx * c - dz * s) / d, -1, 1) * 0.85,
    v: 1 / (1 + d * 0.16),
  };
};
export function step(v = 0.5, pan = 0, barefoot, at = 0) {
  const f = barefoot ? 420 + random() * 120 : 900 + random() * 400;
  hiss(f, 1.1, 0.09, v * 0.8, pan, 0.5, at);
  tone(95 + random() * 18, 48, 0.09, v * 0.6, 'sine', pan, 0.25, at);
  if (barefoot) {
    hiss(2400, 2, 0.12, v * 0.25, pan, 0.7, at + 0.02);
  }
}
export const clack = (v = 0.7, pan = 0) => {
  hiss(1900, 2, 0.05, v, pan, 0.9);
  tone(190, 60, 0.13, v * 0.8, 'triangle', pan, 0.9);
  tone(1400, 700, 0.03, v * 0.4, 'square', pan, 0.4);
};
export const slam = (v = 1, pan = 0) => {
  tone(74, 24, 1, v, 'sine', pan, 1);
  hiss(240, 0.7, 0.5, v * 1.2, pan, 1);
  hiss(1500, 3, 0.09, v * 0.6, pan, 0.8);
};
export const creak = (pan = 0) => {
  for (let i = 0; i < 9; i++) {
    tone(
      300 + random() * 90 + i * 16,
      240 + random() * 60,
      0.1,
      0.045,
      'sawtooth',
      pan,
      0.7,
      i * 0.085 + random() * 0.03,
    );
  }
};
export const drip = () => {
  const p = random() * 2 - 1;
  const f = 900 + random() * 900;
  tone(f, f * 1.7, 0.06, 0.09, 'sine', p, 1.6);
  tone(f * 0.5, f * 0.8, 0.08, 0.05, 'sine', p, 1.4, 0.07);
};
export const sting = (v = 0.3) => {
  for (const f of [523, 554, 587, 1109, 1175]) {
    tone(f, f * (1.02 + random() * 0.05), 2.6, v * 0.22, 'sawtooth', random() * 2 - 1, 1.2);
  }
  tone(52, 30, 2.4, v * 1.4, 'sine', 0, 0.6);
};
export const thump = (v) => {
  tone(58, 34, 0.17, v, 'sine', 0, 0.1);
  tone(50, 30, 0.2, v * 0.7, 'sine', 0, 0.1, 0.24);
};
export const breath = (v, pan = 0) => {
  hiss(700, 1.2, 1.1, v, pan, 0.5, 0, 0.5, 1300);
  hiss(1100, 1.2, 1.3, v * 0.8, pan, 0.5, 1.25, 0.35, 500);
};
export function whisper(txt, v = 0.2, pan = 0) {
  if (!audio.context) {
    return;
  }
  const n = Math.min(22, (txt.length / 2.6) | 0);
  for (let i = 0; i < n; i++) {
    const a = i * 0.105 + random() * 0.03;
    hiss(
      [500, 900, 1500, 2100][(random() * 4) | 0] + random() * 200,
      7,
      0.12,
      v * 2.2,
      pan + random() * 0.3 - 0.15,
      0.7,
      a,
      0.03,
    );
    if (random() < 0.4) {
      hiss(5200, 2, 0.07, v * 0.6, pan, 0.5, a + 0.07);
    }
    tone(82 + random() * 8, 76, 0.11, v * 0.3, 'sawtooth', pan, 0.3, a);
  }
}
export const ring = (x = -1.6, z = 0.2) => {
  const s = spatial(x, z);
  for (let i = 0; i < 16; i++) {
    tone(1180, 1180, 0.045, 0.12 * s.v, 'triangle', s.pan, 0.8, i * 0.055);
    tone(1420, 1420, 0.045, 0.1 * s.v, 'triangle', s.pan, 0.8, i * 0.055 + 0.027);
  }
};
/** A scale that seems to go down forever. */
export function shepard() {
  for (let i = 0; i < 5; i++) {
    const f = 880 / 2 ** i;
    tone(f, f / 2, 6, 0.03 * Math.sin((PI * (i + 0.5)) / 5), 'sine', 0, 0.8);
  }
}
