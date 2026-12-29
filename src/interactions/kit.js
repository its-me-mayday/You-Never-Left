/** How touching something plays out: one reaction at a time, always tidied up. */
import { during } from '../disturbances/kit.js';

let isBusy = false;
export const isReacting = () => isBusy;

/** Turns `[[seconds, callback], …]` into a function of time that runs each callback once. */
export function cues(list) {
  const waiting = list.slice();
  return (elapsed) => {
    while (waiting.length && elapsed >= waiting[0][0]) waiting.shift()[1]();
  };
}

/**
 * @param {number} seconds
 * @param {(elapsed: number, dt: number) => void} update
 * @param {() => void} restore runs at the end, and also if the player leaves halfway
 */
export function react(seconds, update, restore) {
  isBusy = true;
  during(seconds, (elapsed, dt, isOver) => {
    if (!isOver) {
      update(elapsed, dt);
      return;
    }
    isBusy = false;
    restore();
  });
}
