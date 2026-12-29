/** The breath of the player: what it does to anxiety, and how it sounds. */
import { hiss, tone } from '../audio/synth.js';
import { game, player, worry } from '../core/state.js';
import { Breathing } from '../domain/breathing.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { say } from '../ui/messages.js';

export const breathing = new Breathing();

let isHeld = false;
export const holdBreath = (isPressed) => (isHeld = isPressed);

const STILL = 0.35;
const WORDS = 3;

const canBreathe = () => game.round < LAST_ROUND && !game.isPinned && player.speed < STILL;

/** Three soft notes, a little higher with each good breath. */
function chime(streak) {
  const root = 262 * 2 ** ([0, 2, 4, 7, 9][Math.min(streak - 1, 4)] / 12);
  [1, 1.5, 2].forEach((ratio, i) =>
    tone(root * ratio, root * ratio, 1.8, 0.05, 'sine', (i - 1) * 0.4, 0.9, i * 0.13),
  );
}

const MOMENTS = {
  in: () => hiss(620, 0.7, 3.2, 0.16, 0, 0.1, 0, 2.2, 1500),
  out: () => hiss(1300, 0.7, 3.6, 0.17, 0, 0.15, 0, 0.35, 420),
  done() {
    chime(breathing.streak);
    if (breathing.streak <= WORDS) say(`breath.good${breathing.streak}`, 2, false);
  },
  cough() {
    [0, 0.22].forEach((at) => hiss(900, 0.8, 0.16, 0.5, 0, 0.3, at));
    say('breath.cough', 2, false);
  },
};

export function updateBreath(dt) {
  if (!canBreathe()) {
    stopBreathing();
    return;
  }
  const { relief, event } = breathing.update(dt, isHeld);
  if (relief) worry(-relief);
  if (event) MOMENTS[event]();
}

export function stopBreathing() {
  if (breathing.isActive || breathing.streak) breathing.stop();
}
