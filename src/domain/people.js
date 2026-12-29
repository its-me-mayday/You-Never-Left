/**
 * Whoever is still inside. Each night has its own: a name, a year, a habit, a reason to have
 * stayed, something left behind, and what the eight documents say about it. The sentences are in
 * the catalogue, under `people`.
 */
import { msg } from '../i18n/translator.js';

const FIRST_NAMES = {
  m: 'Aldo Bruno Carlo Dario Elio Fausto Guido Ivo Lino Marcello Nello Oreste Piero Renato Sergio Tullio Ugo Walter'.split(
    ' ',
  ),
  f: 'Ada Bice Carla Delia Elsa Franca Gina Ines Lidia Marisa Nora Olga Pina Rosa Silvana Teresa Vera Wanda'.split(
    ' ',
  ),
};
const LAST_NAMES =
  'Alberti Barone Cattani Donati Ferraro Galli Lombardo Mancini Neri Orlando Palumbo Ricci Sartori Testa Valli Zanetti Fabbri Moretti Serra Villa'.split(
    ' ',
  );
/** How many trades there are. */
export const ROLES = 10;
const VARIETY = { role: ROLES, habit: 10, reason: 10, voice: 8, object: 10, seeker: 8, fate: 8 };
const FIRST_YEAR = 1961;
const LAST_YEAR = 1996;
/** The year in which the door is opened. */
const PRESENT = 2026;

const two = (n) => String(n).padStart(2, '0');

/**
 * @param {() => number} random
 * @returns {{ first: string, last: string, gender: 'm' | 'f', year: number, day: number, month: number, minute: number } & Record<string, any>}
 */
export function createPerson(random) {
  const pick = (n) => Math.floor(random() * n);
  const gender = random() < 0.5 ? 'm' : 'f';
  const traits = Object.fromEntries(Object.entries(VARIETY).map(([trait, n]) => [trait, pick(n) + 1]));
  return {
    ...traits,
    gender,
    first: FIRST_NAMES[gender][pick(FIRST_NAMES[gender].length)],
    last: LAST_NAMES[pick(LAST_NAMES.length)],
    year: FIRST_YEAR + pick(LAST_YEAR - FIRST_YEAR + 1),
    day: 1 + pick(28),
    month: 1 + pick(12),
    minute: pick(60),
  };
}

export const fullName = ({ first, last }) => `${first} ${last}`;
export const dateOf = ({ day, month, year }) => `${two(day)}.${two(month)}.${year}`;
export const yearsInside = ({ year }) => PRESENT - year;
export const roleOf = ({ role, gender }) => msg(`people.role.${gender}${role}`);
/** A sentence of the catalogue about this person. */
export const tellAbout = (person, trait) =>
  msg(`people.${trait}.n${person[trait]}`, { first: person.first, name: fullName(person) });

/** Someone else, for a question with a wrong answer. */
export function otherName({ first, gender }, random) {
  const names = FIRST_NAMES[gender].filter((name) => name !== first);
  return names[Math.floor(random() * names.length)];
}

/** Values that any document may use. */
const details = (person) => ({
  first: person.first,
  name: fullName(person),
  year: person.year,
  date: dateOf(person),
  time: `23:${two(person.minute)}`,
  role: roleOf(person),
});

/** The second line of each document says something about whoever it belonged to. */
const TOLD_BY = { polaroid: 'habit', ordinance: 'reason', notice: 'seeker', key: 'fate' };

/**
 * @param {string} id of the piece of evidence
 * @returns {{ text: import('../i18n/translator.js').Message, diary: import('../i18n/translator.js').Message }}
 */
export function documentAbout(person, id) {
  const known = details(person);
  const extra =
    id === 'tape'
      ? { voice: tellAbout(person, 'voice') }
      : id === 'nametag'
        ? { object: tellAbout(person, 'object') }
        : {};
  return {
    text: msg(`people.document.${id}`, { ...known, ...extra }),
    diary: TOLD_BY[id] ? tellAbout(person, TOLD_BY[id]) : msg(`people.diary.${id}`, known),
  };
}

/** What is painted on a document, line by line. */
export const paperAbout = (person, id) => ({ key: `people.paper.${id}`, params: details(person) });
