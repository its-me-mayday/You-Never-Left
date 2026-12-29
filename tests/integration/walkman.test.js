import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { FakeAudioContext } from '../support/fake-browser.js';
import { nightAt, startGame } from '../support/start.js';

describe('the walkman', () => {
  let n;
  let me;
  let $;
  beforeAll(async () => {
    ({ n, me, $ } = await startGame({ storage: { night: nightAt(2) } }));
    $('resume').click();
    me.isCalm = false;
  });
  const standIn = (round) => {
    n.beginRound(round);
    Object.assign(n.player, { x: -9, z: 4, y: 0, room: 1, yaw: 0, pitch: 0 });
    n.game.scene = null;
    n.game.timers.clear();
    n.game.lightsDone = 0;
    n.equipment.battery = 1;
  };
  beforeEach(() => standIn(1));
  const listen = () => {
    n.useItem('walkman');
    me.wait(3.5);
  };
  const said = () => $('say').getAttribute('aria-label');

  it('begins with the headphones, then the music', () => {
    n.useItem('walkman');
    me.wait(1.2);
    n.drawFrame();
    expect([n.game.isSheltered, n.equipment.isPlaying]).toEqual([false, false]);
    const { started } = FakeAudioContext.last;
    me.wait(2.2);
    n.drawFrame();
    expect(n.game.isSheltered).toBe(true);
    expect(FakeAudioContext.last.started - started).toBeGreaterThan(300);
    expect(said()).toContain('non si muove niente');
  });

  it('keeps the building still, however anxious one is', () => {
    listen();
    const picture = () => JSON.stringify([n.switches[1].g.position, n.movedDoorPlace(), n.view.tilt]);
    const before = picture();
    let highest = 0;
    for (let i = 0; i < 18; i++) {
      n.player.yaw += 0.9;
      n.game.anxiety = 0.9;
      me.wait(1);
      highest = Math.max(highest, n.game.anxiety);
      expect(picture()).toBe(before);
    }
    expect(highest).toBeLessThan(0.9);
  });

  it('stops those who come closer in the dark', () => {
    standIn(4);
    n.enterRoom(1);
    me.wait(0.5);
    listen();
    const figure = n.figures.find((f) => f.visible && f.move);
    const { x, z } = figure.position;
    n.player.yaw = Math.atan2(x - n.player.x, z - n.player.z);
    me.wait(5);
    expect([figure.position.x, figure.position.z]).toEqual([x, z]);
    expect(n.game.isSheltered).toBe(true);
  });

  it('sinks when the batteries die, and gives the building back', () => {
    listen();
    me.wait(24.5);
    n.drawFrame();
    expect([n.game.isSheltered, n.equipment.isPlaying]).toEqual([false, false]);
    expect(said()).toContain('pile sono finite');
    me.wait(2);
    n.useItem('walkman');
    expect(said()).toContain('quasi scariche');
  });

  it('is interrupted by a new round and by the phone', () => {
    listen();
    n.beginRound(2);
    expect(n.game.isSheltered).toBe(false);
    standIn(1);
    listen();
    n.game.phase = 'ring';
    me.wait(0.1);
    expect(n.game.isSheltered).toBe(false);
  });
});
