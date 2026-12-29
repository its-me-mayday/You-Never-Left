import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { nightAt, startGame } from '../support/start.js';

describe('rooms', () => {
  let n;
  let me;
  let $;
  beforeAll(async () => {
    ({ n, me, $ } = await startGame({ storage: { night: nightAt(2), evidence: [0, 1] } }));
  });

  const beginAt = (round, evidence = []) => {
    n.evidenceBook.reset();
    evidence.forEach((i) => n.evidenceBook.collect(i));
    n.game.mode = 'play';
    Object.assign(n.player, { x: -1.5, y: 0, z: 5.4, yaw: 0, pitch: 0, room: 0 });
    n.beginRound(round);
    me.wait(3);
  };

  /** Walks out of the room and through the next door, whatever is waiting there. */
  const leave = (room) => {
    const next = {
      1: [
        [-12, 0.9],
        [-12, -1],
      ],
      2: [
        [-9.3, -7],
        [-6.6, -7],
      ],
      3: [
        [11.6, -0.8],
        [11.6, 0.8],
      ],
    }[room];
    me.waitUntil(() => n.doors[room].o > 0.9, 30, 'the door');
    me.approach(...next[0], 0.4);
    me.walkTo(...next[1]);
  };

  it('resume where the night was left', () => {
    $('resume').click();
    me.wait(1);
    expect([n.game.round, n.game.phase, n.evidenceBook.count]).toEqual([2, 'walk', 2]);
  });

  it('start over when something was left behind', () => {
    beginAt(1);
    me.enter(1);
    me.wait(1);
    me.dealWithLight();
    me.wait(0.1);
    expect($('hudO').textContent).toContain('Ti manca la prova');
    for (let times = 1; times <= 4; times++) {
      leave(1);
      expect(n.player.room).toBe(1);
      expect(n.game).toMatchObject({ roomRepeats: times, repeats: times, lightsDone: 0 });
      expect(n.lostSelves.count).toBe(times);
      me.wait(2);
      expect(n.game.mode).toBe('play');
      n.drawFrame();
      if (times < 4) me.dealWithLight();
    }
  });

  it('let go once the evidence is found', () => {
    me.takeEvidence();
    me.dealWithLight();
    leave(1);
    expect(n.player.room).toBe(2);
    expect(n.game).toMatchObject({ roomRepeats: 0, repeats: 4 });
  });

  it.each([1, 2, 3, 4])('keep the lost selves in the pool in round %i', (round) => {
    beginAt(round, [0, 1, 4, 6]);
    n.game.lightsDone = 2;
    Object.assign(n.player, { x: -7.4, z: -7, room: 2 });
    n.enterRoom(3);
    expect(n.figures.slice(14).filter((f) => f.visible)).toHaveLength(4);
    me.wait(1);
    n.drawFrame();
  });

  it('start over in the empty pool with the water still up', () => {
    beginAt(3, [0, 1, 2, 3, 4]);
    n.game.lightsDone = 3;
    Object.assign(n.player, { x: 11.6, z: 0, y: 0, room: 3 });
    n.enterRoom(4);
    expect(n.player.room).toBe(3);
    me.wait(2);
    expect(n.switches[3].g.position.y).toBeLessThan(0);
    expect(n.evidenceAt(5)[1]).toBeLessThan(-2);
  });

  it('do not start again when walking back', () => {
    beginAt(1, [0]);
    n.enterRoom(1);
    n.game.lightsDone = 1;
    n.enterRoom(0);
    expect([n.player.room, n.game.phase]).toEqual([0, 'walk']);
  });

  it('close behind the player', () => {
    beginAt(1);
    me.enter(1);
    me.walkTo(-8, 4);
    me.wait(1);
    expect(n.doors[0].to).toBe(0);
    expect(n.canStandAt(-4, 4)).toBe(false);
  });

  describe('in the dark', () => {
    afterEach(() => (n.keys.KeyW = false));

    it('are full of people who come closer only when nobody looks', () => {
      beginAt(4, [0, 1, 2, 3, 4, 5]);
      me.enter(1);
      const figure = n.figures.find((f) => f.visible && f.move);
      const distance = () => Math.hypot(figure.position.x - n.player.x, figure.position.z - n.player.z);
      me.lookAt(figure.position.x, 1.3, figure.position.z);
      me.wait(1);
      const before = distance();
      me.wait(2);
      expect(distance()).toBeCloseTo(before);
      n.player.yaw += Math.PI;
      me.wait(2);
      expect(distance()).toBeLessThan(before - 0.5);
    });

    it('frighten the player who lets them arrive, without ending the game', () => {
      const { repeats } = n.game;
      const figure = n.figures.find((f) => f.visible && f.move);
      n.player.yaw = Math.atan2(figure.position.x - n.player.x, figure.position.z - n.player.z);
      me.waitUntil(
        () => {
          n.player.yaw = Math.atan2(figure.position.x - n.player.x, figure.position.z - n.player.z);
          return !figure.visible;
        },
        60,
        'being caught',
      );
      expect($('say').getAttribute('aria-label')).toContain('Ti ha trovato');
      expect(n.game).toMatchObject({ mode: 'play', repeats });
    });

    it('are safe once the light is on', () => {
      me.takeEvidence();
      me.dealWithLight();
      me.wait(2);
      const places = () => n.figures.filter((f) => f.visible).map((f) => [f.position.x, f.position.z]);
      const before = places();
      me.wait(2);
      expect(places()).toEqual(before);
    });
  });

  it('can be examined, and say different things as the night goes on', () => {
    const examine = (x, y, z, from, label) => {
      me.approach(...from, 0.3);
      me.wait(12);
      n.game.sayLeft = 0;
      me.lookAt(x, y, z);
      n.game.roomTime = 0;
      me.act(label);
      return $('say').getAttribute('aria-label');
    };
    beginAt(1);
    expect(examine(0.38, 1.7, 0.2, [0.3, 1.4], 'lift')).toContain('gatto');
    expect(examine(-1.5, 1.3, 6.8, [-1.5, 5.7], 'push')).toContain('ne hai 0 su 8');
    beginAt(3, [0, 1, 2, 3, 4, 5, 6, 7]);
    expect(examine(-1.5, 1.3, 6.8, [-1.5, 5.7], 'push')).toContain('vecchia di anni');
    expect(examine(1, 1.4, 1.4, [0.4, 2], 'knock')).toContain('seduto in cabina');
    beginAt(5, [0, 1, 2, 3, 4, 5, 6, 7]);
    expect(examine(1, 1.4, 1.4, [0.4, 2], 'knock')).toContain('vuota');
  });

  it.each([
    [
      0,
      -3.1,
      1.2,
      2.02,
      ['Accetta solo lire', 'Accetta solo lire', 'di nuovo al suo posto', 'di nuovo al suo posto'],
    ],
    [0, -2.9, 1.6, 0.2, 'foglio dei turni'],
    [0, -0.85, 1.7, 0.2, ['tutti barrati', 'tutti barrati', 'sono il 28', 'sono il 28']],
    [0, 0.38, 1.7, 0.2, 'gatto smarrito'],
    [0, -1.6, 1.4, 0.2, 'telefono a gettoni'],
    [0, -0.2, 2.4, 0.2, 'La lancetta trema'],
    [1, -8.8, 1.5, 6.8, ['imitarti', 'Ti dà le spalle', "Non c'è nessuno", 'dietro di te']],
    [1, -8, 1.3, 2.9, 'Armadietti'],
    [1, -9.65, 0.95, 6.65, 'Non è trasparente'],
    [2, -12.7, 1.3, -7.2, 'tenda di plastica'],
    [2, -13.7, 1.15, -4, 'manopola'],
    [3, 10.4, 0.5, -9, 'corsia 3'],
    [3, 6.9, 0.3, -4, ['sotto il bordo', 'sotto il bordo', 'dieci dita', 'sotto il bordo']],
    [4, 9.1, 1.4, 0.45, 'Ora 90'],
    [4, 13, 1.8, 1.4, 'La ventola gira'],
    [4, 9.4, 1.2, 5.8, 'La pompa è spenta'],
  ])('let the player examine what is in room %i at %f, %f, %f', (room, x, y, z, expected) => {
    for (const round of [1, 2, 3, 4]) {
      beginAt(round, [0, 1, 2, 3, 4, 5, 6, 7]);
      n.game.timers.clear();
      n.game.sayLeft = 0;
      // One step back from the thing, towards the middle of the room.
      const { x0, x1, z0, z1 } = n.rooms[room];
      const [dx, dz] = [(x0 + x1) / 2 - x, (z0 + z1) / 2 - z];
      // The block is on the edge of the pool, whose middle is water.
      const k = (room === 3 ? -1.5 : 1.5) / Math.hypot(dx, dz);
      Object.assign(n.player, { x: x + dx * k, z: z + dz * k, y: 0, room });
      me.lookAt(x, y, z);
      const { action, label } = n.findAction() ?? {};
      if (label === 'action.buyDrink') return;
      expect([room, round, label.split('.')[0], action]).toEqual([room, round, 'action', undefined]);
      n.findAction().run();
      expect($('say').getAttribute('aria-label')).toContain([expected].flat()[round - 1] ?? expected);
    }
  });

  it('have different papers on the walls in every round', () => {
    const papers = (round) => {
      beginAt(round, [0, 1, 2, 3, 4, 5, 6, 7]);
      return [...n.rooms[0].board, n.rooms[0].calendar, n.rooms[0].cat].map((paper) => {
        let texts = '';
        paper.traverse(({ material }) => {
          const context = material?.map?.image?.getContext?.('2d');
          if (context) texts += [...context.texts].join('|');
        });
        return texts;
      });
    };
    const rounds = [1, 2, 3, 4, 5].map(papers);
    const changes = rounds[0].map((_, i) => new Set(rounds.map((round) => round[i])).size);
    // The calendar alone shows the second round only by crossing out today.
    expect(changes).toEqual([5, 5, 5, 5, 5, 4, 5]);
  });

  it('show one body in the mirror, with two arms', () => {
    beginAt(1);
    Object.assign(n.player, { x: -8.8, z: 5, y: 0, room: 1, yaw: Math.PI });
    me.wait(1);
    const hands = n.handsInView();
    expect(hands.length).toBeGreaterThan(0);
    const show = n.hideFromMirrors();
    expect(n.handsInView()).toEqual([]);
    show();
    expect(n.handsInView()).toEqual(hands);
    n.drawFrame();
    expect(n.handsInView()).toEqual(hands);
    expect(n.playerBody.torch.isWorn).toBe(true);
    expect(n.playerBody.torch.visible).toBe(false);
  });

  it('never say where things are', () => {
    beginAt(1);
    me.enter(1);
    n.game.roomTime = 200;
    me.wait(1);
    const written = ['hudT', 'hudG', 'hudO', 'sig']
      .map((id) => `${$(id).textContent} ${$(id).getAttribute('aria-label')}`)
      .join(' ');
    expect(written).not.toMatch(/[▲▼◄►]|VICINA/);
    $('menuB').click();
    expect($('diary').textContent).toContain('Pagina mancante.');
    expect($('diary').textContent).not.toMatch(/docce|spogliatoio|vasca|pompe/);
    $('cont').click();
  });
});
