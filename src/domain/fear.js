import { clamp } from './math.js';

/** How frightened the player should be, from 0 to 1. It drives the picture and the heartbeat. */
export const fearLevel = ({ anxiety, isWatchingSomeone, round, light }) =>
  clamp(anxiety * 0.45 + (isWatchingSomeone ? 0.65 : 0) + (round - 1) * 0.12 + (1 - light) * 0.22, 0, 1);
