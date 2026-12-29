import { beforeAll, describe, expect, it, vi } from 'vitest';
import { codeOf, seedOfDay } from '../../src/domain/night-code.js';
import { NIGHT_RULES, planNight } from '../../src/domain/night-plan.js';
import { startGame } from '../support/start.js';

/** The first number that gives a night like this. */
const seedWith = (accept) => {
  for (let seed = 1; ; seed++) if (accept(planNight(seed))) return seed;
};
const fresh = (options) => {
  vi.resetModules();
  delete globalThis.neverLeft;
  return startGame(options);
};
const enterWith = ({ $ }, seed) => {
  $('more').click();
  $('code').value = codeOf(seed);
  $('friend').requestSubmit();
};

describe('the other nights', () => {
  let n;
  let me;
  let $;
  let browser;
  beforeAll(async () => ({ n, me, $, browser } = await fresh({ storage: { endings: ['B'] } })));

  it('are behind a button of the title screen', () => {
    $('more').click();
    expect([$('home').hidden, $('nights').hidden, $('playNext').hidden]).toEqual([true, false, false]);
    expect($('nextT').textContent).toBe('Notte 2');
    expect($('archiveP').textContent).toContain('Ancora nessuno');
    n.translator.setLanguage('en');
    expect($('nextT').textContent).toBe('Night 2');
    n.translator.setLanguage('it');
    $('nightsBack').click();
    expect([$('home').hidden, $('nights').hidden]).toEqual([false, true]);
  });

  it('begin without the welding, with a rule', () => {
    $('more').click();
    $('playNext').click();
    expect($('callP').getAttribute('aria-label')).toBe('Notte 2');
    me.listen();
    me.waitUntil(() => n.game.mode === 'play', 10);
    expect(n.game).toMatchObject({ step: 1, phase: 'walk', round: n.tonight.plan.order[0] });
    me.wait(0.1);
    expect($('hudT').textContent).toBe('SCOPRI CHI È RIMASTO');
    expect($('hudG').textContent).toContain('Giro 1 di 5');
  });

  it.each([1, 2, 3, 4])('can be played to the end, round %i', (step) => {
    expect(n.game.round).toBe(n.tonight.plan.order[step - 1]);
    me.playRound(0);
    expect(n.evidenceBook.count).toBe(step * 2);
    expect(n.game.repeats).toBe(0);
    n.drawFrame();
  });

  it('end by opening the door to someone', () => {
    const { first, last } = n.tonight.plan.person;
    me.wait(0.1);
    expect($('hudO').textContent).toBe('> Apri la porta sulla strada');
    expect(n.figures[0].visible).toBe(true);
    me.approach(3.2, 2.9, 1.6);
    me.wait(0.1);
    expect(n.game.actionLabel).not.toBe('action.stayInBooth');
    me.approach(-1.5, 6.4, 1.2);
    me.act('useKey');
    me.listen();
    expect(n.game.mode).toBe('end');
    expect($('endT').textContent).toBe(`${first} è fuori`);
    expect($('stats').textContent).toContain(`${first} ${last}`);
    expect($('share').textContent).toContain(codeOf(n.tonight.plan.seed));
    expect([$('again').hidden, $('next').hidden, $('copy').hidden]).toEqual([true, false, false]);
    expect($('next').textContent).toBe('Notte 3');
  });

  it('can be sent to a friend, with or without a clipboard', async () => {
    $('copy').click();
    await Promise.resolve();
    expect($('share').textContent).toContain('?night=');
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { ...browser.window?.navigator, clipboard: { writeText } });
    $('copy').click();
    await new Promise((resolve) => setTimeout(resolve));
    vi.unstubAllGlobals();
    expect(writeText.mock.calls[0][0]).toMatch(/night=[0-9A-Z]{3}-[0-9A-Z]{3}&t=\d+$/);
    expect($('share').textContent).toBe('Copiato. Incollalo dove vuoi.');
  });

  it('are remembered, and the double learns the way', () => {
    expect(n.memory.route.length).toBeGreaterThan(40);
    $('titolo').click();
    expect($('memo').textContent).toBe('Finali visti: 1 su 2.');
    $('more').click();
    expect($('archive').children).toHaveLength(1);
    expect($('archiveP').textContent).toContain('1 persona');
    $('playNext').click();
    expect(n.evidenceBook.count).toBe(0);
    expect($('callP').getAttribute('aria-label')).toBe('Notte 3');
  });
});

