import * as THREE from 'three';

export function makeTexture(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  f(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.g = g;
  return t;
}
export const causticUniforms = {
  t: {
    value: 0,
  },
  c: {
    value: new THREE.Color(0x3fd8d0),
  },
  k: {
    value: 0,
  },
};
