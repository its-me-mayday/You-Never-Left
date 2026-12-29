import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ALL_EVIDENCE, nightAt, startGame } from '../support/start.js';

/** Where to stand and what to look at to set off each reaction. */
const PLACES = {
  board: [0, [-2.9, 1.5], [-2.9, 1.6, 0.2], 'examine'],
  calendar: [0, [-0.85, 1.6], [-0.85, 1.7, 0.2], 'touch'],
  cat: [0, [0.38, 1.6], [0.38, 1.7, 0.2], 'lift'],
  phone: [0, [-1.6, 1.7], [-1.6, 1.4, 0.2], 'examine'],
  clock: [0, [-0.2, 1.7], [-0.2, 2.4, 0.2], 'examine'],
  booth: [0, [-0.4, 1.4], [1, 1.4, 1.4], 'knock'],
  streetDoor: [0, [-1.5, 5.2], [-1.5, 1.3, 6.8], 'push'],
  mirror: [1, [-8.8, 5.3], [-8.8, 1.5, 6.8], 'examine'],
  lockers: [1, [-6.6, 3], [-8, 1.3, 2.9], 'examine'],
  tap: [1, [-9.65, 5.5], [-9.65, 0.95, 6.65], 'openTap'],
  curtain: [2, [-11.4, -7.2], [-12.7, 1.3, -7.2], 'touch'],
  shower: [2, [-12, -4], [-13.7, 1.15, -4], 'openTap'],
  ladder: [3, [6.9, -2.6], [6.9, 0.3, -4], 'examine'],
  block: [3, [11.8, -9], [10.4, 0.5, -9], 'examine'],
  fan: [4, [13, 3], [13, 1.8, 1.4], 'examine'],
  pump: [4, [9.4, 4.3], [9.4, 1.2, 5.8], 'listen'],
  panel: [4, [9.1, 1.8], [9.1, 1.4, 0.45], 'examine'],
};
const TWISTS = ['resist', 'otherHand', 'lampEye', 'leak', 'fingers', 'lever'];

