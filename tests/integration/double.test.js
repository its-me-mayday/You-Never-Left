import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { nightAt, startGame } from '../support/start.js';

/** A first round in which the player went round every room and turned back once. */
const recording = [
  ...Array.from({ length: 60 }, (_, i) => [-5 - i * 0.1, 4, 1.57, 1]),
  ...Array.from({ length: 60 }, (_, i) => [-7 + i * 0.25, -2.4, -1.57, 3]),
];

describe('the double', () => {
  let n;
  let me;
  let $;
  beforeAll(async () => {
    ({ n, me, $ } = await startGame({
      storage: { night: nightAt(2, { recordings: { 1: recording } }), evidence: [0, 1, 2, 3] },
    }));
    $('resume').click();
    me.wait(2);
  });

  const enter = (round, room, place) => {
    n.game.mode = 'play';
    n.beginRound(round);
    n.game.lightsDone = room - 1;
    Object.assign(n.player, { y: 0, room: room - 1, ...place });
    n.enterRoom(room);
  };

  describe('in the pool room of the second round', () => {
    beforeEach(() => enter(2, 3, { x: -7.4, z: -7 }));

    it('walks as the player did, and deals with the light', () => {
      me.wait(0.1);
      expect(n.double.visible).toBe(true);
      expect($('hudO').textContent).toContain('Seguilo');
      me.waitUntil(() => n.game.lightsDone === 3, 60, 'the light');
      expect(n.double.visible).toBe(false);
    });

    it('vanishes when the player gets too close, and the light goes off all the same', () => {
      me.wait(1);
      Object.assign(n.player, { x: n.double.position.x - 1, z: n.double.position.z });
      me.wait(0.1);
      expect(n.double.visible).toBe(false);
      expect(n.game.lightsDone).toBe(3);
    });
  });

  it('turns the light off unseen in the changing room, leaving only footprints', () => {
    enter(2, 1, { x: -4.6, z: 4 });
    me.wait(3);
    expect(n.playback.on).toBeTruthy();
    expect(n.double.visible).toBe(false);
    me.waitUntil(() => n.game.lightsDone === 1, 60, 'the light');
  });

  it('is there in the pumps, and goes when approached', () => {
    enter(2, 4, { x: 11.6, z: 0.6 });
    me.wait(1);
    const [figure] = n.figures;
    expect(figure.visible).toBe(true);
    Object.assign(n.player, { x: 8, z: 3.5 });
    me.wait(0.1);
    expect([figure.visible, n.game.lightsDone]).toEqual([false, 4]);
  });

  it('of the last night walks in the pool, and stops when met', () => {
    n.memory.poolWalk = recording.slice(60);
    enter(1, 3, { x: -7.4, z: -7 });
    me.wait(0.2);
    expect(n.double.visible).toBe(true);
    Object.assign(n.player, { x: n.double.position.x - 1, z: n.double.position.z });
    me.wait(0.1);
    expect(n.double.visible).toBe(false);
    expect(n.game.lightsDone).toBe(2);
  });

  it('lives in the shadow of who stands still in the third round', () => {
    for (const i of [4, 5]) n.evidenceBook.collect(i);
    enter(3, 4, { x: 11.6, z: 0.6 });
    me.wait(4);
    n.player.yaw = 0;
    n.drawFrame();
    me.wait(2);
    expect($('say').getAttribute('aria-label')).toBeTruthy();
    expect(n.game.habits.standingFor).toBeGreaterThan(2);
  });
});
