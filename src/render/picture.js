/** The damaged videotape: how much the picture suffers. */
import { settings } from '../core/settings.js';
import { game, isMode, view } from '../core/state.js';
import { lerp } from '../domain/math.js';
import { DARK_ROUND, DRAINED_ROUND, LAST_ROUND } from '../domain/rounds.js';
import { effects } from './post.js';

/** With flashes and distortions turned off, only a trace is left. */
const REDUCED = 0.15;
const MAX_GHOSTING = 0.88;

const move = (name, target, k) => (effects[name] = lerp(effects[name], target, Math.min(1, k)));

export function animatePicture(dt) {
  const { fear, anxiety, round } = game;
  // Up to here it can be kept under control, and the picture is almost clean.
  const confusion = Math.max(0, anxiety - 0.3);
  const strength = settings.effects ? 1 : REDUCED;
  const isDrained = round === DRAINED_ROUND;
  const isWhite = round === LAST_ROUND;
  const ghosting = (isDrained ? 0.8 : round === DARK_ROUND ? 0.55 : 0) + fear * 0.12;
  move('ca', (0.1 + fear * 0.42 + confusion * 1.1 + (isDrained ? 0.35 : 0)) * strength, dt * 3);
  move('warp', (fear * 0.1 + confusion * 0.35 + (isDrained ? 0.16 : 0)) * strength, dt * 1.8);
  move('flash', view.brightness || (isWhite && !isMode('home') ? 0.12 : 0), dt * (view.brightness ? 0.8 : 2));
  move('mem', settings.effects ? Math.min(MAX_GHOSTING, ghosting) : 0, dt);
  move('under', view.underwater, dt * 6);
  move('sat', isWhite ? 0.15 : 1.18 - 0.6 * confusion, dt * 2);
  effects.neg = Math.max(0, effects.neg - dt * 6);
}
