import { describe, expect, it } from 'vitest';
import { addToArchive, archiveProgress, chooseSeed } from '../../src/domain/archive.js';
import { Equipment } from '../../src/domain/equipment.js';
import { EVIDENCE } from '../../src/domain/evidence.js';
import { HIDING_PLACES, hideEvidence, isValidHiding } from '../../src/domain/hiding-places.js';
import { nightCall } from '../../src/domain/night-calls.js';
import { codeOf, MAX_SEED, seedOf, seedOfDay } from '../../src/domain/night-code.js';
import { NIGHT_RULES, planNight, themeOf } from '../../src/domain/night-plan.js';
import {
  createPerson,
  documentAbout,
  fullName,
  otherName,
  paperAbout,
  yearsInside,
} from '../../src/domain/people.js';
import { seededRandom } from '../../src/domain/rng.js';
import { favouriteKind, forgetALittle, rememberSearch } from '../../src/domain/search-habits.js';
import en from '../../src/i18n/locales/en.js';
import it_ from '../../src/i18n/locales/it.js';
import { Translator } from '../../src/i18n/translator.js';

const seeds = Array.from({ length: 300 }, (_, i) => 1 + i * 3_571_919);
const plans = seeds.map(planNight);

describe('the code of a night', () => {
  it.each([1, 32, 987_654, MAX_SEED])('gives back the night it was written for: %i', (seed) => {
    expect(codeOf(seed)).toMatch(/^[0-9A-Z]{3}-[0-9A-Z]{3}$/);
    expect(seedOf(codeOf(seed))).toBe(seed);
  });
  it('forgives lower case, spaces and letters that look like numbers', () => {
    expect(seedOf(' loi abc ')).toBe(seedOf('101-ABC'));
  });
  it.each([null, '', 'ABC', 'ABCDEFG', '000-000', '!!!-!!!'])('refuses what is not a code: %s', (code) =>
    expect(seedOf(code)).toBeNull(),
  );
  it('is the same all day, and another one tomorrow', () => {
    const days = Array.from({ length: 400 }, (_, i) => seedOfDay(new Date(2026, 0, 1 + i, 9)));
    expect(seedOfDay(new Date(2026, 0, 1, 23, 59))).toBe(days[0]);
    expect(new Set(days).size).toBe(400);
    expect(days.every((seed) => seed > 0 && seed <= MAX_SEED)).toBe(true);
  });
});

describe('the plan of a night', () => {
  it('is always the same for the same number', () => {
    const { random: a, ...first } = planNight(1234);
    const { random: b, ...second } = planNight(1234);
    expect(second).toEqual(first);
    expect(b()).toBe(a());
  });
  it('has the four rounds in some order, then the last one', () => {
    for (const plan of plans) {
      expect(plan.order.toSorted()).toEqual([1, 2, 3, 4]);
      expect(themeOf(plan, 5)).toBe(5);
      expect(themeOf(plan, 1)).toBe(plan.order[0]);
    }
    expect(themeOf(null, 3)).toBe(3);
    expect(new Set(plans.map(({ order }) => order.join(''))).size).toBe(24);
  });
  it('sees every rule', () => {
    expect(new Set(plans.map(({ rule }) => rule))).toEqual(new Set(NIGHT_RULES));
  });
  it('asks for two pieces of evidence in each round, in different rooms', () => {
    for (const { layout, order } of plans) {
      expect(layout.map(({ id }) => id)).toEqual(EVIDENCE.map(({ id }) => id));
      for (const round of [1, 2, 3, 4]) {
        const rooms = layout.filter((item) => item.round === round).map(({ room }) => room);
        expect(new Set(rooms).size).toBe(2);
        expect(rooms.every((room) => room >= 1 && room <= 4)).toBe(true);
      }
      const sunken = layout.filter(({ sinks }) => sinks);
      expect(sunken.every(({ room, round }) => room === 3 && order[round - 1] === 3)).toBe(true);
    }
  });
  it('can always be hidden, one thing in each place', () => {
    for (const { layout, random } of plans) {
      const hiding = hideEvidence(random, layout);
      expect(isValidHiding(hiding, layout)).toBe(true);
      expect(new Set(hiding.dry).size).toBe(layout.length);
    }
  });
});

describe('a pool that learns', () => {
  it('remembers first what is opened first', () => {
    const searched = rememberSearch(rememberSearch({}, 3, 1), 5, 4);
    expect(searched).toEqual({ 3: 1, 5: 0.25 });
    expect(rememberSearch(searched, 3, 2)[3]).toBe(1.5);
    expect(forgetALittle({ 3: 1, 5: 0.02 })).toEqual({ 3: 0.7 });
  });
  it('knows the favourite kind of place, once there is one', () => {
    const lockers = HIDING_PLACES.flatMap(({ kind }, i) => (kind === 'locker' ? [i] : []));
    expect(favouriteKind({}, HIDING_PLACES)).toBeNull();
    expect(favouriteKind({ [lockers[0]]: 0.5 }, HIDING_PLACES)).toBeNull();
    const drain = HIDING_PLACES.findIndex(({ kind }) => kind === 'drain');
    const searched = { [lockers[0]]: 1, [lockers[1]]: 1, [drain]: 1.2 };
    expect(favouriteKind(searched, HIDING_PLACES)).toBe('locker');
  });
  it('hides less where the player looks', () => {
    const usual = hideEvidence(seededRandom(77)).dry[0];
    const timesThere = (searched) =>
      seeds.filter((seed) => hideEvidence(seededRandom(seed * 7), EVIDENCE, searched).dry[0] === usual)
        .length;
    expect(timesThere({ [usual]: 3 })).toBeLessThan(timesThere({}) / 3);
  });
});

