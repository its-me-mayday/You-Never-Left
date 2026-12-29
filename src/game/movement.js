/** Walking: collisions, steps, doors, and the recording that the double will replay. */
import { slam, step } from '../audio/sounds.js';
import { random } from '../core/random.js';
import { after, game, input, isMode, player } from '../core/state.js';
import { DOOR_PLAN, ROOM, acrossDoor, floorHeight, isWalkable, roomAt, slide } from '../domain/building.js';
import { hypot, lerp } from '../domain/math.js';
import { followVelocity, walkVelocity } from '../domain/movement.js';
import { LAST_ROOM } from '../domain/room-rules.js';
import { DRAINED_ROUND } from '../domain/rounds.js';
import { isDoorMoved, returnDoor, throughMovedDoor } from '../surreal/doors.js';
import { fadeToBlack } from '../ui/messages.js';
import { doors, rooms } from '../world/building.js';
import { setDoor, shutDoor } from '../world/controls.js';
import { enterRoom } from './rounds.js';

/** Keys held down, by `KeyboardEvent.code`. */
export const keys = {};

const STEP_LENGTH = 0.78;
/** How far past a door the player must be before the room changes, and before it closes. */
const CROSSED = 0.25;
const WELL_PAST = 1.25;

export const canStandAt = (x, z) =>
  isWalkable(x, z, {
    isDoorOpen: (index) => doors[index].to > 0.5 && !isDoorMoved(index),
    obstacles: rooms[player.room].obstacles,
    drained: game.round === DRAINED_ROUND,
  });

const pressed = (...codes) => (codes.some((code) => keys[code]) ? 1 : 0);

const wantedMove = () => ({
  x: input.moveX + pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft'),
  z: input.moveY + pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp'),
  isRunning: Boolean(pressed('ShiftLeft', 'ShiftRight')),
  isStick: input.stickId !== null,
});

/** @returns {number} metres walked */
export function walk(dt, canMove) {
  const [fromX, fromZ] = [player.x, player.z];
  if (!canMove) player.velocity = [0, 0];
  else {
    const wish = game.isPinned ? { x: 0, z: 0, isRunning: false, isStick: false } : wantedMove();
    const wanted = walkVelocity(wish, { yaw: player.yaw, round: game.round });
    player.velocity = followVelocity(player.velocity, wanted, dt);
    const [vx, vz] = player.velocity;
    [player.x, player.z] = slide(player.x, player.z, vx * dt, vz * dt, canStandAt);
    player.y = lerp(player.y, floorHeight(player.x, player.z), Math.min(1, dt * 12));
  }
  const moved = hypot(player.x - fromX, player.z - fromZ);
  player.speed = lerp(player.speed, moved / dt, Math.min(1, dt * 10));
  player.bob += moved * 4.3;
  soundSteps(moved);
  return moved;
}

function soundSteps(moved) {
  game.stepDistance += moved;
  if (game.stepDistance > STEP_LENGTH) {
    game.stepDistance = 0;
    step(0.34, 0);
    game.echoSteps = game.round >= 2 ? 2 : 0;
  }
  // From the second round, the steps go on for a moment after the player has stopped.
  if (moved < 0.001 && game.echoSteps && player.speed < 0.15) {
    for (let i = 0; i < game.echoSteps; i++) {
      step(0.26 - 0.05 * i, (random() - 0.5) * 1.2, game.round > 2, 0.35 + i * 0.55);
    }
    game.echoSteps = 0;
  }
}

export function crossDoors() {
  const way = throughMovedDoor();
  if (way) {
    crossMovedDoor(way);
    return;
  }
  const room = roomAt(player.x, player.z, player.room);
  if (room !== player.room) {
    const index = DOOR_PLAN.findIndex(
      ({ rooms: sides }) => sides.includes(room) && sides.includes(player.room),
    );
    if (index < 0 || Math.abs(acrossDoor(DOOR_PLAN[index], player.x, player.z)) > CROSSED) {
      player.lastDoor = index;
      enterRoom(room);
    }
  }
  closeDoorBehind();
}

/** On the other side one comes out of the door that has always been there. */
function crossMovedDoor({ room, x, z, yaw }) {
  shutDoor(player.room);
  returnDoor();
  Object.assign(player, { x, z, yaw, y: 0, lastDoor: -1 });
  game.trail = [];
  fadeToBlack(1);
  slam(0.7);
  enterRoom(room);
  // Only now: a new room drops whatever was still to happen. One that starts over fades in by itself.
  if (isMode('play')) after(0.12, () => fadeToBlack(0, 500));
}

/** Once a room has begun there is no way back until the round is over. */
function closeDoorBehind() {
  if (player.lastDoor < 0) return;
  const hasMovedOn =
    player.room === game.lightsDone + 1 || (player.room === ROOM.LOBBY && game.lightsDone === LAST_ROOM);
  const distance = Math.abs(acrossDoor(DOOR_PLAN[player.lastDoor], player.x, player.z));
  if (!hasMovedOn || distance <= WELL_PAST || !doors[player.lastDoor].to) return;
  setDoor(player.lastDoor, 0, game.round > 1);
  player.lastDoor = -1;
}

export function remember(dt, moved, isWatchingSomeone) {
  const { x, z, yaw, room } = player;
  if (game.phase !== 'booth') game.recorder.record(dt, player);
  game.habits.observe(dt, { time: game.time, x, z, yaw, room, moved, isWatchingSomeone });
}
