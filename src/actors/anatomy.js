import * as THREE from 'three';
import { isTouch } from '../core/dom.js';
import { lerp, smoothstep } from '../domain/math.js';
import { capsuleDistance, ellipsoidDistance, sculpt, smoothMin } from './sculpt.js';

/** Body: jacket, trousers, shoes; the arms are half a radian away from it. */
const TORSO_PROFILE = [
  [0.755, 0.196, 0.13],
  [0.86, 0.19, 0.128],
  [0.98, 0.172, 0.114],
  [1.1, 0.166, 0.112],
  [1.24, 0.186, 0.122],
  [1.34, 0.192, 0.116],
  [1.42, 0.15, 0.092],
  [1.47, 0.088, 0.074],
  [1.51, 0.07, 0.066],
];
export const ARM_ANGLE = 0.5;
const ARM_DIRECTION = [Math.sin(ARM_ANGLE), -Math.cos(ARM_ANGLE)];
export const SHOULDER = [0.178, 1.385, -0.012];
const alongArm = (t) => [SHOULDER[0] + ARM_DIRECTION[0] * t, SHOULDER[1] + ARM_DIRECTION[1] * t, SHOULDER[2]];
function bodyDistance(x, y, z) {
  const s = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  let i = 0;
  while (i < TORSO_PROFILE.length - 2 && y > TORSO_PROFILE[i + 1][0]) {
    i++;
  }
  const a = TORSO_PROFILE[i];
  const b = TORSO_PROFILE[i + 1];
  const k = smoothstep(a[0], b[0], y);
  const w = lerp(a[1], b[1], k);
  const d = lerp(a[2], b[2], k);
  const zc = lerp(0.004, -0.03, smoothstep(1.05, 1.5, y)) + 0.012 * smoothstep(1.2, 0.8, y);
  const fold =
    0.0042 *
      Math.sin(y * 64 + x * 9 * s + Math.sin(x * 24 + y * 7) * 1.7) *
      (Math.exp(-(((y - 1.04) / 0.09) ** 2)) + 0.35) +
    0.003 * Math.sin(x * 41 + y * 13 + z * 30);
  let t = (Math.hypot(x / w, (z - zc) / d) - 1) * Math.min(w, d) * 0.92 + fold;
  t = smoothMin(t, ellipsoidDistance(ax, y, z, 0.09, 1.29, -0.075, 0.085, 0.075, 0.05), 0.05);
  t = smoothMin(t, ellipsoidDistance(ax, y, z, 0.085, 1.3, 0.06, 0.09, 0.11, 0.045), 0.05);
  const lim = Math.max(y - 1.505, 0.757 + 0.006 * Math.sin(x * 30) - y);
  t = Math.max(t, lim);
  /* collar */
  const cy = 1.462 - (z < -0.03 ? 0.03 * smoothstep(-0.03, -0.1, z) : 0);
  const cr = Math.hypot(ax / 0.079, (z + 0.028) / 0.074);
  t = smoothMin(t, Math.hypot((cr - 1) * 0.076, (y - cy) * 0.62) - 0.0115, 0.012);
  /* arms */
  const u = (ax - SHOULDER[0]) * ARM_DIRECTION[0] + (y - SHOULDER[1]) * ARM_DIRECTION[1];
  const el = Math.exp(-(((u - 0.3) / 0.06) ** 2));
  const af = 0.0038 * Math.sin(u * 95 + z * 30) * (el + 0.25);
  let m =
    Math.min(
      capsuleDistance(
        ax,
        y,
        z,
        [SHOULDER[0] - 0.02, SHOULDER[1] + 0.004, SHOULDER[2]],
        alongArm(0.3),
        0.064,
        0.05,
      ),
      capsuleDistance(ax, y, z, alongArm(0.3), alongArm(0.585), 0.05, 0.043),
    ) + af;
  m = Math.max(m, u - 0.578);
  t = smoothMin(t, m, 0.055);
  /* legs */
  const kn = Math.exp(-(((y - 0.45) / 0.07) ** 2));
  const lf = 0.004 * Math.sin(y * 82 + ax * 40 + z * 14) * (kn + 0.3 * smoothstep(0.3, 0.1, y) + 0.15);
  let l =
    Math.min(
      capsuleDistance(ax, y, z, [0.09, 0.88, 0.005], [0.094, 0.45, -0.004], 0.086, 0.063),
      capsuleDistance(ax, y, z, [0.094, 0.45, -0.004], [0.097, 0.08, 0.014], 0.063, 0.057),
    ) + lf;
  l = Math.max(l, 0.066 - y, y - 0.9);
  let f = smoothMin(
    capsuleDistance(ax, y * 1.25, z, [0.098, 0.05, 0.04], [0.105, 0.045, -0.085], 0.044, 0.047),
    capsuleDistance(ax, y * 1.4, z, [0.105, 0.045, -0.085], [0.112, 0.04, -0.135], 0.045, 0.034),
    0.02,
  );
  f = Math.max(f, 0.002 - y);
  l = Math.min(l, f);
  return Math.min(t, l);
}
/** Head; the origin is at the base of the neck. */
const hairline = (z) =>
  z < 0 ? lerp(0.112, 0.176, smoothstep(0, -0.062, z)) : lerp(0.112, 0.028, smoothstep(0, 0.066, z));
