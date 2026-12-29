import { installBrowser } from './fake-browser.js';
import { Player } from './player.js';

/** Loads the game as a page would. Each test file gets its own copy. */
export async function startGame(options) {
  const browser = installBrowser(options);
  await import('../../src/main.js');
  const n = globalThis.neverLeft;
  n.debug.isPaused = true;
  return { browser, n, me: new Player(n, browser.document), $: (id) => browser.document.getElementById(id) };
}

/** A saved night, to begin from the given round. */
export const nightAt = (round, changes = {}) => ({
  round,
  repeats: 0,
  recordings: {},
  totals: null,
  ...changes,
});

export const ALL_EVIDENCE = [0, 1, 2, 3, 4, 5, 6, 7];
