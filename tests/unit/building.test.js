import { describe, expect, it } from 'vitest';
import * as b from '../../src/domain/building.js';
import { gazeAlignment, isLookingAt } from '../../src/domain/gaze.js';
import { walkVelocity } from '../../src/domain/movement.js';
import { arrivalTrack, indexBeforeEnd, lastVisit, Recorder, returnTrack } from '../../src/domain/replay.js';
import { stepStalker } from '../../src/domain/stalkers.js';

const { ROOM } = b;
const world = (changes = {}) => ({ isDoorOpen: () => true, obstacles: [], drained: false, ...changes });

describe('rooms and doors', () => {
  it('knows which room a point is in', () => {
    expect(b.roomAt(0, 3)).toBe(ROOM.LOBBY);
    expect(b.roomAt(0, -9)).toBe(ROOM.POOL);
    expect(b.roomAt(100, 100, ROOM.PUMPS)).toBe(ROOM.PUMPS);
  });

  it.each(b.DOOR_PLAN.map((door, i) => [i, door]))('door %i joins its two rooms', (_, door) => {
    const [x, z] = b.doorCentre(door);
    const [dx, dz] = door.axis === 'x' ? [0.5, 0] : [0, 0.5];
    expect([b.roomAt(x - dx, z - dz), b.roomAt(x + dx, z + dz)].toSorted()).toEqual(door.rooms.toSorted());
    expect(b.acrossDoor(door, x + dx, z + dz)).toBeCloseTo(0.5);
    expect(b.isWalkable(x, z, world())).toBe(true);
    expect(b.isWalkable(x, z, world({ isDoorOpen: () => false }))).toBe(false);
  });

  it('forms a loop that begins and ends in the lobby', () => {
    expect(b.DOOR_PLAN.map((door) => door.rooms)).toEqual([
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
    ]);
  });

  it('only lets one through the middle of a doorway', () => {
    expect(b.isWalkable(-4, 3.5, world())).toBe(false);
  });

  it('keeps people away from walls and furniture', () => {
    expect(b.isWalkable(0, 3, world())).toBe(true);
    expect(b.isWalkable(3.8, 3, world())).toBe(false);
    expect(b.isWalkable(0, 3, world({ obstacles: [[-0.5, 2.5, 0.5, 3.5]] }))).toBe(false);
    expect(b.isWalkable(0, 3, world({ obstacles: [[2, 2, 3, 3]] }))).toBe(true);
  });
});

describe('the basin', () => {
  it('slopes down from the shallow end', () => {
    expect(b.floorHeight(-6, -9)).toBe(0);
    expect(b.floorHeight(1, -9)).toBeCloseTo(-1.1);
    expect(b.floorHeight(6, -9)).toBeCloseTo(-2.2);
    expect(b.floorHeight(9, -9)).toBe(-2.2);
  });

  it('cannot be entered when full, and only from the shallow end when empty', () => {
    expect(b.isWalkable(0, -9, world())).toBe(false);
    expect(b.isWalkable(0, -9, world({ drained: true }))).toBe(true);
    expect(b.isWalkable(-4, -9, world({ drained: true }))).toBe(true);
    expect(b.isWalkable(5, -4, world({ drained: true }))).toBe(false);
    expect(b.isWalkable(10, -9, world({ drained: true }))).toBe(false);
  });
});

describe('walking', () => {
  it('slides along walls instead of stopping', () => {
    const wall = (x) => x < 1;
    expect(b.slide(0.9, 0, 0.5, 0.5, wall)).toEqual([0.9, 0.5]);
    expect(b.slide(0, 0, 0.5, 0.5, wall)).toEqual([0.5, 0.5]);
    expect(b.slide(0, 0, 0.5, 0.5, () => false)).toEqual([0, 0]);
  });

  const wish = (changes) => ({ x: 0, z: -1, isRunning: false, isStick: false, ...changes });
  const speedOf = (w, round = 1) => Math.hypot(...walkVelocity(w, { yaw: 0.7, round }));

  it('goes where the player looks', () => {
    const [vx, vz] = walkVelocity(wish(), { yaw: Math.PI / 2, round: 1 });
    expect(vx).toBeCloseTo(-2);
    expect(vz).toBeCloseTo(0);
  });

  it('is not faster diagonally', () => expect(speedOf(wish({ x: 1 }))).toBeCloseTo(2));
  it('runs with Shift or with the stick at its limit', () => {
    expect(speedOf(wish({ isRunning: true }))).toBeCloseTo(2.9);
    expect(speedOf(wish({ isStick: true }))).toBeCloseTo(2.9);
    expect(speedOf(wish({ z: -0.5, isStick: true }))).toBeCloseTo(1);
  });
  it('is slower in the dark round', () => expect(speedOf(wish(), 4)).toBeCloseTo(1.72));
  it('stands still when nothing is asked', () => expect(speedOf(wish({ z: 0 }))).toBe(0));
});

