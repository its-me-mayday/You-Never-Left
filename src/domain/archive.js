/** Who has been let out so far, and what is still to be seen. A night is kept as its number. */
import { NIGHT_RULES, planNight } from './night-plan.js';
import { MAX_SEED } from './night-code.js';
import { ROLES } from './people.js';

const LONGEST = 300;

/** @typedef {{ seed: number, seconds: number, rating: string }} ArchivedNight */

/**
 * The same night twice is the same person: only the fastest time stays.
 * @param {ArchivedNight[]} archive
 * @param {ArchivedNight} night
 */
export function addToArchive(archive, night) {
  const before = archive.find(({ seed }) => seed === night.seed);
  const best = before && before.seconds < night.seconds ? before : night;
  return [...archive.filter(({ seed }) => seed !== night.seed), best].slice(-LONGEST);
}

/** What there is to complete: every trade and every rule at least once. */
export function archiveProgress(archive) {
  const plans = archive.map(({ seed }) => planNight(seed));
  return {
    people: plans.length,
    roles: new Set(plans.map(({ person }) => person.role)).size,
    allRoles: ROLES,
    rules: new Set(plans.map(({ rule }) => rule)).size,
    allRules: NIGHT_RULES.length,
  };
}

const ATTEMPTS = 60;

/**
 * A night that feels new: another rule and another first round than the last one, and as long as
 * there are some, a trade or a rule that has not been seen yet.
 * @param {ArchivedNight[]} archive
 * @param {() => number} random
 */
export function chooseSeed(archive, random) {
  const plans = archive.map(({ seed }) => planNight(seed));
  const last = plans.at(-1);
  const roles = new Set(plans.map(({ person }) => person.role));
  const rules = new Set(plans.map(({ rule }) => rule));
  const novelty = ({ rule, order, person }) =>
    (rule !== last?.rule ? 4 : 0) +
    (order[0] !== last?.order[0] ? 2 : 0) +
    (rules.has(rule) ? 0 : 1) +
    (roles.has(person.role) ? 0 : 1);
  let best = null;
  for (let i = 0; i < ATTEMPTS; i++) {
    const plan = planNight(1 + Math.floor(random() * MAX_SEED));
    if (!best || novelty(plan) > novelty(best)) best = plan;
    if (novelty(best) === 8) break;
  }
  return best.seed;
}
