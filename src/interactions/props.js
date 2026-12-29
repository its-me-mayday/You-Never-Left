/** Things that come out of what the player touches. All of them are hidden until needed. */
import * as THREE from 'three';
import { skinMaterial } from '../actors/skin.js';
import { PI } from '../core/random.js';
import { drainEye } from '../disturbances/props.js';
import { seededRandom } from '../domain/rng.js';
import { FONT_SIGN, drawText, paintedTexture } from '../graphics/print.js';
import { grippingHandGeometry } from '../phone/phone-call.js';
import { phong } from '../render/materials.js';
import { scene } from '../render/renderer.js';
import { addSleeve, hairLock } from '../vending/props.js';
import { addMesh } from '../world/primitives.js';

const hidden = (object) => {
  object.visible = false;
  scene.add(object);
  return object;
};

/** An eye that can open anywhere. */
export const eye = hidden(new THREE.Mesh(drainEye.geometry, drainEye.material));

/** Arms in a caretaker's sleeve; the fingers point down along -y, and the palm looks to -x. */
export const arms = [0, 1].map(() => {
  const arm = new THREE.Group();
  addMesh(arm, grippingHandGeometry, skinMaterial(), 0, 0, 0, false);
  addSleeve(arm, -1);
  return hidden(arm);
});

const sheetTexture = paintedTexture(256, 340, (g, W, H) => {
  g.fillStyle = '#f4eedc';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#c8301c';
  g.fillRect(0, 0, W, H * 0.17);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  drawText(g, '28', W / 2, H * 0.6, 230, W * 0.9, FONT_SIGN);
});
const sheetMaterial = phong({ map: sheetTexture, side: THREE.DoubleSide, shininess: 4 });
export const sheets = Array.from({ length: 14 }, () =>
  hidden(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.265), sheetMaterial)),
);

const brass = phong({ color: 0xe8c860, emissive: 0x3a2c08, shininess: 140, specular: 0xffffff });
export const coins = Array.from({ length: 7 }, () =>
  hidden(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.005, 18), brass)),
);

export const ink = phong({ color: 0x0c0304, shininess: 160, specular: 0x886666 });
/** What comes out of the tap, and what it leaves. */
export const stream = hidden(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 1, 10), ink));
export const stain = hidden(new THREE.Mesh(new THREE.CircleGeometry(1, 32), ink));
stain.rotation.x = -PI / 2;

export const hair = hidden(hairLock.clone());
hair.visible = false;
hair.rotation.x = PI;

export const blood = phong({ color: 0x6a0c0a, emissive: 0x2a0303, shininess: 160, specular: 0x996666 });
/** Lines that run down a wall; the top stays where it is. */
export const streaks = Array.from({ length: 7 }, () => {
  const geometry = new THREE.PlaneGeometry(0.02, 1);
  geometry.translate(0, -0.5, 0);
  return hidden(new THREE.Mesh(geometry, blood));
});

const SPARKS = 26;
const SPARK_SECONDS = 0.5;
const noise = seededRandom(41);
const velocities = Array.from({ length: SPARKS }, () => [
  (noise() - 0.5) * 2.4,
  noise() * 2.2,
  noise() * 1.6,
]);
const sparks = hidden(
  new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.PointsMaterial({
      color: 0xffc060,
      size: 0.007,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  ),
);
sparks.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
sparks.frustumCulled = false;
let sparkTime = SPARK_SECONDS;

/** Sparks fly away from the wall that `place` is on. */
export function throwSparks(place) {
  sparkTime = 0;
  place.updateWorldMatrix(true, false);
  place.matrixWorld.decompose(sparks.position, sparks.quaternion, sparks.scale);
}

export function animateSparks(dt) {
  sparkTime += dt;
  sparks.visible = sparkTime < SPARK_SECONDS;
  if (!sparks.visible) return;
  const position = sparks.geometry.attributes.position;
  velocities.forEach(([x, y, z], i) =>
    position.setXYZ(i, x * sparkTime, y * sparkTime - 4.9 * sparkTime ** 2, 0.06 + z * sparkTime),
  );
  position.needsUpdate = true;
  sparks.material.opacity = 1 - sparkTime / SPARK_SECONDS;
}

/** Points an arm: `along` is where it comes from, `palm` where the palm looks. */
export function aimArm(arm, along, palm) {
  const y = along.clone().normalize();
  const x = palm.clone().negate();
  x.addScaledVector(y, -x.dot(y)).normalize();
  arm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
}
