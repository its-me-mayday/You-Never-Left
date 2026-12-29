import * as THREE from 'three';
import { makeTexture } from '../render/textures.js';
import { addMesh } from '../world/primitives.js';

const dropShadowTexture = makeTexture(64, 64, (g, w) => {
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, w);
  g.filter = 'blur(5px)';
  g.fillStyle = '#bbb';
  g.fillRect(12, 12, 40, 40);
});
const dropShadowMaterial = new THREE.MeshBasicMaterial({
  color: 0,
  transparent: true,
  alphaMap: dropShadowTexture,
  depthWrite: false,
  fog: false,
});
export const addDropShadow = (g, w, h, dy = -0.02, z = 0.001) =>
  addMesh(g, new THREE.PlaneGeometry(w * 1.55, h * 1.55), dropShadowMaterial, 0.008, dy, z, false);
