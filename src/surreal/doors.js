/**
 * A door that has moved. Where it was there is only wall; the one that has appeared somewhere
 * else opens like the real one, and leads where the real one led.
 */
import * as THREE from 'three';
import { creak, slam, spatial } from '../audio/sounds.js';
import { PI } from '../core/random.js';
import { game, player } from '../core/state.js';
import { DOOR_PLAN, ROOM, acrossDoor, doorCentre } from '../domain/building.js';
import { DRAINED_ROUND } from '../domain/rounds.js';
import { canSee, distanceTo } from '../game/situation.js';
import { materials } from '../render/materials.js';
import { scene } from '../render/renderer.js';
import { DOOR_HEIGHT, doors, rooms } from '../world/building.js';
import { addMesh, addPlane } from '../world/primitives.js';

/** Where the way out of each room can turn up: [x, z, turn]. */
const OTHER_PLACE = {
  [ROOM.CHANGING]: [-12.6, 6.87, PI],
  [ROOM.SHOWERS]: [-9.5, -8.87, 0],
  [ROOM.POOL]: [2.9, -0.13, PI],
  [ROOM.PUMPS]: [13.87, 2.7, -PI / 2],
};
const WIDTH = 1.2;
const WALL = 0.121;
const OUT_OF_SIGHT = 0.5;
const THROUGH = 0.62;

/** Index of the door that has moved, or -1. */
let moved = -1;

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const model = new THREE.Group();
const leaf = new THREE.Group();
function buildModel() {
  for (const x of [-WIDTH / 2, WIDTH / 2]) {
    addMesh(model, box(0.07, DOOR_HEIGHT, 0.08), materials.metal, x, DOOR_HEIGHT / 2, 0.03);
  }
  addMesh(model, box(WIDTH + 0.1, 0.08, 0.08), materials.metal, 0, DOOR_HEIGHT + 0.03, 0.03);
  const nothing = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });
  addMesh(model, new THREE.PlaneGeometry(WIDTH, DOOR_HEIGHT), nothing, 0, DOOR_HEIGHT / 2, 0.006, false);
  leaf.position.set(-WIDTH / 2 + 0.02, 0, 0.05);
  addMesh(
    leaf,
    box(WIDTH - 0.04, DOOR_HEIGHT - 0.02, 0.05),
    materials.teal,
    WIDTH / 2 - 0.02,
    DOOR_HEIGHT / 2,
    0,
  );
  addMesh(leaf, box(0.4, 0.6, 0.058), materials.metal, WIDTH / 2, 1.55, 0);
  addMesh(leaf, box(0.32, 0.52, 0.064), materials.dark, WIDTH / 2, 1.55, 0, false);
  addMesh(leaf, box(WIDTH - 0.1, 0.26, 0.056), materials.metal, WIDTH / 2 - 0.02, 0.16, 0, false);
  addMesh(leaf, box(0.14, 0.03, 0.14), materials.pipe, WIDTH - 0.16, 1.02, 0);
  model.add(leaf);
  model.visible = false;
  scene.add(model);
}
buildModel();

/** New wall over each way out, on the side of the room. */
const patches = DOOR_PLAN.map((plan, index) => {
  if (!index) return null;
  const [x, z] = doorCentre(plan);
  const room = rooms[index];
  const side = Math.sign(acrossDoor(plan, (room.x0 + room.x1) / 2, (room.z0 + room.z1) / 2));
  const isAlongX = plan.axis === 'x';
  const patch = addPlane(
    room.g,
    WIDTH + 0.36,
    DOOR_HEIGHT + 0.14,
    room.m,
    x + (isAlongX ? side * WALL : 0),
    DOOR_HEIGHT / 2 + 0.05,
    z + (isAlongX ? 0 : side * WALL),
    0,
    isAlongX ? (side * PI) / 2 : side > 0 ? 0 : PI,
  );
  patch.visible = false;
  return patch;
});

export const isDoorMoved = (index) => index === moved;

/** Where the way out of this room is right now, for whoever looks for it. */
export function movedDoorPlace() {
  if (moved < 0) return null;
  const [x, z, turn] = OTHER_PLACE[moved];
  return { x, z, turn, isOpen: doors[moved].o > 0.6 };
}

export function moveDoor() {
  const index = player.room;
  const isWayOutNeeded = game.lightsDone + 1 === index && !doors[index].to;
  const isCutScene = index === ROOM.POOL && game.round === DRAINED_ROUND;
  if (moved >= 0 || !index || !isWayOutNeeded || isCutScene) return false;
  const [x, z, turn] = OTHER_PLACE[index];
  const [oldX, oldZ] = doorCentre(DOOR_PLAN[index]);
  const isSeen = canSee(x, 1.2, z, OUT_OF_SIGHT) || canSee(oldX, 1.2, oldZ, OUT_OF_SIGHT);
  if (isSeen || distanceTo(x, z) < 1.2 || distanceTo(oldX, oldZ) < 1.2) return false;
  moved = index;
  model.position.set(x, 0, z);
  model.rotation.y = turn;
  model.visible = patches[index].visible = true;
  doors[index].g.visible = false;
  const ear = spatial(x, z);
  creak(ear.pan);
  slam(0.4 * ear.v, ear.pan);
  return true;
}

export function returnDoor() {
  if (moved < 0) return;
  patches[moved].visible = model.visible = false;
  doors[moved].g.visible = true;
  moved = -1;
}

export function animateMovedDoor() {
  if (moved >= 0) leaf.rotation.y = -doors[moved].o * 1.7;
}

/**
 * Whether the player is walking through the moved door.
 * @returns {{ room: number, x: number, z: number, yaw: number } | null} where that leads
 */
export function throughMovedDoor() {
  const place = movedDoorPlace();
  if (!place?.isOpen || distanceTo(place.x, place.z) > THROUGH) return null;
  const plan = DOOR_PLAN[moved];
  const [x, z] = doorCentre(plan);
  const from = rooms[moved];
  const way = -Math.sign(acrossDoor(plan, (from.x0 + from.x1) / 2, (from.z0 + from.z1) / 2));
  const isAlongX = plan.axis === 'x';
  return {
    room: plan.rooms.find((room) => room !== moved),
    x: x + (isAlongX ? way * 0.9 : 0),
    z: z + (isAlongX ? 0 : way * 0.9),
    yaw: isAlongX ? (-way * PI) / 2 : way > 0 ? PI : 0,
  };
}
