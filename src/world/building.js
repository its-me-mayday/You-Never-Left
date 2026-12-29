/** The building in the scene: the same rooms and doors as in the rules, with something to show. */
import * as THREE from 'three';
import { DOOR_PLAN, ROOM_BOUNDS } from '../domain/building.js';
import { materials } from '../render/materials.js';
import { scene } from '../render/renderer.js';

const WALLS = [materials.lobby, materials.changing, materials.showers, materials.pool, materials.concrete];

export const rooms = ROOM_BOUNDS.map((bounds, i) => {
  const g = new THREE.Group();
  scene.add(g);
  return { ...bounds, h: bounds.height, m: WALLS[i], g, obstacles: [] };
});

/** `to` is where the door is going, `o` how far it has opened, both from 0 to 1. */
export const doors = DOOR_PLAN.map(({ axis, at, from, to, rooms: sides }) => ({
  axis,
  c: at,
  a: from,
  b: to,
  r: sides,
  to: 0,
  o: 0,
}));

export const DOOR_HEIGHT = 2.15;
