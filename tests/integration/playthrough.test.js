import { beforeAll, describe, expect, it, vi } from 'vitest';
import { startGame } from '../support/start.js';

describe('a whole night, from the title to the street', () => {
  let n;
  let me;
  let $;
  beforeAll(async () => ({ n, me, $ } = await startGame()));

  it('waits on the title screen', () => {
    me.wait(1);
    expect(n.game.mode).toBe('home');
    expect($('resume').hidden).toBe(true);
    expect($('hud').hidden).toBe(true);
  });

  it('begins with the door being welded', () => {
    me.begin();
    expect(n.game.round).toBe(1);
    expect($('hudT').textContent).toBe('ESCI DALLA PISCINA');
    expect($('slots').getAttribute('aria-label')).toBe('Prove trovate: 0 su 8');
    expect($('slots').querySelectorAll('svg')).toHaveLength(8);
  });

  it.each([1, 2, 3, 4])('can be walked through in round %i', (round) => {
    me.playRound(round % 3);
    expect(n.evidenceBook.count).toBe(round * 2);
    me.wait(0.1);
    expect($('slots').querySelectorAll('.found')).toHaveLength(round * 2);
    expect(n.game.repeats).toBe(0);
    n.drawFrame();
  });

  it('opens the street door in the last round', () => {
    me.wait(0.1);
    expect($('hudG').textContent).toBe('Ultimo giro');
    me.approach(-1.5, 6.4, 1.2);
    me.act('useKey');
    me.listen();
    expect(n.game.mode).toBe('end');
    expect($('endT').textContent).toBe('Sei uscito');
  });

  it('writes an honest report', () => {
    const values = [...$('stats').querySelectorAll('dd')].map((d) => d.textContent);
    expect(values[0]).toMatch(/minut/);
    expect(values.slice(4)).toEqual(['8 su 8', '0', 'S']);
    n.translator.setLanguage('en');
    expect($('endT').textContent).toBe('You got out');
    n.translator.setLanguage('it');
  });

  it('goes back to the title, and remembers the ending', () => {
    me.wait(1);
    n.drawFrame();
    $('titolo').click();
    expect(n.game.mode).toBe('home');
    expect($('memo').textContent).toBe('Finali visti: 1 su 2.');
    expect($('resume').hidden).toBe(true);
  });

  it('is a little different the second night', () => {
    expect(n.memory).toMatchObject({ nights: 1 });
    me.begin();
    expect(n.evidenceBook.count).toBe(0);
    me.playRoom(1);
    me.playRoom(2);
    me.enter(3);
    me.wait(1);
    expect(n.double.visible).toBe(true);
  });
});

describe('a whole night without ever calming down', () => {
  it('can still be finished', async () => {
    vi.resetModules();
    delete globalThis.neverLeft;
    const { n, me } = await startGame();
    me.isCalm = false;
    me.begin();
    for (const round of [1, 2, 3, 4]) {
      n.game.anxiety = 1;
      me.playRound(round % 3);
      expect(n.evidenceBook.count).toBe(round * 2);
    }
    expect(n.game).toMatchObject({ round: 5, anxiety: 0, mode: 'play' });
  });
});
