import { beforeAll, describe, expect, it } from 'vitest';
import { ALL_EVIDENCE, nightAt, startGame } from '../support/start.js';

const walk = (room, x, length) => Array.from({ length }, (_, i) => [x - i * 0.05, 4, 0, room]);

describe('staying in the booth', () => {
  let n;
  let me;
  let $;
  beforeAll(async () => {
    const recordings = { 1: [...walk(0, 0, 40), ...walk(1, -6, 40), ...walk(0, 3, 40)] };
    ({ n, me, $ } = await startGame({
      storage: { night: nightAt(5, { recordings, repeats: 4 }), evidence: ALL_EVIDENCE },
    }));
  });

  it('resumes from the last round', () => {
    expect($('resume').textContent).toBe('Riprendi dal giro 5');
    $('resume').click();
    me.wait(2);
    expect(n.game.phase).toBe('booth');
    expect(n.rooms[0].weld.visible).toBe(false);
    expect($('hudO').textContent).toContain('Apri la porta sulla strada');
  });

  it('puts the player in the seat, watching himself arrive', () => {
    me.approach(3.2, 2.9, 1.6);
    me.act('stayInBooth');
    me.waitUntil(() => n.game.mode === 'seat', 10);
    me.wait(1);
    expect(n.double.visible).toBe(true);
    expect($('hudT').textContent).toBe('IN CABINA');
    n.keys.KeyW = true;
    const { x, z } = n.player;
    me.wait(1);
    n.keys.KeyW = false;
    expect([n.player.x, n.player.z]).toEqual([x, z]);
    n.drawFrame();
  });

  it('can be paused there', () => {
    $('menuB').click();
    expect($('where').textContent).toBe('Sono le 23:40.');
    $('cont').click();
    expect(n.game.mode).toBe('seat');
  });

  it('lets the player choose what the double will hear', () => {
    me.waitUntil(() => n.game.phase === 'dial', 90, 'the double at the phone');
    me.act('speak');
    me.listen(1);
    expect(n.memory.greeting).toBe('phone.dontTurn');
  });

  it('ends with the double coming to the booth', () => {
    expect(n.game.mode).toBe('seat');
    me.wait(5);
    expect(n.phoneCall.mode).toBe('drop');
    n.drawFrame();
    me.listen();
    expect(n.game.mode).toBe('end');
    expect($('endT').textContent).toBe('Sei rimasto');
    expect($('endV').textContent).toContain('Non voltarti.');
    expect($('stats').textContent).toMatch(/ValutazioneC$/);
  });
});
