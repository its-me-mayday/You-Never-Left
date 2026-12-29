/** What the player chose in the options. */
import { isTouch } from './dom.js';
import { storage } from './storage.js';

const DEFAULTS = {
  effects: !matchMedia('(prefers-reduced-motion:reduce)').matches,
  sensitivity: 10,
  volume: 80,
  retro: true,
};

export const settings = { ...DEFAULTS, ...storage.get('settings', {}) };

export function changeSetting(name, value) {
  settings[name] = value;
  storage.set('settings', settings);
}

const MAX_DETAIL = isTouch ? 1.4 : 1.5;

/** Pixels drawn for each CSS pixel. The 1997 picture is scaled down later, so it can start higher. */
export const pixelRatio = () =>
  Math.min(globalThis.devicePixelRatio || 1, !isTouch && settings.retro ? 2 : MAX_DETAIL);
