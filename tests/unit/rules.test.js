import { describe, expect, it, vi } from 'vitest';
import { ROOM } from '../../src/domain/building.js';
import { spellDuration } from '../../src/domain/duration.js';
import { EVIDENCE, EvidenceBook, evidencePosition } from '../../src/domain/evidence.js';
import { fearLevel } from '../../src/domain/fear.js';
import { addToTotals, emptyTotals, Habits, longestStop, longestStopsIn } from '../../src/domain/habits.js';
import { Mode, ModeMachine } from '../../src/domain/mode-machine.js';
import * as objective from '../../src/domain/objective.js';
import { GREETINGS, phoneDialogue, SWIMMERS } from '../../src/domain/phone-dialogue.js';
import { endingTexts, Ending, rate, reportRows } from '../../src/domain/report.js';
import { clarityAfter, Crossing, repeatLine, resolveCrossing } from '../../src/domain/room-rules.js';
import { isLightOnAtStart, LAST_ROUND, reflectionLag, roundCard } from '../../src/domain/rounds.js';
import { translator } from '../../src/i18n/index.js';

describe('evidence', () => {
  it('is spread two for each of the first four rounds, never in the lobby', () => {
    expect([1, 2, 3, 4].map((round) => EVIDENCE.filter((e) => e.round === round).length)).toEqual([
      2, 2, 2, 2,
    ]);
    expect(EVIDENCE.every((e) => e.room !== ROOM.LOBBY)).toBe(true);
  });

  it('is collected in a book that can be saved', () => {
    const book = new EvidenceBook([0]);
    book.collect(3);
    book.collect(3);
    expect([book.count, book.missing, book.isComplete]).toEqual([2, 6, false]);
    expect(new EvidenceBook(JSON.parse(JSON.stringify(book))).has(3)).toBe(true);
    EVIDENCE.forEach((_, i) => book.collect(i));
    expect(book.isComplete).toBe(true);
    book.reset();
    expect(book.count).toBe(0);
    expect(() => book.collect(8)).toThrow(RangeError);
  });

  it('is missing in a room only from its round on, and until found', () => {
    const book = new EvidenceBook();
    const nametag = EVIDENCE.findIndex((e) => e.id === 'nametag');
    book.collect(0);
    expect(book.isMissingIn(ROOM.CHANGING, 2)).toBe(false);
    expect(book.isMissingIn(ROOM.CHANGING, 3)).toBe(true);
    expect([book.isLyingAround(nametag, 2), book.isLyingAround(nametag, 3)]).toEqual([false, true]);
  });

  it('may be on the bottom of the empty pool', () => {
    const watch = EVIDENCE.find((e) => e.id === 'watch');
    expect(evidencePosition(watch, true)).toBe(watch.drainedAt);
    expect(evidencePosition(watch, false)).toBe(watch.at);
    expect(evidencePosition(EVIDENCE[0], true)).toBe(EVIDENCE[0].at);
  });
});

describe('going through a door', () => {
  const cross = (to, lightsDone, hasLeftEvidence = false) =>
    resolveCrossing({ to, lightsDone, hasLeftEvidence });

  it('begins the next room', () => expect(cross(2, 1)).toBe(Crossing.ENTER));
  it('starts the room over when evidence was left behind', () => {
    expect(cross(2, 1, true)).toBe(Crossing.REPEAT);
    expect(cross(0, 4, true)).toBe(Crossing.REPEAT);
  });
  it('never repeats the lobby', () => expect(cross(1, 0, true)).toBe(Crossing.ENTER));
  it('rings the phone at the end of the round', () => expect(cross(0, 4)).toBe(Crossing.PHONE));
  it('does nothing when walking back', () => {
    expect(cross(1, 2)).toBe(Crossing.NOTHING);
    expect(cross(0, 0)).toBe(Crossing.NOTHING);
  });

  it('makes it impossible to reach the last round without all the evidence', () => {
    const book = new EvidenceBook();
    const letThrough = (room, round) =>
      cross(room === 4 ? 0 : room + 1, room, book.isMissingIn(room, round)) !== Crossing.REPEAT;
    for (let round = 1; round < LAST_ROUND; round++) {
      for (let room = 1; room <= 4; room++) {
        while (!letThrough(room, round)) {
          book.collect(EVIDENCE.findIndex((e, i) => e.room === room && book.isLyingAround(i, round)));
        }
      }
    }
    expect(book.isComplete).toBe(true);
  });

  it('clouds the mind a little more each time, up to a point', () => {
    expect([1, 2, 3, 4, 9].map(clarityAfter)).toEqual(
      [0.8, 0.6, 0.4, 0.3, 0.3].map((n) => expect.closeTo(n)),
    );
    expect([1, 4, 9].map(repeatLine)).toEqual(['repeat.line1', 'repeat.line4', 'repeat.line4']);
  });
});