describe('the night of a friend', () => {
  const seed = seedWith(({ rule }) => rule === 'tea');

  it('opens from a link, with the time to beat', async () => {
    const { n, me, $ } = await fresh({ url: `http://localhost/?debug&night=${codeOf(seed)}&t=99999` });
    expect($('nights').hidden).toBe(false);
    expect($('playNext').hidden).toBe(true);
    expect($('friendP').textContent).toContain('Scrivi il suo codice');
    expect($('code').value).toBe(codeOf(seed));
    $('friend').requestSubmit();
    me.listen();
    expect(n.tonight).toMatchObject({ kind: 'friend', plan: { seed } });
    me.waitUntil(() => n.game.mode === 'play', 10);
    expect(n.equipment.sips).toBe(1);
  });

  it.each([
    [1, 'Non ancora'],
    [80000, 'battuto'],
  ])('says who was faster than %i seconds', async (seconds, words) => {
    const { n, $, me } = await fresh({ url: `http://localhost/?debug&night=${codeOf(seed)}&t=${seconds}` });
    expect($('friendP').textContent).toContain('Tocca a te');
    $('friend').requestSubmit();
    me.listen();
    me.waitUntil(() => n.game.mode === 'play', 10);
    n.game.totals = { duration: 60, still: 0, lookBacks: 0, watching: 0, stops: [] };
    for (let i = 0; i < 8; i++) n.evidenceBook.collect(i);
    n.beginRound(5);
    Object.assign(n.player, { x: -1.5, z: 5.8, room: 0 });
    me.act('useKey');
    me.listen();
    expect($('share').textContent).toContain(words);
  });

  it('hides everything in the same places for both', async () => {
    const places = [];
    for (const storage of [{}, { searches: { 0: 4, 3: 2 } }]) {
      const game = await fresh({ storage });
      enterWith(game, seed);
      places.push(JSON.stringify(game.n.hiding.current));
    }
    expect(places[0]).toBe(places[1]);
  });

  it('does not begin with a wrong code', async () => {
    const { n, $ } = await fresh();
    $('more').click();
    $('code').value = 'boh';
    $('friend').requestSubmit();
    expect($('codeError').textContent).toContain('non apre niente');
    expect(n.game.mode).toBe('home');
  });
});

describe('the night of the day', () => {
  it('is drawn from the date, and says when it is done', async () => {
    const { n, me, $ } = await fresh();
    $('more').click();
    $('playDaily').click();
    expect(n.tonight.plan.seed).toBe(seedOfDay(new Date()));
    expect($('callP').getAttribute('aria-label')).toBe('La notte del giorno');
    me.listen();
    me.waitUntil(() => n.game.mode === 'play', 10);
    n.beginRound(5);
    Object.assign(n.player, { x: -1.5, z: 5.8, room: 0 });
    me.act('useKey');
    me.listen();
    $('titolo').click();
    $('more').click();
    expect($('dailyP').textContent).toContain('hai già fatto uscire');
  });
});

describe('an interrupted night', () => {
  it('goes on from its round, with the same person', async () => {
    const seed = seedWith(({ order }) => order[1] === 4);
    const { n, me, $ } = await fresh({
      storage: { night: { round: 2, repeats: 0, recordings: {}, totals: null, kind: 'next', seed } },
    });
    expect($('resume').textContent).toBe('Riprendi dal giro 2');
    $('resume').click();
    me.wait(1);
    expect(n.game).toMatchObject({ step: 2, round: 4 });
    expect(n.tonight.plan.seed).toBe(seed);
    // The story can still be started from the title.
    $('menuB').click();
    expect($('where').textContent).toContain('Stanotte');
    $('quit').click();
    $('start').click();
    expect(n.tonight).toMatchObject({ kind: 'story', plan: null });
  });
});