function headDistance(x, y, z) {
  const ax = Math.abs(x);
  let d = ellipsoidDistance(x, y, z, 0, 0.128, 0.01, 0.074, 0.09, 0.094);
  d = smoothMin(d, ellipsoidDistance(x, y, z, 0, 0.05, -0.026, 0.055, 0.06, 0.06), 0.04);
  d = smoothMin(d, ellipsoidDistance(ax, y, z, 0.04, 0.034, -0.006, 0.023, 0.036, 0.036), 0.035);
  d = smoothMin(d, ellipsoidDistance(ax, y, z, 0.03, 0.05, -0.056, 0.02, 0.024, 0.017), 0.03);
  d = smoothMin(d, ellipsoidDistance(ax, y, z, 0.047, 0.022, -0.02, 0.014, 0.018, 0.026), 0.026);
  d = smoothMin(d, ellipsoidDistance(x, y, z, 0, -0.006, -0.066, 0.02, 0.015, 0.016), 0.026);
  d = smoothMin(d, ellipsoidDistance(ax, y, z, 0.045, 0.074, -0.054, 0.018, 0.013, 0.02), 0.034);
  d = smoothMin(
    d,
    capsuleDistance(ax, y, z, [0.008, 0.112, -0.081], [0.048, 0.115, -0.064], 0.009, 0.007),
    0.018,
  );
  d = Math.max(d, -ellipsoidDistance(ax, y, z, 0.032, 0.094, -0.102, 0.021, 0.014, 0.021) * 1);
  d = smoothMin(d, ellipsoidDistance(ax, y, z, 0.0305, 0.0925, -0.071, 0.0155, 0.0135, 0.0145), 0.007);
  d = smoothMin(d, capsuleDistance(x, y, z, [0, 0.106, -0.085], [0, 0.066, -0.107], 0.0075, 0.0105), 0.014);
  d = smoothMin(d, ellipsoidDistance(ax, y, z, 0.0105, 0.0615, -0.094, 0.0075, 0.007, 0.011), 0.007);
  d = Math.max(d, -(Math.hypot(ax - 0.007, y - 0.0535, z + 0.1) - 0.0042));
  d = smoothMin(
    d,
    capsuleDistance(ax, y, z, [0, 0.0345, -0.0885], [0.021, 0.031, -0.077], 0.0058, 0.003),
    0.009,
  );
  d = smoothMin(
    d,
    capsuleDistance(ax, y, z, [0, 0.0215, -0.0865], [0.019, 0.0265, -0.077], 0.0064, 0.003),
    0.009,
  );
  d +=
    0.0035 *
    Math.exp(-(((y - 0.0283 - ax * 0.02) / 0.0025) ** 2)) *
    smoothstep(0.03, 0.02, ax) *
    (z < -0.05 ? 1 : 0);
  /* lines at the sides of the mouth */
  d +=
    0.0011 *
    Math.exp(-(((ax - 0.026 - (0.06 - y) * 0.28) / 0.004) ** 2)) *
    smoothstep(0.02, 0.032, y) *
    smoothstep(0.072, 0.058, y) *
    (z < -0.04 ? 1 : 0);
  const e = ellipsoidDistance(ax, y + (z - 0.01) * 0.25, z, 0.0755, 0.086, 0.012, 0.009, 0.032, 0.019);
  d = smoothMin(d, Math.max(e, -ellipsoidDistance(ax, y, z, 0.085, 0.088, 0.006, 0.008, 0.018, 0.01)), 0.007);
  d = smoothMin(d, capsuleDistance(x, y, z, [0, 0.02, 0.018], [0, -0.11, 0.034], 0.052, 0.056), 0.03);
  d = smoothMin(d, ellipsoidDistance(x, y, z, 0, -0.012, -0.03, 0.011, 0.013, 0.012), 0.012);
  const h = y - hairline(z);
  if (h > -0.012) {
    const g = smoothstep(-0.01, 0.012, h);
    const an = Math.atan2(x, z + 0.02);
    d -=
      g *
      (0.012 +
        0.004 * smoothstep(0.16, 0.21, y) +
        0.0016 * Math.sin(an * 26 + y * 60 + x * 40) +
        0.0009 * Math.sin(an * 61 + z * 60));
  }
  return d;
}
function handDistance(s) {
  return (x, y, z) => {
    x *= s;
    let d = ellipsoidDistance(x, y, z, 0.002, -0.052, 0, 0.0155, 0.052, 0.04);
    d = smoothMin(d, capsuleDistance(x, y, z, [0, 0.012, 0], [0, -0.03, 0], 0.026, 0.027), 0.02);
    [
      [-0.029, 0.082, 0.0088],
      [-0.0095, 0.096, 0.0092],
      [0.0095, 0.09, 0.0088],
      [0.027, 0.072, 0.0076],
    ].forEach(([q, l, r]) => {
      const a = [0, -0.082, q * 0.95];
      const b = [-0.006, -0.082 - l * 0.52, q * 1.08];
      const c = [-0.024, -0.082 - l, q * 1.06];
      d = smoothMin(
        d,
        Math.min(capsuleDistance(x, y, z, a, b, r * 1.05, r), capsuleDistance(x, y, z, b, c, r, r * 0.78)),
        0.007,
      );
    });
    return smoothMin(
      d,
      Math.min(
        capsuleDistance(x, y, z, [-0.002, -0.022, -0.024], [-0.012, -0.062, -0.05], 0.0135, 0.0105),
        capsuleDistance(x, y, z, [-0.012, -0.062, -0.05], [-0.022, -0.098, -0.057], 0.0105, 0.008),
      ),
      0.014,
    );
  };
}
export const DETAIL = isTouch ? 1.35 : 1;
export const bodyGeometry = sculpt(
  bodyDistance,
  [-0.53, -0.012, -0.2],
  [0.53, 1.53, 0.19],
  0.0125 * DETAIL,
  0,
);
export const headGeometry = sculpt(
  headDistance,
  [-0.1, -0.1, -0.135],
  [0.1, 0.24, 0.125],
  0.0042 * DETAIL,
  1,
);
export const handGeometries = [-1, 1].map((s) =>
  sculpt(handDistance(s), [-0.045, -0.2, -0.08], [0.045, 0.035, 0.05], 0.0048 * DETAIL, 2),
);
function bindBones() {
  const p = bodyGeometry.attributes.position;
  const n = p.count;
  const I = new Uint16Array(n * 4);
  const W = new Float32Array(n * 4);
  /* Bones: 0 torso, 1-3 left leg, 4-6 right leg, 7-8 left arm, 9-10 right arm. */
  for (let i = 0; i < n; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const ax = Math.abs(x);
    const q = x < 0 ? 0 : 1;
    const u = (ax - SHOULDER[0]) * ARM_DIRECTION[0] + (y - SHOULDER[1]) * ARM_DIRECTION[1];
    const v = Math.abs((ax - SHOULDER[0]) * ARM_DIRECTION[1] - (y - SHOULDER[1]) * ARM_DIRECTION[0]);
    let w;
    const b = smoothstep(-0.045, 0.075, u) * smoothstep(0.13, 0.085, v) * (ax > 0.12 ? 1 : 0);
    if (b > 0 && y > 0.8) {
      const e = smoothstep(0.25, 0.345, u);
      w = [
        [0, 1 - b],
        [7 + q * 2, b * (1 - e)],
        [8 + q * 2, b * e],
      ];
    } else if (y < 0.95) {
      const isJacket = y > 0.757;
      const h = isJacket ? smoothstep(0.95, 0.74, y) * 0.62 : smoothstep(0.93, 0.8, y);
      const k = smoothstep(0.51, 0.39, y);
      const f = smoothstep(0.1, 0.07, y);
      const o = isJacket ? smoothstep(-0.09, 0.09, x) : q;
      const L = [[0, 1 - h]];
      if (isJacket) {
        L.push([1, h * (1 - o)], [4, h * o]);
      } else {
        L.push([1 + q * 3, h * (1 - k)], [2 + q * 3, h * k * (1 - f)], [3 + q * 3, h * k * f]);
      }
      w = L;
    } else {
      w = [[0, 1]];
    }
    w.forEach(([a, c], j) => {
      I[i * 4 + j] = a;
      W[i * 4 + j] = c;
    });
  }
  bodyGeometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(I, 4));
  bodyGeometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4));
}
/** Skin and uniform, painted in the shader. */
bindBones();
