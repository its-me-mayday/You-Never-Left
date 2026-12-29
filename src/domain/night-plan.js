/** Draws a night from its number: the order of the rounds, tonight's rule, who is inside, and where. */
import { ROOM } from './building.js';
import { EVIDENCE } from './evidence.js';
import { createPerson } from './people.js';
import { seededRandom, shuffle } from './rng.js';
import { DARK_ROUND, DRAINED_ROUND, LAST_ROUND } from './rounds.js';

export const NIGHT_RULES = Object.freeze([
  'torch',
  'mirrors',
  'tea',
  'nerves',
  'followed',
  'switches',
  'leaning',
  'company',
]);

const THEMES = [1, 2, DRAINED_ROUND, DARK_ROUND];
const ROOMS = [ROOM.CHANGING, ROOM.SHOWERS, ROOM.POOL, ROOM.PUMPS];
const IN_EACH_ROUND = 2;

/** Seeds close to each other would otherwise begin with the same numbers. */
function generatorFor(seed) {
  const random = seededRandom(1 + ((Math.imul(seed, 48271) >>> 1) % 2147483645));
  for (let i = 0; i < 8; i++) random();
  return random;
}

/** Two pieces of evidence in each round, in two different rooms, in no particular order. */
function spreadEvidence(order, random) {
  const places = order.flatMap((theme, i) =>
    shuffle(ROOMS, random)
      .slice(0, IN_EACH_ROUND)
      .map((room) => ({ round: i + 1, room, sinks: theme === DRAINED_ROUND && room === ROOM.POOL })),
  );
  const drawn = shuffle(places, random);
  return EVIDENCE.map(({ id }, i) => ({ id, ...drawn[i] }));
}

/**
 * @param {number} seed
 * @returns {{ seed: number, order: number[], rule: string, person: ReturnType<typeof createPerson>, layout: any[], random: () => number }}
 *   `random` goes on from where the plan ends, for whatever else has to be the same for everyone
 */
export function planNight(seed) {
  const random = generatorFor(seed);
  const order = shuffle(THEMES, random);
  return {
    seed,
    order,
    rule: NIGHT_RULES[Math.floor(random() * NIGHT_RULES.length)],
    person: createPerson(random),
    layout: spreadEvidence(order, random),
    random,
  };
}

/** What a round looks like: in the first night they come in order. */
export const themeOf = (plan, step) => (plan && step < LAST_ROUND ? plan.order[step - 1] : step);
