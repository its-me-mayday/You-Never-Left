import { beforeAll, describe, expect, it } from 'vitest';
import { nightAt, startGame } from '../support/start.js';

/** How many there are in each room. */
const DISTURBANCES = { 0: 2, 1: 3, 2: 4, 3: 7, 4: 4 };

describe('things that happen', () => {
  let n;
  let me;
  let $;
  beforeAll(async () => {
    ({ n, me, $ } = await startGame({ storage: { night: nightAt(2) } }));
    $('resume').click();
    me.wait(3);
  });

  const goTo = (room, round) => {
    n.beginRound(round);
    const [x, z] = n.ROOM_PATHS[room][0];
    Object.assign(n.player, { x, z, y: 0, room });
    n.game.scene = null;
    n.game.timers.clear();
  };

  const cases = Object.entries(DISTURBANCES).flatMap(([room, count]) =>
    Array.from({ length: count }, (_, i) => [Number(room), i]),
  );

  it('are all listed here', () => {
    const real = Object.entries(n.DISTURBANCES).map(([room, list]) => [room, list.length]);
    expect(real).toEqual(Object.entries(DISTURBANCES));
  });

  it.each(cases)('disturb room %i, number %i, in every round, and clean up', (room, index) => {
    for (const round of [1, 2, 3, 4]) {
      goTo(room, round);
      n.runDisturbance(room, index);
      for (let i = 0; i < 24; i++) {
        n.player.yaw += 0.5;
        me.wait(1);
      }
      n.drawFrame();
      me.wait(20);
      expect(n.game.mode).toBe('play');
      expect(n.game.timers.size).toBe(0);
    }
  });

  it.each(cases)('can be interrupted: room %i, number %i', (room, index) => {
    goTo(room, 2);
    n.runDisturbance(room, index);
    me.wait(2);
    n.beginRound(2);
    expect(n.figures.some((f) => f.visible)).toBe(false);
  });

  it('are drawn without repeating until all have happened', () => {
    goTo(4, 1);
    const texts = new Set();
    for (let i = 0; i < 4; i++) {
      n.runDisturbance(4);
      me.wait(6);
      texts.add($('say').getAttribute('aria-label'));
    }
    expect(texts.size).toBeGreaterThanOrEqual(3);
  });

  it('close the eye in the drain when the player comes near', () => {
    goTo(2, 1);
    Object.assign(n.player, { x: -11, z: -4 });
    n.runDisturbance(2, 0);
    me.wait(1);
    const eye = () => {
      let found = null;
      n.scene.traverse((o) => {
        if (Math.abs(o.position.y - 0.0095) < 1e-6 && o.position.x === -13.3) found = o;
      });
      return found;
    };
    expect(eye().scale.y).toBe(1);
    Object.assign(n.player, { x: -12.4, z: eye().position.z });
    me.wait(1);
    expect(eye()).toBeNull();
  });

  it('let the ball bounce off walls and feet, and stop at the water', () => {
    goTo(3, 1);
    n.drawFrame();
    const { ball } = n.rooms[3];
    Object.assign(n.player, { x: 12, z: -2 });
    const roll = (x, z, vx, vz) => {
      ball.position.set(x, 0.17, z);
      ball.v.set(vx, 0, vz);
      me.wait(1);
      return ball;
    };
    expect(roll(-7.4, -15, -2, 0).v.x).toBeGreaterThan(0);
    expect(roll(-4.2, -9, 2, 0).v.length()).toBe(0);
    expect(roll(11, -2, 2, 0).v.x).toBeLessThanOrEqual(0);
  });

  describe('at the vending machine', () => {
    const goToMachine = () => {
      me.approach(-2.5, 2.02, 0.25);
      me.wait(2);
      me.lookAt(-3.12, 1.1, 2.02);
    };

    it('needs a choice, then gives something different each time', () => {
      goTo(0, 2);
      Object.assign(n.player, { x: -1.5, z: 5 });
      const heard = new Set();
      for (const [i] of n.OUTCOME_IDS.entries()) {
        goToMachine();
        me.act('buyDrink');
        me.waitUntil(() => n.pendingQuestion() && n.game.lineMinimum <= 0, 5, 'the choice');
        expect($('a1').textContent).toBe('Limò');
        n.pickOption(i % 4);
        me.waitUntil(
          () => {
            n.drawFrame();
            return n.game.mode === 'play' && !n.vending.on;
          },
          60,
          'the drink',
        );
        heard.add($('say').getAttribute('aria-label'));
        me.wait(1);
      }
      expect(heard.size).toBe(n.OUTCOME_IDS.length);
      $('menuB').click();
      expect($('diary').textContent).toContain('12 su 12. Non hai più sete.');
      $('cont').click();
    });

    it('is put back in order when the game is left halfway', () => {
      n.forceOutcome('eyes');
      goToMachine();
      me.act('buyDrink');
      me.listen(0);
      me.wait(4);
      expect(n.vending.on).toBe(1);
      n.beginRound(2);
      expect([n.vending.on, n.vending.zoom]).toEqual([0, 0]);
      n.forceOutcome(null);
      n.game.mode = 'play';
    });
  });
});