describe('rounds', () => {
  it('turn the lights around in the fourth', () => {
    expect([isLightOnAtStart(1, 2), isLightOnAtStart(4, 2), isLightOnAtStart(4, 0)]).toEqual([
      true,
      false,
      true,
    ]);
  });
  it('have a card and a reflection', () => {
    expect(roundCard(3)).toEqual({ title: 'round.title3', text: 'round.card3' });
    expect(reflectionLag(1)).toBe(0);
    expect(reflectionLag(3)).toBeGreaterThan(reflectionLag(2));
  });
});

describe('ModeMachine', () => {
  it('follows the allowed changes', () => {
    const machine = new ModeMachine();
    machine.changeTo(Mode.CALL);
    machine.changeTo(Mode.PLAY);
    expect(machine.current).toBe(Mode.PLAY);
    expect([machine.is(Mode.HOME, Mode.PLAY), machine.is(Mode.END)]).toEqual([true, false]);
  });
  it('refuses the others, or only reports them', () => {
    expect(() => new ModeMachine().changeTo(Mode.END)).toThrow('home -> end');
    const report = vi.fn();
    const lenient = new ModeMachine(report);
    lenient.changeTo(Mode.READ);
    expect(report).toHaveBeenCalledWith(Mode.HOME, Mode.READ);
    expect(lenient.current).toBe(Mode.READ);
  });
  it('has no dead ends', () => {
    for (const mode of Object.values(Mode)) {
      const machine = new ModeMachine(() => {});
      machine.changeTo(mode);
      expect(Object.values(Mode).some((next) => next !== mode && machine.canChangeTo(next))).toBe(true);
    }
  });
});

describe('habits', () => {
  const at = (changes) => ({
    time: 0,
    x: 0,
    z: 0,
    yaw: 0,
    room: 1,
    moved: 0,
    isWatchingSomeone: false,
    ...changes,
  });

  it('notice a pause only when it is long, and measure it', () => {
    const habits = new Habits();
    for (let i = 1; i <= 5; i++) habits.observe(1, at({ time: i, x: 3 }));
    habits.observe(1, at({ time: 6, moved: 1 }));
    habits.observe(1, at({ time: 7 }));
    expect(habits.stops).toEqual([[3, 0, 1, 5]]);
    expect([habits.still, habits.standingFor]).toEqual([6, 1]);
    habits.observe(3, at({ time: 10, room: 2 }));
    expect(habits.stops).toHaveLength(2);
  });

  it('count a sudden turn once', () => {
    const habits = new Habits();
    habits.observe(0.5, at({ time: 0.5 }));
    habits.observe(0.5, at({ time: 1, yaw: 3 }));
    habits.observe(0.5, at({ time: 1.5, yaw: 3 }));
    expect(habits.lookBacks).toBe(1);
    for (let time = 2; time < 6; time += 0.5) habits.observe(0.5, at({ time, yaw: 3 }));
    habits.observe(0.5, at({ time: 6, yaw: 0 }));
    expect(habits.lookBacks).toBe(2);
  });

  it('ignore a slow turn', () => {
    const habits = new Habits();
    for (let i = 0; i < 40; i++) habits.observe(0.5, at({ time: i / 2, yaw: i / 5 }));
    expect(habits.lookBacks).toBe(0);
  });

  it('measure the time spent watching someone', () => {
    const habits = new Habits();
    habits.observe(2, at({ isWatchingSomeone: true }));
    habits.observe(2, at({ time: 2 }));
    expect(habits.watching).toBe(2);
  });

  it('are summed up over the night, keeping the latest pauses', () => {
    const round = { ...emptyTotals(), duration: 60, still: 5, lookBacks: 2, watching: 3 };
    round.stops = Array.from({ length: 50 }, (_, i) => [i, 0, 1, i]);
    const totals = addToTotals(addToTotals(emptyTotals(), round), round);
    expect(totals).toMatchObject({ duration: 120, still: 10, lookBacks: 4, watching: 6 });
    expect(totals.stops).toHaveLength(60);
  });

  it('know the longest pauses', () => {
    const stops = [
      [0, 0, 1, 3],
      [0, 0, 2, 9],
      [0, 0, 1, 5],
    ];
    expect(longestStop(stops)).toBe(stops[1]);
    expect(longestStop([])).toBeNull();
    expect(longestStopsIn(stops, 1)).toEqual([stops[2], stops[0]]);
  });
});

