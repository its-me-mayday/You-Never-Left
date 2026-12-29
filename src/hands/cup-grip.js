/** A right hand shaped around a cup, and the cup in it. */
import * as THREE from 'three';
import { DETAIL } from '../actors/anatomy.js';
import { capsuleDistance, ellipsoidDistance, sculpt, smoothMin } from '../actors/sculpt.js';
import { skinMaterial } from '../actors/skin.js';
import { PI } from '../core/random.js';
import { phong } from '../render/materials.js';
import { addSleeve } from '../vending/props.js';
import { addMesh } from '../world/primitives.js';

const CUP = { radius: 0.033, height: 0.082 };
/** Middle of the cup, in front of the palm; its axis is z, with the rim towards the index. */
const CENTRE = [-0.05, -0.072];
const degrees = (n) => (n * PI) / 180;

/** A point beside the cup, at an angle and at a distance from its side. */
const around = (angle, gap, z) => {
  const reach = CUP.radius + gap;
  return [CENTRE[0] + Math.cos(degrees(angle)) * reach, CENTRE[1] + Math.sin(degrees(angle)) * reach, z];
};

/** Offset along the cup, thickness and length of each finger, from the index. */
const FINGERS = [
  [-0.028, 0.0086, 0.96],
  [-0.0095, 0.0092, 1.04],
  [0.009, 0.009, 1],
  [0.0265, 0.0076, 0.84],
];

function distance(x, y, z) {
  let d = ellipsoidDistance(x, y, z, 0.002, -0.046, 0, 0.0165, 0.05, 0.04);
  d = smoothMin(d, capsuleDistance(x, y, z, [0, 0.02, 0], [0, -0.03, 0], 0.026, 0.027), 0.02);
  for (const [q, r, length] of FINGERS) {
    // From the knuckle around the far side, until the tips show on the other one.
    const joints = [-16, -62, -104, -138].map((angle, i) => around(angle * (i ? length : 1), r * 1.16, q));
    const parts = joints
      .slice(1)
      .map((joint, i) =>
        capsuleDistance(x, y, z, joints[i], joint, r * (1.1 - i * 0.08), r * (1.02 - i * 0.1)),
      );
    d = smoothMin(d, Math.min(...parts), 0.006);
  }
  const thumb = [[-0.002, -0.02, -0.022], around(74, 0.015, -0.026), around(128, 0.0115, -0.021)];
  return smoothMin(
    d,
    Math.min(
      capsuleDistance(x, y, z, thumb[0], thumb[1], 0.0145, 0.0118),
      capsuleDistance(x, y, z, thumb[1], thumb[2], 0.0118, 0.0088),
    ),
    0.014,
  );
}

const handGeometry = sculpt(distance, [-0.115, -0.135, -0.06], [0.035, 0.05, 0.055], 0.0042 * DETAIL, 2);

const TEA_FULL = 0.028;
const TEA_LOW = -0.03;

function buildCup() {
  const { radius, height } = CUP;
  const cup = new THREE.Group();
  const red = phong({ color: 0xc8302a, shininess: 95, specular: 0x999999, side: THREE.DoubleSide });
  const steel = phong({ color: 0xc8ccce, shininess: 130, specular: 0xffffff, side: THREE.DoubleSide });
  const wall = (r, h, material, open) =>
    new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, h, 30, 1, open), material);
  cup.add(wall(radius, height, red, true), wall(radius * 0.93, height * 0.98, steel, true));
  const rim = addMesh(
    cup,
    new THREE.TorusGeometry(radius * 0.965, 0.0018, 8, 32),
    steel,
    0,
    height / 2,
    0,
    false,
  );
  rim.rotation.x = PI / 2;
  addMesh(
    cup,
    new THREE.CylinderGeometry(radius * 0.88, radius * 0.88, 0.004, 28),
    red,
    0,
    -height / 2,
    0,
    false,
  );
  const tea = addMesh(
    cup,
    new THREE.CircleGeometry(radius * 0.9, 28),
    phong({ color: 0xd8a83a, emissive: 0x2a1c04, shininess: 150, specular: 0xffffff }),
    0,
    TEA_FULL,
    0,
    false,
  );
  tea.rotation.x = -PI / 2;
  return { cup, tea };
}

/**
 * @returns {{ holder: THREE.Group, setTea: (level: number, tilt: number) => void }} the origin
 *   of `holder` is the middle of the cup, whose axis is z; the rim is towards -z
 */
export function buildCupInHand() {
  const holder = new THREE.Group();
  const hand = new THREE.Group();
  hand.position.set(-CENTRE[0], -CENTRE[1], 0);
  addMesh(hand, handGeometry, skinMaterial(), 0, 0, 0, false);
  addSleeve(hand, 1).rotation.set(0.42, 0, -0.1);
  const { cup, tea } = buildCup();
  cup.rotation.x = -PI / 2;
  holder.add(hand, cup);
  /** Whatever the cup does, what is in it stays level, and there is less and less. */
  const setTea = (level, tilt) => {
    tea.position.y = TEA_LOW + (TEA_FULL - TEA_LOW) * level;
    tea.rotation.x = -PI / 2 - Math.min(tilt, 0.6);
    tea.visible = level > 0.05;
  };
  return { holder, setTea };
}
