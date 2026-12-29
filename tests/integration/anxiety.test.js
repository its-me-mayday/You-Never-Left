import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { nightAt, startGame } from '../support/start.js';

describe('anxiety', () => {
  let n;
  let me;
  let $;
  let press;
  let dispatchKey;
  beforeAll(async () => {
    const started = await startGame({ storage: { night: nightAt(2) } });
    ({ n, me, $ } = started);
    dispatchKey = (type, code) => started.browser.dispatch(started.browser.document.body, type, { code });
    press = (code) => dispatchKey('keydown', code);
    $('resume').click();
    me.wait(3);
    me.isCalm = false;
  });
  afterEach(() => vi.restoreAllMocks());

  const standIn = (room, round, x, z, yaw = 0) => {
    n.beginRound(round);
    Object.assign(n.player, { x, z, y: 0, room, yaw, pitch: 0 });
    n.game.scene = null;
    n.game.timers.clear();
    n.game.lightsDone = room - 1;
    n.game.anxiety = 0;
    n.game.sayLeft = 0;
  };
  const label = (id) => $(id).getAttribute('aria-label');
  const said = () => $('say').getAttribute('aria-label');

  it('grows slowly, and is shown', () => {
    standIn(1, 1, -9, 4);
    me.wait(20);
    expect(n.game.anxiety).toBeGreaterThan(0.03);
    expect(n.game.anxiety).toBeLessThan(0.1);
    n.game.anxiety = 0.55;
    me.wait(0.1);
    expect($('sig').getAttribute('aria-label')).toBe('ANSIA 3/5');
    expect($('sig').querySelectorAll('.on')).toHaveLength(3);
    expect($('kit').classList.contains('needed')).toBe(true);
  });

  it('goes down with a sip, as long as there is any', () => {
    standIn(1, 1, -9, 4);
    for (let left = 2; left >= 0; left--) {
      n.game.anxiety = 0.9;
      press('Digit1');
      me.wait(1.5);
      n.drawFrame();
      me.wait(3);
      expect(n.game.anxiety).toBeLessThan(0.6);
      expect(n.equipment.sips).toBe(left);
      expect(label('thermos')).toMatch(new RegExp(`^Camomilla ${left} sors`));
      expect($('thermos').querySelectorAll('.on')).toHaveLength(left);
      expect($('thermos').classList.contains('spent')).toBe(!left);
      n.drawFrame();
    }
    n.game.anxiety = 0.9;
    n.useItem('thermos');
    me.wait(1);
    expect(said()).toContain('termos è vuoto');
    expect(n.game.anxiety).toBeGreaterThan(0.85);
    n.beginRound(2);
    expect(n.equipment.sips).toBe(3);
  });

  it('goes down while the tape plays, then the batteries rest', () => {
    standIn(1, 1, -9, 4);
    n.game.anxiety = 0.35;
    $('walkman').click();
    me.wait(3.5);
    expect(label('walkman')).toMatch(/^Walkman \d+ s$/);
    press('Digit2');
    n.drawFrame();
    me.wait(24);
    expect(n.game.anxiety).toBeLessThan(0.2);
    expect(label('walkman')).toMatch(/%$/);
    n.useItem('walkman');
    expect(said()).toContain('pile');
    n.equipment.battery = 1;
    me.wait(0.1);
    expect(label('walkman')).toBe('Walkman pronto');
  });

  describe('goes down with the breath', () => {
    let release;
    beforeAll(() => {
      release = (code) => dispatchKey('keyup', code);
    });
    const good = () => {
      press('Digit3');
      me.wait(3.6);
      expect($('breath').hidden).toBe(false);
      expect($('breathWord').textContent).toBe('rilascia');
      release('Digit3');
      me.wait(2);
      expect($('breathBubbles').childElementCount).toBeGreaterThan(2);
      me.wait(2.6);
    };

    it('more with each one, and it costs nothing', () => {
      standIn(1, 1, -9, 4);
      n.game.anxiety = 0.9;
      for (let i = 1; i <= 4; i++) good();
      expect(n.game.anxiety).toBeLessThan(0.45);
      expect(n.breathing.streak).toBe(4);
      expect(said()).toContain('Tre.');
      me.wait(0.1);
      expect($('breath').hidden).toBe(true);
    });

    it('but not while walking, nor with too much air', () => {
      standIn(1, 1, -9, 4);
      press('KeyR');
      me.wait(7);
      expect(said()).toContain('Tossisci');
      release('KeyR');
      press('KeyR');
      me.wait(1);
      expect(n.breathing.isActive).toBe(true);
      n.keys.KeyW = true;
      me.wait(0.6);
      expect(n.breathing.isActive).toBe(false);
      n.keys.KeyW = false;
      release('KeyR');
    });

    it('also with the button on the screen', () => {
      standIn(1, 1, -9, 4);
      me.wait(1);
      const button = $('breathe');
      const send = (type) =>
        button.dispatchEvent(new globalThis.window.Event(type, { bubbles: true, cancelable: true }));
      send('pointerdown');
      me.wait(0.5);
      expect(n.breathing.phase).toBe('in');
      send('pointerup');
      me.wait(0.1);
      expect(n.breathing.phase).toBe('out');
      expect(send('contextmenu')).toBe(false);
      me.wait(4);
    });
  });

  it('has only what is in the pockets', () => {
    standIn(1, 1, -9, 4);
    expect(() => press('Digit4')).not.toThrow();
    n.useItem('thermos');
    n.useItem('walkman');
    me.wait(4.5);
    expect([n.equipment.sips, n.equipment.isPlaying]).toEqual([2, false]);
    n.game.phase = 'ring';
    n.useItem('thermos');
    me.wait(3);
    expect(n.equipment.sips).toBe(2);
    expect($('kit').hidden).toBe(true);
  });

  it('makes the building restless', () => {
    standIn(1, 1, -9, 4);
    n.game.anxiety = 1;
    const before = JSON.stringify([n.switches[1].g.position, n.movedDoorPlace()]);
    let hasChanged = false;
    for (let i = 0; i < 90 && !hasChanged; i++) {
      n.game.anxiety = 1;
      n.player.yaw += 0.9;
      me.wait(2);
      n.drawFrame();
      hasChanged = JSON.stringify([n.switches[1].g.position, n.movedDoorPlace()]) !== before;
    }
    expect(hasChanged).toBe(true);
    expect(n.game.mode).toBe('play');
  });

  describe('moves the switches', () => {
    const stand = { 1: [-9, 4], 2: [-11, -4.6], 3: [6, -2], 4: [9, 3.4] };

    it.each([1, 2, 3, 4])('only behind the back of the player, in room %i, and they still work', (room) => {
      standIn(room, 1, ...stand[room]);
      const { g } = n.switches[room];
      const home = g.position.clone();
      me.lookAt(home.x, 1.3, home.z);
      expect(n.SURREAL.moveSwitch()).toBe(false);
      n.player.yaw += Math.PI;
      const places = new Set();
      for (let i = 0; i < 40; i++) {
        n.player.yaw += 0.7;
        n.SURREAL.moveSwitch();
        places.add(`${g.position.x},${g.position.z}`);
      }
      expect(places.size).toBeGreaterThanOrEqual(3);
      for (let i = 0; i < 40 && g.position.distanceTo(home) < 0.1; i++) {
        n.player.yaw += 0.7;
        n.SURREAL.moveSwitch();
      }
      me.isCalm = true;
      me.dealWithLight();
      me.isCalm = false;
      expect(n.game.lightsDone).toBe(room);
      n.beginRound(1);
      expect(g.position.distanceTo(home)).toBeLessThan(0.01);
    });

    it('but not the one on the bottom of the pool, nor one already used', () => {
      standIn(3, 3, 6, -2);
      expect([n.SURREAL.moveSwitch(), n.SURREAL.multiplySwitches(), n.SURREAL.moveDoor()]).toEqual([
        false,
        false,
        false,
      ]);
      standIn(1, 1, -9, 4);
      n.game.lightsDone = 1;
      expect(n.SURREAL.moveSwitch()).toBe(false);
    });

    it('or shows many, and only one is left when the player gets close', () => {
      standIn(1, 1, -10.9, 2.9);
      const count = n.scene.children.length;
      expect(n.SURREAL.multiplySwitches()).toBe(true);
      expect(n.SURREAL.multiplySwitches()).toBe(false);
      me.wait(0.2);
      n.drawFrame();
      expect(n.scene.children.length).toBe(count + 11);
      n.player.z = 1.2;
      me.wait(0.1);
      expect(n.scene.children.length).toBe(count);
    });
  });

  it.each([
    [1, -8, 4, 2],
    [2, -11.4, -4.6, 3],
    [3, 8, -2, 4],
    [4, 8, 3.5, 0],
  ])('moves the way out of room %i, which still leads where it should', (room, x, z, next) => {
    standIn(room, 1, x, z);
    for (let i = 0; i < 12 && !n.movedDoorPlace(); i++) {
      n.player.yaw += 0.6;
      n.SURREAL.moveDoor();
    }
    expect(n.movedDoorPlace()).toMatchObject({ isOpen: false });
    expect(n.SURREAL.moveDoor()).toBe(false);
    expect(n.doors[room].g.visible).toBe(false);
    n.drawFrame();
    for (let i = 0; i < 8; i++) n.evidenceBook.collect(i);
    me.isCalm = true;
    me.dealWithLight();
    // Nobody goes through the wall where the door used to be.
    expect(me.enter(next)).toBe(true);
    me.isCalm = false;
    expect(n.player.room).toBe(next);
    expect(n.movedDoorPlace()).toBeNull();
    expect(n.doors[room].g.visible).toBe(true);
    expect(n.canStandAt(n.player.x, n.player.z)).toBe(true);
    n.evidenceBook.reset();
    me.wait(1);
    expect($('black').style.opacity).toBe('0');
    n.drawFrame();
  });

  it('starts the room over through a moved door too', () => {
    standIn(1, 1, -8, 4);
    for (let i = 0; i < 12 && !n.movedDoorPlace(); i++) {
      n.player.yaw += 0.6;
      n.SURREAL.moveDoor();
    }
    me.isCalm = true;
    me.dealWithLight();
    me.enter(2);
    me.wait(2);
    me.isCalm = false;
    expect($('black').style.opacity).toBe('0');
    expect(n.game).toMatchObject({ mode: 'play', roomRepeats: 1, lightsDone: 0 });
    expect(n.player.room).toBe(1);
    expect(n.movedDoorPlace()).toBeNull();
  });

  it('gives the hands ideas of their own, and leans the room', () => {
    standIn(1, 1, -9, 4);
    for (const id of ['ownHand', 'stranger', 'tiltRoom']) {
      expect(n.SURREAL[id]()).toBe(true);
      if (id !== 'stranger') expect(n.SURREAL[id]()).toBe(false);
      me.wait(2.4);
      n.drawFrame();
      if (id === 'tiltRoom') expect(Math.abs(n.view.tilt)).toBeGreaterThan(0.05);
      me.wait(8);
    }
    expect(n.view.tilt).toBeCloseTo(0);
    n.settings.effects = false;
    expect(n.SURREAL.tiltRoom()).toBe(false);
    n.settings.effects = true;
  });

  describe('searching', () => {
    const others = () => n.HIDING_PLACES.map((_, i) => i);

    const findEverything = () => n.EVIDENCE.forEach((_, i) => n.evidenceBook.collect(i));

    it('works for every hiding place, in every room', () => {
      findEverything();
      for (const index of others()) {
        const { room, isInBasin } = n.HIDING_PLACES[index];
        me.isCalm = true;
        const [x, z] = n.ROOM_PATHS[room][0];
        standIn(room, isInBasin ? 3 : 1, x, z);
        me.uncover(index);
        n.drawFrame();
        expect(said()).toBeTruthy();
        me.isCalm = false;
      }
    });

    it('shows and gives a thing only once it is uncovered', () => {
      standIn(1, 1, -4.8, 4);
      n.evidenceBook.reset();
      me.isCalm = true;
      const place = n.placeOf(0);
      const [x, y, z] = n.HIDING_PLACES[place].at;
      me.approach(x, z, 1.2);
      me.lookAt(x, y, z);
      me.wait(0.2);
      expect(n.game.actionLabel).not.toBe('action.pickUp');
      me.uncover(place);
      me.act('pickUp');
      expect(n.game.mode).toBe('doc');
      n.drawFrame();
      me.readDocument();
      expect(n.evidenceBook.has(0)).toBe(true);
      me.isCalm = false;
    });

    it('finds someone, now and then, when there is too much anxiety', () => {
      findEverything();
      vi.spyOn(Math, 'random').mockReturnValue(0.1);
      for (const kind of ['chest', 'drain', 'cabinet', 'towel', 'locker']) {
        const index = n.HIDING_PLACES.findIndex((place) => place.kind === kind);
        const [x, z] = n.ROOM_PATHS[n.HIDING_PLACES[index].room][0];
        me.isCalm = true;
        standIn(n.HIDING_PLACES[index].room, 1, x, z);
        const [hx, hy, hz] = n.HIDING_PLACES[index].at;
        me.approach(hx, hz, 1.25);
        me.lookAt(hx, hy + (kind === 'locker' ? 0.75 : 0), hz);
        me.wait(0.1);
        me.isCalm = false;
        n.game.anxiety = 0.9;
        me.press();
        expect(said()).toContain('aperto da dentro');
        expect(n.isReacting()).toBe(true);
        me.wait(0.6);
        n.drawFrame();
        me.wait(5);
        expect(n.isReacting()).toBe(false);
      }
      vi.restoreAllMocks();
    });
  });
});