describe('fear', () => {
  const calm = { clarity: 1, isWatchingSomeone: false, round: 1, light: 1 };
  it('goes from nothing to its limit', () => {
    expect(fearLevel(calm)).toBe(0);
    expect(fearLevel({ clarity: 0, isWatchingSomeone: true, round: 5, light: 0 })).toBe(1);
  });
  it('grows with each reason', () => {
    for (const reason of [{ clarity: 0.5 }, { isWatchingSomeone: true }, { round: 2 }, { light: 0 }]) {
      expect(fearLevel({ ...calm, ...reason })).toBeGreaterThan(0);
    }
  });
});

describe('the objective', () => {
  const now = (changes) => ({
    phase: 'walk',
    isSeated: false,
    round: 1,
    room: ROOM.CHANGING,
    x: -9,
    z: 4,
    lightsDone: 0,
    isEvidenceHere: false,
    isDoubleAhead: false,
    isInBasin: false,
    switchAt: [-11, 0],
    ...changes,
  });
  const inPool = { room: ROOM.POOL, lightsDone: 2, x: -6, z: -2 };

  it.each([
    ['trySealedDoor', { phase: 'sealed' }],
    ['speak', { isSeated: true, phase: 'dial' }],
    ['watch', { isSeated: true, phase: 'seat' }],
    ['answer', { phase: 'ring' }],
    ['leaveOrStay', { phase: 'booth' }],
    ['goToChanging', { room: ROOM.LOBBY }],
    ['backToLobby', { room: ROOM.LOBBY, lightsDone: 4 }],
    ['evidenceLeft', { isEvidenceHere: true, lightsDone: 1 }],
    ['findThenLightOff', { isEvidenceHere: true }],
    ['findThenLightOn', { isEvidenceHere: true, round: 4 }],
    ['findAndFollow', { ...inPool, isEvidenceHere: true, round: 2, isDoubleAhead: true }],
    ['backToLobby', { room: ROOM.PUMPS, lightsDone: 4 }],
    ['goToShowers', { lightsDone: 1 }],
    ['goToPool', { room: ROOM.SHOWERS, lightsDone: 2 }],
    ['goToPumps', { room: ROOM.POOL, lightsDone: 3 }],
    ['lightOnAndWatch', { round: 4 }],
    ['countSwimmers', { ...inPool, round: 4 }],
    ['goDownIntoPool', { ...inPool, round: 3 }],
    ['reachRedLight', { ...inPool, round: 3, isInBasin: true }],
    ['follow', { ...inPool, round: 2, isDoubleAhead: true }],
    ['lightOff', {}],
  ])('is "%s" at the right time', (key, changes) => {
    expect(objective.describeObjective(now(changes))).toBe(`objective.${key}`);
    expect(translator.text(`objective.${key}`)).toBeTruthy();
  });

  it.each([
    ['the street door', { phase: 'sealed' }, [-1.5, 6.8]],
    ['the street door at the end', { phase: 'booth' }, [-1.5, 6.8]],
    ['nothing while the phone rings', { phase: 'ring' }, null],
    ['nothing behind the double', { isDoubleAhead: true }, null],
    ['the switch', {}, [-11, 0]],
    ['the shallow end of the empty pool', { ...inPool, round: 3 }, [-3.6, -9]],
    ['the switch from inside the pool', { ...inPool, round: 3, x: 2, z: -9 }, [-11, 0]],
    ['the next door', { lightsDone: 1 }, [-12, 0]],
    ['the door home', { room: ROOM.PUMPS, lightsDone: 4 }, [4, expect.closeTo(5.2)]],
    ['nothing from a room without that door', { room: ROOM.LOBBY, lightsDone: 2 }, null],
  ])('points at %s', (_, changes, target) => {
    expect(objective.objectiveTarget(now(changes))).toEqual(target);
  });

  it('says which way to turn', () => {
    const direction = (yaw) => objective.describeDirection({ x: 0, z: 0, yaw }, [0, -5]);
    expect([0, 3, -1, 1].map(direction)).toEqual(
      ['ahead', 'behind', 'left', 'right'].map((d) => `direction.${d}`),
    );
  });

  it('waits before showing the way, except where it is unusual', () => {
    expect(objective.secondsBeforeArrow(now())).toBe(22);
    expect(objective.secondsBeforeArrow(now({ ...inPool, round: 3 }))).toBe(5);
    expect(objective.secondsBeforeArrow(now({ phase: 'sealed' }))).toBe(0);
    expect(objective.secondsBeforeArrow(now({ phase: 'booth' }))).toBe(0);
  });

  it('shows more bars closer to the evidence', () => {
    expect([Infinity, 9, 8.9, 5, 0].map(objective.evidenceSignal)).toEqual([0, 0, 1, 3, 5]);
  });
});

