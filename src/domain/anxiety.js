/**
 * Anxiety grows by itself during the night, faster in the dark and in company, and goes down
 * only with what the caretaker carries. It never ends the game: it makes the building worse.
 */
import { clamp, lerp } from './math.js';

/** Level each second. */
const RATE = { night: 0.0016, round: 0.0008, dark: 0.0035, watching: 0.03 };
/** Level added at once. */
export const SHOCK = Object.freeze({
  caught: 0.2,
  disturbance: 0.05,
  touched: 0.07,
  empty: 0.03,
  repeat: 0.2,
});

/** Below this the building stays where it is. */
export const SURREAL_LEVEL = 0.4;
/** Below this nothing happens beyond what each room has in store. */
export const RESTLESS_LEVEL = 0.22;

export const anxietyRate = ({ round, light, isWatchingSomeone }) =>
  RATE.night + RATE.round * round + RATE.dark * (1 - light) + (isWatchingSomeone ? RATE.watching : 0);

export const changeAnxiety = (level, change) => clamp(level + change, 0, 1);

const SLOWEST = 34;
const FASTEST = 9;
/** Seconds between two things that happen because of anxiety. */
export const restlessPause = (level) =>
  lerp(SLOWEST, FASTEST, clamp((level - RESTLESS_LEVEL) / (1 - RESTLESS_LEVEL), 0, 1));

const BARS = 5;
export const anxietyBars = (level) => clamp(Math.ceil(level * BARS - 0.25), 0, BARS) + 0;
