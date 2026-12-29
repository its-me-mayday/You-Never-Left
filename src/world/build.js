/** Puts together what the other modules do not build on their own when they are loaded. */
import { createLobby } from './lobby.js';
import { furnishPoolside } from './pool-furniture.js';
import { buildShell } from './shell.js';

export function buildWorld() {
  buildShell();
  createLobby();
  furnishPoolside();
}