describe('the phone', () => {
  const habits = (changes) => ({ ...emptyTotals(), ...changes });
  const lines = (round, changes = {}, context = {}) =>
    phoneDialogue(round, { habits: habits(changes), lostSelves: 0, ...context });
  const key = (message) => message.key ?? message;
  const everyMessage = (dialogue) =>
    dialogue.flatMap((line) =>
      line.question ? [line.question, ...line.options.flatMap((o) => [o.text, ...o.replies])] : [line],
    );

  it('says the first time what it always says, then what the player told the double', () => {
    expect(lines(1)[0]).toBe('phone.firstNight');
    expect(lines(1, {}, { greeting: GREETINGS[1] })[0]).toBe('phone.dontTurn');
    expect(lines(1, {}, { greeting: 'an old save' })[0]).toBe('phone.firstNight');
  });

  it('remembers where the player stood still', () => {
    expect(key(lines(1, { stops: [[0, 0, 3, 7]] })[2])).toBe('phone.stopped3');
    expect(lines(1, { stops: [[0, 0, 3, 2.5]] })[2]).toBe('phone.neverStopped');
  });

  it('knows when the player lies about turning around', () => {
    const answer = (lookBacks) => lines(1, { lookBacks })[3].options[2].replies.map(key);
    expect(answer(2)).toEqual(['phone.turned', 'phone.counted']);
    expect(answer(0)).toEqual(['phone.true', 'phone.heDid']);
  });

  it('knows whether he was watched, and whether the player turned', () => {
    expect(key(lines(2, { watching: 4 })[2].options[2].replies[0])).toBe('phone.watched');
    expect(lines(2)[2].options[2].replies).toEqual(['phone.heSawYou']);
    expect(key(lines(2, { lookBacks: 1 }).at(-1))).toBe('phone.learning');
    expect(lines(2).at(-1)).toBe('phone.neverTurned');
  });

  it('counts the lost selves among those in the water', () => {
    const options = (lostSelves) => lines(4, {}, { lostSelves })[1].options.map((o) => o.text);
    expect(options(0)).toEqual([SWIMMERS - 1, SWIMMERS, SWIMMERS + 1].map((n) => `number.${n}`));
    expect(options(3)[1]).toBe('number.15');
    expect(options(50)).toEqual(['number.19', 'number.20', 'number.21']);
  });

  it.each([1, 2, 3, 4])('has only texts that exist after round %i', (round) => {
    for (const changes of [{}, { lookBacks: 1, watching: 90, duration: 61, stops: [[0, 0, 0, 5]] }]) {
      for (const message of everyMessage(lines(round, changes)))
        expect(translator.text(message)).toBeTruthy();
    }
  });

  it('does not ring after the last round', () => {
    expect(() => lines(5)).toThrow(RangeError);
    expect(() => lines(0)).toThrow(RangeError);
  });
});

describe('the report', () => {
  it('spells durations', () => {
    const text = (seconds) => translator.text(spellDuration(seconds));
    translator.setLanguage('en');
    expect([1, 45, 60, 125, 59.6].map(text)).toEqual([
      '1 second',
      '45 seconds',
      '1 minute',
      '2 minutes and 5 seconds',
      '1 minute',
    ]);
  });

  it('rates only those who got out', () => {
    expect([0, 1, 3, 4].map((repeats) => rate(Ending.ESCAPED, repeats))).toEqual(['S', 'A', 'A', 'B']);
    expect(rate(Ending.STAYED, 0)).toBe('C');
  });

  it('has a value for every row', () => {
    const rows = reportRows({ ending: Ending.ESCAPED, totals: emptyTotals(), evidenceCount: 8, repeats: 1 });
    const texts = rows.map((row) => row.map((message) => translator.text(message)));
    expect(texts).toContainEqual(['Evidence', '8 of 8']);
    expect(texts.at(-1)).toEqual(['Rating', 'A']);
  });

  it('tells the two endings apart', () => {
    expect(endingTexts(Ending.ESCAPED).title).toBe('ending.titleGood');
    expect(endingTexts(Ending.STAYED).title).toBe('ending.titleBad');
  });
});
