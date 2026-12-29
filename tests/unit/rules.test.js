import { describe, expect, it, vi } from 'vitest';
import {
  RESTLESS_LEVEL,
  anxietyBars,
  anxietyRate,
  changeAnxiety,
  restlessPause,
} from '../../src/domain/anxiety.js';
import { ROOM } from '../../src/domain/building.js';
import { spellDuration } from '../../src/domain/duration.js';
import { Equipment, SIPS, SIP_RELIEF, TAPE_RELIEF, TAPE_SECONDS } from '../../src/domain/equipment.js';
import { EVIDENCE, EvidenceBook } from '../../src/domain/evidence.js';
import { fearLevel } from '../../src/domain/fear.js';
import { addToTotals, emptyTotals, Habits, longestStop, longestStopsIn } from '../../src/domain/habits.js';
import { HIDING_PLACES, hideEvidence, isValidHiding } from '../../src/domain/hiding-places.js';
import { BREATH_RELIEF, Breathing } from '../../src/domain/breathing.js';
import { composeTape, SONGS } from '../../src/domain/tape-music.js';
import { Weighted, portion, smootherstep, throughPoints } from '../../src/domain/math.js';
import { Mode, ModeMachine } from '../../src/domain/mode-machine.js';
import { followVelocity } from '../../src/domain/movement.js';
import * as objective from '../../src/domain/objective.js';
import { GREETINGS, phoneDialogue, SWIMMERS } from '../../src/domain/phone-dialogue.js';
import { endingTexts, Ending, rate, reportRows } from '../../src/domain/report.js';
import { Crossing, repeatLine, resolveCrossing } from '../../src/domain/room-rules.js';
import { seededRandom } from '../../src/domain/rng.js';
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

  it('is hidden somewhere else every night, one thing in each place, always in its own room', () => {
    const nights = Array.from({ length: 40 }, (_, seed) => hideEvidence(seededRandom((seed + 1) * 7919191)));
    for (const hiding of nights) {
      expect(isValidHiding(JSON.parse(JSON.stringify(hiding)))).toBe(true);
      expect(new Set(hiding.dry).size).toBe(EVIDENCE.length);
      hiding.dry.forEach((place, i) => {
        expect(HIDING_PLACES[place].room).toBe(EVIDENCE[i].room);
        expect(HIDING_PLACES[place].isInBasin).toBeFalsy();
      });
      const sunk = EVIDENCE.findIndex((e) => e.sinks);
      expect(HIDING_PLACES[hiding.basin[sunk]].isInBasin).toBe(true);
      expect(hiding.basin.filter((place) => place !== null)).toHaveLength(1);
    }
    expect(new Set(nights.map(({ dry }) => dry[0])).size).toBeGreaterThan(4);
  });

  it('does not trust a hiding from another version', () => {
    const good = hideEvidence(seededRandom(3));
    expect(isValidHiding(null)).toBe(false);
    expect(isValidHiding({ dry: good.dry })).toBe(false);
    expect(isValidHiding({ ...good, dry: good.dry.map(() => 99) })).toBe(false);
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

  it('is commented on, up to a point', () => {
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
  const calm = { anxiety: 0, isWatchingSomeone: false, round: 1, light: 1 };
  it('goes from nothing to its limit', () => {
    expect(fearLevel(calm)).toBe(0);
    expect(fearLevel({ anxiety: 1, isWatchingSomeone: true, round: 5, light: 0 })).toBe(1);
  });
  it('grows with each reason', () => {
    for (const reason of [{ anxiety: 0.5 }, { isWatchingSomeone: true }, { round: 2 }, { light: 0 }]) {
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
    lightsDone: 0,
    isEvidenceHere: false,
    isDoubleAhead: false,
    ...changes,
  });
  const inPool = { room: ROOM.POOL, lightsDone: 2 };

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
    ['findSwitch', { ...inPool, round: 3 }],
    ['follow', { ...inPool, round: 2, isDoubleAhead: true }],
    ['lightOff', {}],
  ])('is "%s" at the right time', (key, changes) => {
    expect(objective.describeObjective(now(changes))).toBe(`objective.${key}`);
    expect(translator.text(`objective.${key}`)).toBeTruthy();
  });
});

describe('anxiety', () => {
  const calm = { round: 1, light: 1, isWatchingSomeone: false };
  it('grows with each reason, and only so far', () => {
    for (const reason of [{ round: 2 }, { light: 0 }, { isWatchingSomeone: true }]) {
      expect(anxietyRate({ ...calm, ...reason })).toBeGreaterThan(anxietyRate(calm));
    }
    expect([changeAnxiety(0.9, 0.5), changeAnxiety(0.1, -0.5)]).toEqual([1, 0]);
  });
  it('leaves at least a few minutes of quiet in the first round', () => {
    expect(RESTLESS_LEVEL / anxietyRate(calm)).toBeGreaterThan(60);
  });
  it('makes things happen more and more often', () => {
    const pauses = [0, RESTLESS_LEVEL, 0.5, 1].map(restlessPause);
    expect(pauses[0]).toBe(pauses[1]);
    expect(pauses[1]).toBeGreaterThan(pauses[2]);
    expect(pauses[2]).toBeGreaterThan(pauses[3]);
  });
  it('fits in five bars', () => expect([0, 0.04, 0.3, 1].map(anxietyBars)).toEqual([0, 0, 2, 5]));
});

describe('what the caretaker carries', () => {
  it('has a few sips, and more in the next round', () => {
    const kit = new Equipment(1);
    expect(kit.sip()).toBe(SIP_RELIEF);
    expect(kit.sip()).toBe(0);
    kit.refill();
    expect(kit.sips).toBe(SIPS);
  });
  it('has a tape that calms while it plays, then needs time', () => {
    const kit = new Equipment();
    expect(kit.play()).toBe(true);
    expect(kit.play()).toBe(false);
    let relief = 0;
    for (let t = 0; t < TAPE_SECONDS + 1; t += 0.1) relief += kit.update(0.1);
    expect(relief).toBeCloseTo(TAPE_RELIEF, 1);
    expect([kit.isPlaying, kit.play()]).toEqual([false, false]);
    for (let t = 0; t < 90; t++) kit.update(1);
    expect(kit.play()).toBe(true);
  });
});

describe('breathing', () => {
  const run = (lungs, seconds, isHeld) => {
    const seen = { relief: 0, events: [] };
    for (let t = 0; t < seconds; t += 0.05) {
      const { relief, event } = lungs.update(0.05, isHeld);
      seen.relief += relief;
      if (event) seen.events.push(event);
    }
    return seen;
  };
  it('calms with a full breath, held and let go', () => {
    const lungs = new Breathing();
    expect(run(lungs, 1, false)).toEqual({ relief: 0, events: [] });
    expect(run(lungs, 3.6, true).events).toEqual(['in']);
    expect(lungs.phase).toBe('full');
    const out = run(lungs, 4.6, false);
    expect(out.events).toEqual(['out', 'done']);
    expect(out.relief).toBeCloseTo(BREATH_RELIEF, 1);
    expect([lungs.streak, lungs.isActive]).toEqual([1, false]);
  });
  it('counts for less when it is shallow, and for nothing when it is a gasp', () => {
    const lungs = new Breathing();
    run(lungs, 2.2, true);
    const { relief, events } = run(lungs, 4.6, false);
    expect(relief).toBeGreaterThan(0.02);
    expect(relief).toBeLessThan(BREATH_RELIEF * 0.7);
    expect([events, lungs.streak]).toEqual([['out'], 0]);
    run(lungs, 0.5, true);
    expect(run(lungs, 4, false).relief).toBe(0);
  });
  it('ends in a cough when it is held too long', () => {
    const lungs = new Breathing();
    expect(run(lungs, 6.22, true).events).toEqual(['in', 'cough']);
  });
  it('goes straight into the next breath if one asks for it', () => {
    const lungs = new Breathing();
    run(lungs, 3.6, true);
    run(lungs, 0.1, false);
    run(lungs, 4.4, true);
    expect([lungs.phase, lungs.streak]).toEqual(['in', 1]);
  });
});

describe('weight', () => {
  it('starts and stops gently, and arrives without going past', () => {
    const thing = new Weighted(0);
    const places = Array.from({ length: 60 }, () => thing.follow(1, 0.3, 1 / 30));
    expect(places[0]).toBeLessThan(places[1] - places[0] + 0.05);
    expect(Math.max(...places)).toBeLessThanOrEqual(1);
    expect(places[59]).toBeCloseTo(1, 3);
    expect(thing.jumpTo(5)).toBe(5);
    expect(thing.velocity).toBe(0);
    expect([-1, 0.5, 2].map((x) => smootherstep(0, 1, x))).toEqual([0, 0.5, 1]);
  });
  it('covers the same distance at any frame rate', () => {
    const left = (steps) => (1 - portion(5, 1 / steps)) ** steps;
    expect(left(30)).toBeCloseTo(left(120));
  });
});

describe('the music on the tape', () => {
  const tape = (seed, seconds = 38) => composeTape(seconds, seededRandom(seed * 7919191));
  it.each(SONGS)('is long enough and in tune: %s', (id) => {
    for (let seed = 1; seed < 25; seed++) {
      const song = composeTape(38, seededRandom(seed * 7919191), id);
      expect(song.id).toBe(id);
      expect(Math.max(...song.notes.map(({ at, seconds }) => at + seconds))).toBeGreaterThanOrEqual(38);
      expect(
        song.notes.every(({ at, seconds, note }) => at >= 0 && seconds > 0 && note > 30 && note < 100),
      ).toBe(true);
      // White keys only, moved up or down all together: nothing can sound out of key.
      const drums = ['kick', 'rim', 'clap', 'hat'];
      const tones = new Set(
        song.notes.flatMap(({ voice, note }) => (drums.includes(voice) ? [] : [note % 12])),
      );
      const isOneKey = (key) =>
        [...tones].every((tone) => [0, 2, 4, 5, 7, 9, 11].includes((tone - key + 12) % 12));
      expect(Array.from({ length: 12 }, (_, key) => key).some(isOneKey)).toBe(true);
    }
  });
  it('is never the same song', () => {
    const songs = Array.from({ length: 30 }, (_, i) => JSON.stringify(tape(i + 1)));
    expect(new Set(songs).size).toBe(30);
  });
});

describe('walking', () => {
  it('takes a moment to start, and less to stop', () => {
    const [started] = followVelocity([0, 0], [2, 0], 0.05);
    const [stopping] = followVelocity([2, 0], [0, 0], 0.05);
    expect(started).toBeGreaterThan(0);
    expect(started).toBeLessThan(2 - stopping);
    let velocity = [0, 0];
    for (let i = 0; i < 60; i++) velocity = followVelocity(velocity, [0, 2], 1 / 30);
    expect(velocity[1]).toBeCloseTo(2, 2);
  });
  it('goes through the points it is given without corners', () => {
    expect([0, 1].map((t) => throughPoints(3, 5, 8, 2, t))).toEqual([5, 8]);
    expect(throughPoints(0, 1, 2, 3, 0.5)).toBe(1.5);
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