describe('looking', () => {
  const viewer = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  it('measures how central something is', () => {
    expect(gazeAlignment(viewer, 0, 1.62, -5)).toBeCloseTo(1);
    expect(gazeAlignment(viewer, 0, 1.62, 5)).toBeCloseTo(-1);
    expect(gazeAlignment({ ...viewer, pitch: Math.PI / 2 }, 0, 9, 0)).toBeCloseTo(1);
    expect(gazeAlignment(viewer, 0, 1.62, 0)).toBeCloseTo(0);
  });
  it('has a tolerance', () => {
    expect(isLookingAt(viewer, 1, 1.62, -5)).toBe(true);
    expect(isLookingAt(viewer, 5, 1.62, -5)).toBe(false);
    expect(isLookingAt(viewer, 5, 1.62, -5, 0.5)).toBe(true);
  });
});

describe('recording and replaying', () => {
  const sample = (x, room) => [x, 0, 0, room];
  const visit = (room, length, from = 0) => Array.from({ length }, (_, i) => sample(from + i, room));

  it('takes ten samples a second', () => {
    const recorder = new Recorder();
    for (let i = 0; i < 100; i++) recorder.record(0.0101, { x: 1.23456, z: 2, yaw: 3, room: 1 });
    expect(recorder.samples).toHaveLength(10);
    expect(recorder.samples[0]).toEqual([1.23, 2, 3, 1]);
  });

  it('finds the last visit to a room', () => {
    const samples = [...visit(1, 30), ...visit(2, 30), ...visit(1, 40, 100), ...visit(2, 10)];
    const last = lastVisit(samples, 1);
    expect([last.length, last[0][0], last.at(-1)[0]]).toEqual([40, 100, 139]);
  });

  it.each([
    ['nothing was recorded', undefined],
    ['the room was never visited', visit(2, 50)],
    ['the visit was too short', [...visit(2, 50), ...visit(1, 5)]],
  ])('uses the default walk when %s', (_, samples) => {
    expect(lastVisit(samples, 1)).toEqual(b.defaultTrack(1));
  });

  it('covers a whole recording made of a single visit', () => {
    expect(lastVisit(visit(1, 30), 1)).toHaveLength(30);
  });

  it.each([0, 1, 2, 3, 4])('has a default walk that stays inside room %i', (room) => {
    const track = b.defaultTrack(room);
    expect(track.length).toBeGreaterThan(12);
    expect(track.every(([x, z, , r]) => r === room && b.roomAt(x, z) === room)).toBe(true);
  });

  it('counts metres from the end of a walk', () => {
    const track = visit(1, 11);
    expect(indexBeforeEnd(track, 3)).toBe(7);
    expect(indexBeforeEnd(track, 1000)).toBe(0);
  });

  it('separates the arrival from the way back', () => {
    const night = [...visit(0, 20), ...visit(1, 50), ...visit(0, 15, 70)];
    expect(arrivalTrack(night)).toHaveLength(20);
    expect(returnTrack(night)).toHaveLength(15);
  });

  it('makes up both when they are missing', () => {
    expect(arrivalTrack(undefined)).toEqual(b.defaultTrack(0));
    expect(arrivalTrack(visit(0, 50))).toEqual(b.defaultTrack(0));
    const invented = returnTrack(undefined);
    expect(invented.length).toBeGreaterThan(12);
    expect(invented.at(-1)[1]).toBeLessThan(1.5);
  });
});

describe('those who come closer', () => {
  const figure = { x: 0, z: 0, heading: 0, stride: 0 };
  const scene = { dt: 1, isWatched: false, isDark: true, canMove: true };

  it('hold still while watched', () => {
    expect(stepStalker(figure, { x: 0, z: -5 }, { ...scene, isWatched: true })).toMatchObject({
      x: 0,
      z: 0,
      tilt: null,
    });
  });
  it('come closer when nobody looks', () => {
    const next = stepStalker(figure, { x: 0, z: -5 }, scene);
    expect(next.z).toBeCloseTo(-0.42);
    expect(next.tilt).toBe(0);
  });
  it('turn but do not walk in the light, or when they must stay', () => {
    for (const change of [{ isDark: false }, { canMove: false }]) {
      const next = stepStalker(figure, { x: -5, z: 0 }, { ...scene, ...change });
      expect(next.x).toBe(0);
      expect(next.heading).toBeCloseTo(Math.PI / 2);
      expect(next.hasCaught).toBe(false);
    }
  });
  it('make a sound every 70 centimetres', () => {
    let next = figure;
    const steps = [1, 2, 3, 4].map(() => (next = stepStalker(next, { x: 0, z: -9 }, scene)).hasStepped);
    expect(steps).toEqual([false, true, false, true]);
  });
  it('tilt their head up close, and catch the player', () => {
    expect(stepStalker(figure, { x: 0, z: -2 }, scene)).toMatchObject({ tilt: 0.4, hasCaught: false });
    expect(stepStalker(figure, { x: 0, z: -1 }, scene)).toMatchObject({ hasCaught: true, z: 0 });
  });
});
