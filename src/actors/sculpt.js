import * as THREE from 'three';
import { clamp } from '../domain/math.js';

export const smoothMin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const capsuleDistance = (x, y, z, a, b, r1, r2) => {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const px = x - a[0];
  const py = y - a[1];
  const pz = z - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - r1 - (r2 - r1) * h;
};
export const ellipsoidDistance = (x, y, z, cx, cy, cz, a, b, c) => {
  x -= cx;
  y -= cy;
  z -= cz;
  const k = Math.hypot(x / a, y / b, z / c);
  return (k * (k - 1)) / (Math.hypot(x / a / a, y / b / b, z / c / c) || 1e-6);
};
export function sculpt(f, lo, hi, h, part) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1);
  const [A, B, C] = n;
  const F = new Float32Array(A * B * C);
  const I = (i, j, k) => i + A * (j + B * k);
  for (let k = 0; k < C; k++) {
    for (let j = 0; j < B; j++) {
      for (let i = 0; i < A; i++) {
        F[I(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
      }
    }
  }
  const id = new Int32Array(A * B * C).fill(-1);
  const P = [];
  const N = [];
  const X = [];
  const e = h * 0.45;
  for (let k = 0; k < C - 1; k++) {
    for (let j = 0; j < B - 1; j++) {
      for (let i = 0; i < A - 1; i++) {
        let m = 0;
        let x = 0;
        let y = 0;
        let z = 0;
        let c = 0;
        const v = [];
        for (let q = 0; q < 8; q++) {
          const d = F[I(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
          v.push(d);
          if (d < 0) {
            m |= 1 << q;
          }
        }
        if (!m || m === 255) {
          continue;
        }
        for (let q = 0; q < 8; q++) {
          for (const b of [1, 2, 4]) {
            if (!(q & b)) {
              const w = q | b;
              if (v[q] < 0 !== v[w] < 0) {
                const t = v[q] / (v[q] - v[w]);
                x += (q & 1) + (b === 1 ? t : 0);
                y += ((q >> 1) & 1) + (b === 2 ? t : 0);
                z += (q >> 2) + (b === 4 ? t : 0);
                c++;
              }
            }
          }
        }
        x = lo[0] + (i + x / c) * h;
        y = lo[1] + (j + y / c) * h;
        z = lo[2] + (k + z / c) * h;
        let gx = f(x + e, y, z) - f(x - e, y, z);
        let gy = f(x, y + e, z) - f(x, y - e, z);
        let gz = f(x, y, z + e) - f(x, y, z - e);
        const l = Math.hypot(gx, gy, gz) || 1;
        gx /= l;
        gy /= l;
        gz /= l;
        id[I(i, j, k)] = P.length / 3;
        P.push(x, y, z);
        N.push(gx, gy, gz);
      }
    }
  }
  const quad = (a, b, c, d, fl) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) {
      return;
    }
    if (fl) {
      X.push(a, b, c, a, c, d);
    } else {
      X.push(a, c, b, a, d, c);
    }
  };
  for (let k = 1; k < C - 1; k++) {
    for (let j = 1; j < B - 1; j++) {
      for (let i = 1; i < A - 1; i++) {
        const s = F[I(i, j, k)] < 0;
        if (s !== F[I(i + 1, j, k)] < 0) {
          quad(id[I(i, j - 1, k - 1)], id[I(i, j, k - 1)], id[I(i, j, k)], id[I(i, j - 1, k)], s);
        }
        if (s !== F[I(i, j + 1, k)] < 0) {
          quad(id[I(i - 1, j, k - 1)], id[I(i - 1, j, k)], id[I(i, j, k)], id[I(i, j, k - 1)], s);
        }
        if (s !== F[I(i, j, k + 1)] < 0) {
          quad(id[I(i - 1, j - 1, k)], id[I(i, j - 1, k)], id[I(i, j, k)], id[I(i - 1, j, k)], s);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  const p = new THREE.Float32BufferAttribute(P, 3);
  g.setAttribute('position', p);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('rp', p.clone());
  g.setAttribute('pt', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3).fill(part), 1));
  g.setIndex(X);
  return g;
}
