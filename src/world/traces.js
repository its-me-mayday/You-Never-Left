import * as THREE from 'three';
import { PI, random } from '../core/random.js';
import { scene } from '../render/renderer.js';
import { makeTexture } from '../render/textures.js';
import { addMesh } from './primitives.js';
import { showerHeads } from './showers.js';

/** Wet footprints and drops. */
const footprintTexture = makeTexture(64, 128, (g) => {
  g.fillStyle = '#fff';
  g.beginPath();
  g.ellipse(32, 98, 15, 20, 0, 0, 7);
  g.ellipse(35, 50, 18, 26, 0, 0, 7);
  g.rect(24, 60, 18, 34);
  g.fill();
  [
    [18, 18, 8],
    [31, 12, 6],
    [41, 14, 5],
    [49, 19, 5],
    [55, 26, 4],
  ].forEach((a) => {
    g.beginPath();
    g.arc(...a, 0, 7);
    g.fill();
  });
});
const footprintMaterial = new THREE.MeshPhongMaterial({
  alphaMap: footprintTexture,
  transparent: true,
  color: 0x05090a,
  specular: 0xffffff,
  shininess: 180,
  opacity: 0.75,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
});
const footprints = [];
let nextFootprint = 0;
for (let i = 0; i < 60; i++) {
  const m = addMesh(scene, new THREE.PlaneGeometry(0.13, 0.29), footprintMaterial, 0, -9, 0, false);
  m.rotation.order = 'YXZ';
  footprints.push(m);
}
export function leaveFootprint(x, z, yaw, side) {
  const m = footprints[nextFootprint++ % 60];
  m.position.set(x + Math.cos(yaw) * 0.1 * side, 0.007, z - Math.sin(yaw) * 0.1 * side);
  m.rotation.set(-PI / 2, yaw, 0);
  m.scale.x = side;
  return m;
}
export const drops = new THREE.Points(
  new THREE.BufferGeometry(),
  new THREE.PointsMaterial({
    color: 0xcfe8e0,
    size: 0.022,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  }),
);
{
  const a = new Float32Array(360 * 3);
  for (let i = 0; i < 360; i++) {
    const z = showerHeads[i % 4];
    a.set([-13.4 + (random() - 0.5) * 0.34, random() * 2.2, z + (random() - 0.5) * 0.34], i * 3);
  }
  drops.geometry.setAttribute('position', new THREE.BufferAttribute(a, 3));
  drops.dir = -1;
  drops.on = 0;
  drops.visible = false;
  drops.frustumCulled = false;
  scene.add(drops);
}

export const hideFootprints = () => footprints.forEach((print) => (print.position.y = -9));
