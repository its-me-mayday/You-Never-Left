import * as THREE from 'three';
import { isTouch } from '../core/dom.js';
import { scene } from './renderer.js';

export const keyLight = new THREE.SpotLight(0xffffff, 0, 30, 0.85, 0.45, 1);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
keyLight.shadow.camera.near = 0.4;
keyLight.shadow.bias = -0.0012;
keyLight.shadow.radius = 3;
scene.add(keyLight, keyLight.target);
export const torch = new THREE.SpotLight(0xfff0d8, 0, 16, 0.46, 0.7, 1.2);
torch.castShadow = true;
torch.shadow.mapSize.set(isTouch ? 512 : 1024, isTouch ? 512 : 1024);
torch.shadow.camera.near = 0.35;
torch.shadow.bias = -0.002;
scene.add(torch, torch.target);
export const hemisphereLight = new THREE.HemisphereLight(0xffffff, 0x222222, 0.3);
scene.add(hemisphereLight);
export const roomLights = [0, 1, 2].map(() => {
  const l = new THREE.PointLight(0xffffff, 0, 12, 1.4);
  scene.add(l);
  return l;
});