describe('a pool that has learned', () => {
  it('says so', async () => {
    const { me, n, $ } = await fresh({ storage: { endings: ['B'], searches: { 0: 5, 1: 5, 2: 5 } } });
    const { kind } = n.HIDING_PLACES[0];
    $('more').click();
    $('playNext').click();
    const said = [];
    me.waitUntil(() => {
      said.push($('callP').getAttribute('aria-label'));
      return n.game.mode !== 'call';
    }, 60);
    expect(said).toContain(n.translator.text(`night.learned.${kind}`));
  });
});

describe('the rule of the night', () => {
  const during = async (rule, theme = 1) => {
    const game = await fresh();
    enterWith(
      game,
      seedWith((plan) => plan.rule === rule && plan.order[0] === theme),
    );
    game.me.listen();
    game.me.waitUntil(() => game.n.game.mode === 'play', 10);
    game.me.enter(1);
    return game;
  };

  it.each(NIGHT_RULES)('does not stop anybody from finishing a round: %s', async (rule) => {
    const { me, n } = await during(rule);
    me.wait(20);
    n.drawFrame();
    expect(n.game.mode).toBe('play');
  });

  it('empties the torch, until the next room', async () => {
    const { me, n } = await during('torch');
    me.wait(60);
    expect(n.view.torch).toBeLessThan(0.3);
    n.beginRound(2);
    expect(n.view.torch).toBe(1);
  });

  it('makes the mirror lie', async () => {
    const { me, n } = await during('mirrors');
    const seen = new Set();
    for (let i = 0; i < 60; i++) {
      me.wait(1);
      seen.add([n.view.reflectionLag, n.view.mirrorTurnsBack, n.view.noReflection].join());
    }
    expect(seen.size).toBeGreaterThan(2);
  });

  it('moves the switches', async () => {
    const { me, n } = await during('switches');
    const { position } = n.switches[1].g;
    const places = new Set();
    for (let i = 0; i < 60; i++) {
      n.player.yaw += 1.2;
      me.wait(1);
      places.add(`${position.x},${position.z}`);
    }
    expect(places.size).toBeGreaterThan(1);
  });

  it('makes the rooms lean', async () => {
    const { me, n } = await during('leaning');
    me.waitUntil(() => Math.abs(n.view.tilt) > 0.1, 15);
  });

  it('makes nerves raw', async () => {
    const rise = async (rule) => {
      const { me, n } = await during(rule);
      me.isCalm = false;
      n.game.scene = null;
      n.game.timers.clear();
      n.game.anxiety = 0;
      me.wait(10);
      return n.game.anxiety;
    };
    expect(await rise('nerves')).toBeGreaterThan(1.8 * (await rise('tea')));
  });

  it('leaves a guest in each room, whose head follows', async () => {
    const { me, n } = await during('company');
    const guest = n.figures[13];
    expect(guest.visible).toBe(true);
    const { x, z } = guest.position;
    Object.assign(n.player, { x: -5, z: 2 });
    me.wait(2);
    const before = guest.head.rotation.y;
    Object.assign(n.player, { x: -13, z: 2 });
    me.wait(2);
    expect(guest.head.rotation.y).not.toBeCloseTo(before, 1);
    expect([guest.position.x, guest.position.z]).toEqual([x, z]);
  });

  it('walks behind whoever walks', async () => {
    const { me, n } = await during('followed');
    me.walkTo(-12, 4, 0.3, 20);
    me.walkTo(-6, 4, 0.3, 20);
    expect(n.game.mode).toBe('play');
  });
});
