import * as THREE from 'three';
import { PI } from '../core/random.js';
import { WALL_INSET } from '../domain/building.js';
import { materials } from '../render/materials.js';
import { makeTexture } from '../render/textures.js';
import { DOOR_HEIGHT, doors, rooms } from './building.js';
import { addMesh, addPlane } from './primitives.js';

/** Soft shadow in the corners. */
const contactTexture = makeTexture(4, 64, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#000');
  q.addColorStop(0.55, '#2c2c2c');
  q.addColorStop(1, '#a8a8a8');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
});
const contactMaterial = new THREE.MeshBasicMaterial({
  color: 0,
  transparent: true,
  alphaMap: contactTexture,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  fog: false,
});
function addContactShadows(g, x0, x1, z0, z1, h) {
  const S = (w, d, x, y, z, rx, ry, rz) => {
    const m = addMesh(g, new THREE.PlaneGeometry(w, d), contactMaterial, x, y, z, false);
    m.rotation.set(rx, ry, rz, 'YXZ');
  };
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const W = x1 - x0;
  const D = z1 - z0;
  const e = 0.004;
  const k = 0.55;
  for (const [y, s] of [
    [e, -1],
    [h - e, 1],
  ]) {
    S(W, k, cx, y, z0 + k / 2, (s * PI) / 2, s < 0 ? PI : 0, 0);
    S(W, k, cx, y, z1 - k / 2, (s * PI) / 2, s < 0 ? 0 : PI, 0);
    S(D, k, x0 + k / 2, y, cz, (s * PI) / 2, s < 0 ? -PI / 2 : PI / 2, 0);
    S(D, k, x1 - k / 2, y, cz, (s * PI) / 2, s < 0 ? PI / 2 : -PI / 2, 0);
  }
  for (const [x, z, ry] of [
    [x0 + e, cz, PI / 2],
    [x1 - e, cz, -PI / 2],
  ]) {
    const m = addMesh(g, new THREE.PlaneGeometry(D, k), contactMaterial, x, h - k / 2, z, false);
    m.rotation.set(0, ry, 0);
    m.rotateZ(PI);
  }
  for (const [z, ry] of [
    [z0 + e, 0],
    [z1 - e, PI],
  ]) {
    const m = addMesh(g, new THREE.PlaneGeometry(W, k), contactMaterial, cx, h - k / 2, z, false);
    m.rotation.set(0, ry, 0);
    m.rotateZ(PI);
  }
}
export const buildShell = () =>
  rooms.forEach((r, ri) => {
    const X0 = r.x0 + WALL_INSET;
    const X1 = r.x1 - WALL_INSET;
    const Z0 = r.z0 + WALL_INSET;
    const Z1 = r.z1 - WALL_INSET;
    const big = ri === 3;
    const run = (ax, c, a, b, ry) => {
      const ds = doors.filter((d) => d.axis === ax && d.r.includes(ri) && Math.abs(d.c - c) < 0.2);
      let p = a;
      const YB = [1.55, 1.4, 2.1, 2.4, 1.5][ri];
      const put = (u, v, y0, y1) => {
        if (v - u < 0.01 || y1 - y0 < 0.01) {
          return;
        }
        if (y0 < YB && y1 > YB) {
          put(u, v, y0, YB);
          put(u, v, YB, y1);
          return;
        }
        const isUpper = y0 >= YB - 0.001;
        if (y0 === YB) {
          const q =
            ax === 'x' ? (c < (r.x0 + r.x1) / 2 ? 0.012 : -0.012) : c < (r.z0 + r.z1) / 2 ? 0.012 : -0.012;
          const tm = [materials.green, materials.teal, materials.blue, materials.blue, materials.yellow][ri];
          if (ax === 'x')
            addMesh(r.g, new THREE.BoxGeometry(0.03, 0.07, v - u), tm, c + q, YB, (u + v) / 2, false);
          else addMesh(r.g, new THREE.BoxGeometry(v - u, 0.07, 0.03), tm, (u + v) / 2, YB, c + q, false);
        }
        if (y0 === 0) {
          const q =
            ax === 'x' ? (c < (r.x0 + r.x1) / 2 ? 0.015 : -0.015) : c < (r.z0 + r.z1) / 2 ? 0.015 : -0.015;
          if (ax === 'x') {
            addMesh(
              r.g,
              new THREE.BoxGeometry(0.03, 0.1, v - u),
              materials.dark,
              c + q,
              0.05,
              (u + v) / 2,
              false,
            );
          } else {
            addMesh(
              r.g,
              new THREE.BoxGeometry(v - u, 0.1, 0.03),
              materials.dark,
              (u + v) / 2,
              0.05,
              c + q,
              false,
            );
          }
        }
        const m0 = ri === 4 && !isUpper ? materials.concreteLower : isUpper ? r.m.upper : r.m;
        if (ax === 'x') {
          addPlane(r.g, v - u, y1 - y0, m0, c, (y0 + y1) / 2, (u + v) / 2, 0, ry, u);
        } else {
          addPlane(r.g, v - u, y1 - y0, m0, (u + v) / 2, (y0 + y1) / 2, c, 0, ry, u);
        }
      };
      for (const d of ds) {
        put(p, d.a, 0, r.h);
        put(d.a, d.b, DOOR_HEIGHT, r.h);
        p = d.b;
      }
      put(p, b, 0, r.h);
    };
    run('x', X0, Z0, Z1, PI / 2);
    run('x', X1, Z0, Z1, -PI / 2);
    run('z', Z0, X0, X1, 0);
    run('z', Z1, X0, X1, PI);
    addPlane(
      r.g,
      X1 - X0,
      Z1 - Z0,
      big ? materials.poolCeiling : materials.ceiling,
      (X0 + X1) / 2,
      r.h,
      (Z0 + Z1) / 2,
      PI / 2,
      0,
    );
    const fl = (a, b, c, d) =>
      addPlane(
        r.g,
        b - a,
        d - c,
        big
          ? materials.poolFloor
          : ri === 4
            ? materials.concrete
            : ri === 2
              ? materials.showersFloor
              : materials.floor,
        (a + b) / 2,
        0,
        (c + d) / 2,
        -PI / 2,
        0,
      );
    addContactShadows(r.g, X0, X1, Z0, Z1, r.h);
    if (!big) {
      fl(X0, X1, Z0, Z1);
    } else {
      fl(X0, -4, Z0, Z1);
      fl(10, X1, Z0, Z1);
      fl(-4, 10, Z0, -14);
      fl(-4, 10, -4, Z1);
    }
  });
