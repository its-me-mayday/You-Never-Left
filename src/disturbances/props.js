import * as THREE from 'three';
import { skinMaterial } from '../actors/skin.js';
import { spatial } from '../audio/sounds.js';
import { hiss, tone } from '../audio/synth.js';
import { PI, random } from '../core/random.js';
import { paintedTexture } from '../graphics/print.js';
import { grippingHandGeometry } from '../phone/phone-call.js';
import { scene, vec } from '../render/renderer.js';
import { makeTexture } from '../render/textures.js';
import { addMesh } from '../world/primitives.js';

/** Things that appear in the disturbances. */
const palmTexture = makeTexture(128, 160, (g, W, H) => {
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  g.filter = 'blur(1.5px)';
  g.fillStyle = '#fff';
  g.beginPath();
  g.ellipse(64, 108, 30, 34, 0, 0, 7);
  g.fill();
  g.strokeStyle = '#fff';
  g.lineCap = 'round';
  [
    [42, 84, 28, 30, 15],
    [56, 78, 52, 14, 16],
    [72, 78, 78, 16, 16],
    [86, 86, 100, 34, 14],
    [38, 112, 12, 86, 16],
  ].forEach(([a, b, c, d, w]) => {
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(c, d);
    g.stroke();
  });
  g.globalCompositeOperation = 'destination-out';
});
const palmMaterial = new THREE.MeshBasicMaterial({
  color: 0xcfe0dc,
  alphaMap: palmTexture,
  transparent: true,
  opacity: 0.5,
  depthWrite: false,
  fog: false,
});
/** The first ten are for the disturbances, the others for what the player touches. */
export const FIRST_TOUCHED_PALM = 10;
export const palmPrints = [];
for (let i = 0; i < 20; i++) {
  const m = addMesh(scene, new THREE.PlaneGeometry(0.16, 0.2), palmMaterial, 0, -9, 0, false);
  palmPrints.push(m);
}
export const lockerHand = new THREE.Group();
function buildLockerHand() {
  const m = addMesh(lockerHand, grippingHandGeometry, skinMaterial(), 0, 0, 0);
  m.position.set(-0.042, 0.075, 0);
  lockerHand.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(vec(0, 0, 1), vec(-1, 0, 0), vec(0, -1, 0)),
  );
  lockerHand.position.set(0.398, 1.12, 0.004);
  lockerHand.visible = false;
}
buildLockerHand();
const drainEyeTexture = paintedTexture(256, 256, (g, W) => {
  g.fillStyle = '#050404';
  g.fillRect(0, 0, W, W);
  g.save();
  g.beginPath();
  g.moveTo(20, 128);
  g.quadraticCurveTo(128, 34, 236, 128);
  g.quadraticCurveTo(128, 214, 20, 128);
  g.clip();
  g.fillStyle = '#c8bfae';
  g.fillRect(0, 0, W, W);
  g.fillStyle = '#4a2c14';
  g.beginPath();
  g.arc(128, 124, 46, 0, 7);
  g.fill();
  g.fillStyle = '#020202';
  g.beginPath();
  g.arc(128, 124, 22, 0, 7);
  g.fill();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(142, 108, 9, 0, 7);
  g.fill();
  g.restore();
  g.strokeStyle = '#000a';
  g.lineWidth = 5;
  for (let i = -2; i < 3; i++) {
    g.beginPath();
    g.moveTo(128 + i * 44, 0);
    g.lineTo(128 + i * 44, W);
    g.stroke();
  }
});
export const drainEye = addMesh(
  scene,
  new THREE.CircleGeometry(0.105, 24),
  new THREE.MeshBasicMaterial({
    map: drainEyeTexture,
    fog: false,
  }),
  0,
  -9,
  0,
  false,
);
drainEye.rotation.x = -PI / 2;
const silhouetteTexture = makeTexture(128, 256, (g, W, H) => {
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  g.filter = 'blur(4px)';
  g.fillStyle = '#fff';
  g.beginPath();
  g.ellipse(64, 92, 30, 42, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.ellipse(64, 236, 62, 92, 0, 0, 7);
  g.fill();
});
export const silhouetteMaterial = new THREE.MeshBasicMaterial({
  color: 0x020304,
  alphaMap: silhouetteTexture,
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
  fog: false,
  polygonOffset: true,
  polygonOffsetFactor: -4,
});
export const silhouette = addMesh(
  scene,
  new THREE.PlaneGeometry(0.3, 0.5),
  silhouetteMaterial,
  0,
  -9,
  0,
  false,
);
const splash = new THREE.Points(
  new THREE.BufferGeometry(),
  new THREE.PointsMaterial({
    color: 0xd8f4f0,
    size: 0.045,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    fog: false,
  }),
);
const splashVelocities = [];
splash.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(120 * 3).fill(-9), 3));
splash.frustumCulled = false;
splash.visible = false;
scene.add(splash);
for (let i = 0; i < 120; i++) {
  splashVelocities.push([0, 0, 0]);
}
const ripple = addMesh(
  scene,
  new THREE.RingGeometry(0.9, 1, 40),
  new THREE.MeshBasicMaterial({
    color: 0xe8fffa,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  }),
  0,
  -9,
  0,
  false,
);
ripple.rotation.x = -PI / 2;
const SPLASH_SECONDS = 1.6;
let splashTime = SPLASH_SECONDS;
export function splashAt(x, z, k = 1) {
  splashTime = 0;
  const a = splash.geometry.attributes.position;
  for (let i = 0; i < 120; i++) {
    const t = random() * 6.3;
    const v = random() * 1.6 * k;
    a.setXYZ(i, x, -0.1, z);
    splashVelocities[i] = [Math.cos(t) * v, (2 + random() * 3.4) * k, Math.sin(t) * v];
  }
  ripple.position.set(x, -0.12, z);
  const s = spatial(x, z);
  tone(120, 38, 0.5, 0.9 * s.v * k, 'sine', s.pan, 1);
  hiss(900, 0.6, 0.9, 0.8 * s.v * k, s.pan, 1, 0.02, 0.03, 300);
}

/** Rings on the water, without a splash. */
export function rippleAt(x, z) {
  ripple.position.set(x, -0.12, z);
  splashTime = 0;
  for (const velocity of splashVelocities) velocity[1] = -9;
}

export function animateSplash(dt) {
  if (splashTime >= SPLASH_SECONDS) {
    splash.visible = false;
    ripple.position.y = -9;
    return;
  }
  splashTime += dt;
  splash.visible = splashVelocities[0][1] > -8;
  const position = splash.geometry.attributes.position;
  splashVelocities.forEach((velocity, i) => {
    velocity[1] -= 9.8 * dt;
    position.setXYZ(
      i,
      position.getX(i) + velocity[0] * dt,
      Math.max(-0.6, position.getY(i) + velocity[1] * dt),
      position.getZ(i) + velocity[2] * dt,
    );
  });
  position.needsUpdate = true;
  ripple.scale.setScalar(0.2 + splashTime * 2.2);
  ripple.material.opacity = 0.5 * (1 - splashTime / SPLASH_SECONDS);
}
