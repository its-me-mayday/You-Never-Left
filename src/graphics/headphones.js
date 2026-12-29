/** Light headphones of the eighties: a steel band and two orange foam pads. */
import * as THREE from 'three';
import { PI } from '../core/random.js';
import { materials, phong } from '../render/materials.js';
import { addMesh } from '../world/primitives.js';

const foam = phong({ color: 0xf0641e, shininess: 2, specular: 0x111111 });
const steel = phong({ color: 0xc4c8cc, shininess: 130, specular: 0xffffff });

const HALF_WIDTH = 0.098;
const BAND_HEIGHT = 0.165;

/** The origin is between the ears; `open` spreads the pads apart. */
export function buildHeadphones() {
  const headphones = new THREE.Group();
  const points = Array.from({ length: 25 }, (_, i) => {
    const angle = (i / 24) * PI;
    return new THREE.Vector3(Math.cos(angle) * HALF_WIDTH, 0.03 + Math.sin(angle) * BAND_HEIGHT, 0);
  });
  const band = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 40, 0.0045, 6);
  addMesh(headphones, band, steel, 0, 0, 0, false).scale.z = 2;
  const pads = [-1, 1].map((side) => {
    const pad = new THREE.Group();
    pad.position.x = side * HALF_WIDTH;
    const disc = (radius, depth, material, x) => {
      const mesh = addMesh(
        pad,
        new THREE.CylinderGeometry(radius, radius, depth, 26),
        material,
        x * side,
        0,
        0,
        false,
      );
      mesh.rotation.z = PI / 2;
    };
    const cushion = addMesh(pad, new THREE.SphereGeometry(0.041, 22, 16), foam, -0.004 * side, 0, 0, false);
    cushion.scale.x = 0.42;
    disc(0.034, 0.01, materials.black, 0.012);
    disc(0.012, 0.004, steel, 0.018);
    addMesh(pad, new THREE.BoxGeometry(0.006, 0.06, 0.01), materials.black, 0.006 * side, 0.032, 0, false);
    headphones.add(pad);
    return pad;
  });
  const setOpen = (open) =>
    pads.forEach((pad, i) => {
      const side = i ? 1 : -1;
      pad.position.x = side * (HALF_WIDTH + open * 0.03);
      pad.rotation.z = side * open * 0.35;
    });
  return { headphones, setOpen };
}