describe('whoever is still inside', () => {
  const people = seeds.map((seed) => createPerson(seededRandom(seed)));
  const languages = Object.keys({ it: it_, en }).map((id) => new Translator({ it: it_, en }, id));

  it('is hardly ever the same person', () => {
    expect(new Set(people.map((person) => JSON.stringify(person))).size).toBe(people.length);
    expect(new Set(people.map(fullName)).size).toBeGreaterThan(200);
    expect(people.every((person) => yearsInside(person) >= 30)).toBe(true);
  });
  it('has a name that is not that of somebody else', () => {
    for (const person of people) {
      const other = otherName(person, Math.random);
      expect(other).toBeTruthy();
      expect(other).not.toBe(person.first);
    }
  });
  it.each(languages.map((language) => [language.language, language]))(
    'has something to say in %s',
    (_, language) => {
      const seen = new Set();
      for (const person of people) {
        for (const { id } of EVIDENCE) {
          const { text, diary } = documentAbout(person, id);
          expect(language.text(text)).not.toMatch(/[{}]|undefined/);
          expect(language.text(diary)).not.toMatch(/[{}]|undefined/);
          seen.add(language.text(text)).add(language.text(diary));
        }
        for (const id of ['timecard', 'ordinance', 'nametag', 'notice']) {
          const lines = language.lines(paperAbout(person, id));
          expect(lines.join('')).not.toMatch(/[{}]/);
          // The paper is small: anything longer would be cut.
          expect(Math.max(...lines.map(({ length }) => length))).toBeLessThanOrEqual(18);
        }
      }
      expect(seen.size).toBeGreaterThan(2000);
    },
  );

  it.each([1, 2, 3, 4])('calls after round %i', (step) => {
    const said = new Set();
    for (const person of people.slice(0, 60)) {
      for (const lookBacks of [0, 1, 4]) {
        const habits = { lookBacks, duration: 70 };
        const lines = nightCall(step, { person, habits, random: Math.random });
        const question = lines.find((line) => line.question);
        const all = [
          ...lines.filter((line) => !line.question),
          question.question,
          ...question.options.flatMap(({ text, replies }) => [text, ...replies]),
        ];
        all.forEach((message) => languages.forEach((language) => said.add(language.text(message))));
      }
    }
    expect([...said].every((text) => text && !/[{}]|undefined/.test(text))).toBe(true);
  });
});

describe('the archive', () => {
  const night = (seed, seconds = 300) => ({ seed, seconds, rating: 'S' });

  it('keeps the best time of each night', () => {
    let archive = addToArchive([], night(5, 300));
    archive = addToArchive(archive, night(6));
    expect(addToArchive(archive, night(5, 200))).toEqual([night(6), night(5, 200)]);
    expect(addToArchive(archive, night(5, 400))).toEqual([night(6), night(5, 300)]);
  });
  it('does not grow for ever', () => {
    const archive = Array.from({ length: 320 }, (_, i) => i + 1).reduce(
      (all, i) => addToArchive(all, night(i)),
      [],
    );
    expect(archive).toHaveLength(300);
    expect(archive.at(-1).seed).toBe(320);
  });
  it('counts what there is to complete', () => {
    expect(archiveProgress([])).toEqual({ people: 0, roles: 0, allRoles: 10, rules: 0, allRules: 8 });
    const all = archiveProgress(seeds.map((seed) => night(seed)));
    expect(all).toMatchObject({ people: 300, roles: 10, rules: 8 });
  });
  it('chooses nights that are not like the last one, until everything has been seen', () => {
    const random = seededRandom(4242);
    let archive = [];
    for (let i = 0; i < 14; i++) {
      const last = archive.length && planNight(archive.at(-1).seed);
      const seed = chooseSeed(archive, random);
      const next = planNight(seed);
      if (last) {
        expect(next.rule).not.toBe(last.rule);
        expect(next.order[0]).not.toBe(last.order[0]);
      }
      archive = addToArchive(archive, night(seed));
    }
    expect(archiveProgress(archive)).toMatchObject({ people: 14, roles: 10, rules: 8 });
  });
});

it('can fill the flask with less than usual', () => {
  const equipment = new Equipment();
  equipment.refill(1);
  expect(equipment.sips).toBe(1);
  equipment.refill();
  expect(equipment.sips).toBe(3);
});