describe('touching things', () => {
  let n;
  let me;
  let $;
  beforeAll(async () => {
    ({ n, me, $ } = await startGame({ storage: { night: nightAt(2), evidence: ALL_EVIDENCE } }));
    $('resume').click();
    me.wait(3);
  });
  afterEach(() => n.forceTwist(null));

  const standAt = (name, round) => {
    const [room, [x, z], target] = PLACES[name];
    n.beginRound(round);
    Object.assign(n.player, { x, z, y: 0, room });
    n.game.scene = null;
    n.game.timers.clear();
    n.game.sayLeft = 0;
    me.lookAt(...target);
  };

  /** Everything that hangs, stands or turns in the building, except what moves by itself. */
  const picture = () => {
    const things = [];
    const [lobby, , , , pumps] = n.rooms;
    const caretaker = n.scene.children.find((c) => c === n.caretaker);
    for (const thing of [
      ...lobby.board,
      lobby.calendar,
      lobby.cat,
      lobby.clock,
      lobby.clockHour,
      caretaker,
    ]) {
      things.push([
        ...thing.position.toArray(),
        thing === n.caretaker || [thing.rotation.x, thing.rotation.z],
      ]);
    }
    for (const thing of [...pumps.tanks, ...pumps.wheels, ...pumps.needles]) {
      things.push([...thing.scale.toArray(), thing.rotation.z]);
    }
    things.push(pumps.pilotLights.map((lamp) => lamp.color.getHex()));
    return JSON.stringify(things, (_, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 + 0 : v));
  };

  const shown = () => n.scene.children.filter((child) => child.visible).length;

  it('has a reaction for each thing in the list', () => {
    expect(Object.keys(n.REACTIONS)).toEqual(Object.keys(PLACES));
  });

  it.each(Object.keys(PLACES))('has the %s react to the button, and puts everything back', (name) => {
    standAt(name, 1);
    me.wait(1.5);
    const before = picture();
    expect(n.findAction().label).toBe(`action.${PLACES[name][3]}`);
    n.findAction().run();
    expect($('say').getAttribute('aria-label')).toBeTruthy();
    if (name !== 'booth') expect(n.isReacting()).toBe(true);
    const seen = new Set();
    if (name === 'booth') me.waitUntil(() => n.game.mode === 'play', 3, 'the end of the knocking');
    for (let i = 0; i < 26; i++) {
      me.wait(0.5);
      n.drawFrame();
      seen.add(picture() + shown());
      expect(n.game.mode).toBe('play');
    }
    if (!['streetDoor', 'lockers', 'shower', 'block', 'fan', 'booth'].includes(name))
      expect(seen.size).toBeGreaterThan(1);
    expect(n.isReacting()).toBe(false);
    expect(picture()).toBe(before);
  });

  it.each(Object.keys(PLACES))('can leave the %s halfway, in any round', (name) => {
    for (const round of [2, 3, 4]) {
      standAt(name, round);
      n.REACTIONS[name]();
      me.wait(name === 'booth' ? 3.9 : 1.9);
      n.beginRound(round);
      expect(n.isReacting()).toBe(false);
      expect(n.figures.some((f) => f.visible)).toBe(false);
    }
  });

  it('knocks on the glass, and someone knocks back', () => {
    standAt('booth', 1);
    n.player.x = -0.7;
    n.findAction().run();
    expect(n.game.mode).toBe('held');
    me.wait(0.8);
    n.drawFrame();
    expect(n.player.x).toBeGreaterThan(0.3);
    expect(Math.sin(n.player.yaw)).toBeCloseTo(-1);
    me.waitUntil(() => n.game.mode === 'play', 3, 'letting go');
    me.wait(1.6);
    expect(n.caretaker.visible).toBe(false);
    n.drawFrame();
    me.wait(5);
    expect(n.caretaker.visible).toBe(true);
    standAt('booth', 5);
    n.findAction().run();
    me.wait(4);
    expect([n.game.mode, n.isReacting(), n.caretaker.visible]).toEqual(['play', false, false]);
  });

  it('reacts one thing at a time', () => {
    standAt('calendar', 1);
    n.findAction().run();
    me.wait(6);
    const falling = shown();
    n.game.sayLeft = 0;
    n.findAction().run();
    expect(shown()).toBe(falling);
  });

  it('shows someone in the mirror only until the player turns around', () => {
    standAt('mirror', 1);
    n.REACTIONS.mirror();
    me.wait(2);
    const figure = n.figures.find((f) => f.visible);
    expect(figure.position.z).toBeLessThan(n.player.z);
    n.player.yaw += Math.PI;
    me.wait(0.1);
    expect(figure.visible).toBe(false);
  });

  it('stays still in the last round', () => {
    standAt('cat', 5);
    n.findAction().run();
    expect($('say').getAttribute('aria-label')).toContain('gatto');
    expect(n.isReacting()).toBe(false);
  });

  describe('the light switches', () => {
    const standAtSwitch = (room, round) => {
      n.beginRound(round);
      n.game.scene = null;
      n.game.timers.clear();
      n.game.lightsDone = room - 1;
      const { position, quaternion } = n.switches[room].g;
      const out = position.clone().set(0, 0, 1).applyQuaternion(quaternion);
      Object.assign(n.player, {
        x: position.x + out.x,
        z: position.z + out.z,
        y: Math.min(0, position.y - 1.3),
        room,
      });
      me.lookAt(position.x, position.y, position.z);
    };

    it.each(TWISTS.flatMap((id) => [1, 2, 3, 4].map((room) => [id, room])))(
      'are pulled by hand: %s, room %i',
      (id, room) => {
        for (const round of [1, 3, 4]) {
          standAtSwitch(room, round);
          const { lever } = n.switches[room];
          const start = lever.rotation.x;
          n.forceTwist(id);
          n.pullSwitch(room);
          expect(n.game.mode).toBe('held');
          expect(n.game.lightsDone).toBe(room - 1);
          me.waitUntil(() => n.game.mode === 'play', 2, 'the hand letting go');
          expect(n.game.lightsDone).toBe(room);
          n.drawFrame();
          me.wait(13);
          expect(Math.abs(lever.rotation.x - start)).toBeGreaterThan(2);
          expect(lever.isHeld).toBe(false);
          expect(n.isReacting()).toBe(false);
        }
      },
    );

    it('have a different surprise each time', () => {
      const words = Object.keys(n.TWISTS);
      expect(words).toEqual(TWISTS);
      standAtSwitch(1, 1);
      n.findAction().run();
      me.wait(3);
      expect(n.game.lightsDone).toBe(1);
    });

    it('are let go when the round starts again', () => {
      standAtSwitch(1, 1);
      n.pullSwitch(1);
      me.wait(0.7);
      n.game.mode = 'play';
      n.beginRound(1);
      me.wait(1);
      expect(n.game).toMatchObject({ mode: 'play', lightsDone: 0 });
      expect(n.switches[1].lever.isHeld).toBe(false);
    });
  });
});
