/** What stays of a night once it is over, for the report and for a friend. */
import { game } from '../core/state.js';
import { storage } from '../core/storage.js';
import { codeOf } from '../domain/night-code.js';
import { Ending, rate } from '../domain/report.js';
import { archive, nextNight, tonight } from './progress.js';

/** The game's own address: a copy opened somewhere else still sends friends to a place that works. */
const ADDRESS = 'https://its-me-mayday.github.io/You-Never-Left/';

/** What a friend has done in the same night, when the link says it. */
export const challenge = { seed: null, seconds: null };

const todayIs = (date = new Date()) => date.toDateString();
export const isDailyDone = () => storage.get('dailyDone', null) === todayIs();

/** @returns {{ seconds: number, rating: string }} */
export function resultOfTonight() {
  return {
    seconds: Math.round(game.totals?.duration ?? 0),
    rating: rate(Ending.ESCAPED, game.repeats),
  };
}

export function keepResult() {
  archive.add({ seed: tonight.plan.seed, ...resultOfTonight() });
  if (tonight.kind === 'next') nextNight.pass();
  if (tonight.kind === 'daily') storage.set('dailyDone', todayIs());
}

export const linkToTonight = () => {
  const { seconds } = resultOfTonight();
  return `${ADDRESS}?night=${codeOf(tonight.plan.seed)}&t=${seconds}`;
};
