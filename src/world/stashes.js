/** Things that can be opened or moved, with or without something behind them. */
import * as THREE from 'three';
import { PI } from '../core/random.js';
import { HIDING_PLACES } from '../domain/hiding-places.js';
import { Weighted } from '../domain/math.js';
import { roundedBox } from '../graphics/print.js';
import { materials, phong } from '../render/materials.js';
import { rooms } from './building.js';
import { lockers } from './changing-room.js';
import { addMesh } from './primitives.js';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const enamel = phong({ color: 0xa8a494, shininess: 40, specular: 0x555555 });
const linen = phong({ color: 0xd8d2c0, shininess: 3 });
const stripe = phong({ color: 0x1f6f86, shininess: 3 });

const AJAR = -0.13;
const WIDE_OPEN = -1.9;

/** The lockers that are not shut properly. */
function lockerStash({ index }) {
  const locker = lockers[index];
  return {
    open: () => (locker.to = WIDE_OPEN * locker.face),
    reset: () => (locker.to = locker.rotation.y = AJAR * locker.face),
    isOpen: () => Math.abs(locker.rotation.y) > 1,
    isTouched: () => Math.abs(locker.to) > 1,
    animate() {},
  };
}

/** The others move from 0 to 1 with `pose`. */
function movingStash(pose, speed) {
  let to = 0;
  const weighted = new Weighted();
  return {
    open: () => (to = 1),
    reset() {
      to = 0;
      pose(weighted.jumpTo(0));
    },
    isOpen: () => weighted.value > 0.7,
    isTouched: () => to === 1,
    animate(dt) {
      if (Math.abs(to - weighted.value) < 0.0005) return;
      pose(weighted.follow(to, 1.7 / speed, dt));
    },
  };
}

function placeModel({ room, at: [x, , z], turn = 0 }, y) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = turn;
  rooms[room].g.add(g);
  return g;
}

function chest(place) {
  const g = placeModel(place, 0);
  const side = (w, h, d, x, y, z) => addMesh(g, box(w, h, d), materials.wood, x, y, z);
  side(0.5, 0.03, 0.38, 0, 0.17, 0);
  side(0.5, 0.36, 0.02, 0, 0.18, 0.18);
  side(0.5, 0.36, 0.02, 0, 0.18, -0.18);
  side(0.02, 0.36, 0.38, 0.24, 0.18, 0);
  side(0.02, 0.36, 0.38, -0.24, 0.18, 0);
  for (const x of [-0.19, 0.19]) addMesh(g, box(0.03, 0.34, 0.008), materials.rust, x, 0.18, 0.194);
  const lid = new THREE.Group();
  lid.position.set(0, 0.365, -0.19);
  addMesh(lid, box(0.53, 0.03, 0.41), materials.wood, 0, 0.015, 0.2);
  addMesh(lid, box(0.07, 0.05, 0.012), materials.chrome, 0, -0.005, 0.41);
  g.add(lid);
  const { at, room } = place;
  rooms[room].obstacles.push([at[0] - 0.25, at[2] - 0.25, at[0] + 0.25, at[2] + 0.25]);
  return movingStash((k) => (lid.rotation.x = -1.95 * k), 5);
}

function cabinet(place) {
  const g = placeModel({ ...place, at: place.base }, place.base[1]);
  const wall = (w, h, d, x, y, z) => addMesh(g, box(w, h, d), enamel, x, y, z);
  wall(0.4, 0.46, 0.01, 0, 0, 0.005);
  wall(0.4, 0.012, 0.15, 0, 0.225, 0.075);
  wall(0.4, 0.012, 0.15, 0, -0.225, 0.075);
  wall(0.012, 0.46, 0.15, 0.195, 0, 0.075);
  wall(0.012, 0.46, 0.15, -0.195, 0, 0.075);
  const door = new THREE.Group();
  door.position.set(-0.2, 0, 0.152);
  addMesh(door, roundedBox(0.4, 0.46, 0.016, 0.015, 0.004), enamel, 0.2, 0, 0);
  // A cross, painted green as it is on Italian first aid boxes.
  addMesh(door, box(0.15, 0.05, 0.004), materials.green, 0.2, 0.03, 0.02, false);
  addMesh(door, box(0.05, 0.15, 0.004), materials.green, 0.2, 0.03, 0.02, false);
  addMesh(door, box(0.014, 0.06, 0.02), materials.chrome, 0.37, 0, 0.016, false);
  g.add(door);
  return movingStash((k) => (door.rotation.y = -2.1 * k), 5);
}

function drain(place) {
  const g = placeModel(place, place.at[1] - 0.01);
  const flat = (geometry, material, y, parent = g) => {
    const mesh = addMesh(parent, geometry, material, 0, y, 0, false);
    mesh.rotation.x = -PI / 2;
    return mesh;
  };
  flat(new THREE.CircleGeometry(0.17, 28), materials.black, 0.004);
  flat(new THREE.RingGeometry(0.165, 0.19, 28), materials.metal, 0.007);
  const grate = new THREE.Group();
  g.add(grate);
  flat(new THREE.TorusGeometry(0.16, 0.011, 8, 28), materials.chrome, 0.034, grate);
  for (let i = -4; i <= 4; i++) {
    const length = 2 * Math.sqrt(0.16 ** 2 - (i * 0.034) ** 2);
    addMesh(grate, box(0.013, 0.012, length), materials.metal, i * 0.034, 0.034, 0, false);
  }
  return movingStash((k) => {
    grate.position.set(0.3 * k, 0.05 * Math.sin(k * PI), 0.1 * k);
    grate.rotation.y = 0.9 * k;
  }, 4);
}

const TOWEL = { width: 0.42, depth: 0.32 };

/** A folded towel that gets pushed to one side. */
function towel(place) {
  const g = placeModel(place, place.at[1] - 0.01);
  const pile = new THREE.Group();
  g.add(pile);
  for (const [y, inset] of [
    [0.03, 0],
    [0.055, 0.012],
  ]) {
    addMesh(pile, box(TOWEL.width - inset, 0.022, TOWEL.depth - inset), linen, 0, y, 0);
  }
  addMesh(pile, box(0.05, 0.004, TOWEL.depth - 0.012), stripe, 0.12, 0.067, 0, false);
  return movingStash((k) => {
    pile.scale.set(1 - 0.72 * k, 1 + 1.1 * k, 1);
    pile.position.x = (TOWEL.width / 2) * 0.85 * k;
    pile.rotation.y = 0.25 * k;
  }, 6);
}

const BUILDERS = { locker: lockerStash, chest, cabinet, drain, towel };

/** One for each hiding place, in the same order. */
export const stashes = HIDING_PLACES.map((place) => BUILDERS[place.kind](place));
export const resetStashes = () => stashes.forEach((stash) => stash.reset());
export const animateStashes = (dt) => stashes.forEach((stash) => stash.animate(dt));
